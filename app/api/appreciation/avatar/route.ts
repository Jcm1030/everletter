import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  csrfForbiddenResponse,
  verifySameOriginAndJsonRequest,
} from "@/lib/security/csrf";
import {
  enforceRateLimitPolicies,
  getClientIpFromRequest,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isOwnedSupporterAvatarPath,
  mapSupporterProfileRow,
  resolveSupporterProfileAccess,
  SUPPORTER_AVATAR_BUCKET,
  validateSupporterAvatarUpload,
} from "@/lib/support/appreciation-server";

export async function POST(request: Request) {
  const csrf = verifySameOriginAndJsonRequest(request, { allowMultipart: true });
  if (!csrf.valid) {
    return csrfForbiddenResponse(csrf);
  }

  const clientIp = getClientIpFromRequest(request);
  const rateDecision = await enforceRateLimitPolicies([
    {
      namespace: "appreciation_avatar_ip",
      keyParts: [clientIp],
      limit: 15,
      windowSeconds: 3600,
    },
  ]);

  if (!rateDecision.allowed) {
    return rateLimitExceededResponse(rateDecision, {
      error: "Too many portrait photo changes recently. Please try again later.",
    });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart upload request." },
      { status: 400 }
    );
  }

  const explicitToken = formData.get("manageToken");
  const access = await resolveSupporterProfileAccess({
    request,
    explicitToken,
  });

  if (!access) {
    return NextResponse.json(
      { error: "Supporter authorization is required to upload a portrait photo." },
      { status: 401 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Please select a PNG, JPEG, or WebP portrait image." },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  const check = validateSupporterAvatarUpload({
    bytes,
    declaredMime: file.type,
  });

  if (!check.valid) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Portrait photo storage is not configured." },
      { status: 503 }
    );
  }

  const folderPrefix = access.userId ?? `profile-${access.profile.id}`;
  const objectPath = `${folderPrefix}/${access.profile.id}-${crypto.randomUUID()}.${check.extension}`;

  const { error: uploadError } = await admin.storage
    .from(SUPPORTER_AVATAR_BUCKET)
    .upload(objectPath, Buffer.from(bytes), {
      contentType: check.mime,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: "Unable to upload portrait photo right now." },
      { status: 500 }
    );
  }

  const { data: updated, error: updateError } = await admin
    .from("supporter_profiles")
    .update({
      avatar_image_path: objectPath,
      avatar_type: "uploaded",
      participate_anonymously: false,
    })
    .eq("id", access.profile.id)
    .select(
      "id, submission_id, display_username, participate_anonymously, is_public, consent_granted, publication_status, avatar_type, avatar_preset, avatar_symbol, monogram_text, avatar_image_path, frame_style, updated_at"
    )
    .maybeSingle();

  if (updateError || !updated) {
    await admin.storage
      .from(SUPPORTER_AVATAR_BUCKET)
      .remove([objectPath])
      .catch(() => {});

    return NextResponse.json(
      { error: "Uploaded photo could not be linked to your supporter profile." },
      { status: 500 }
    );
  }

  if (
    access.avatarImagePath &&
    access.avatarImagePath !== objectPath &&
    isOwnedSupporterAvatarPath({
      path: access.avatarImagePath,
      profileId: access.profile.id,
      userId: access.userId,
    })
  ) {
    await admin.storage
      .from(SUPPORTER_AVATAR_BUCKET)
      .remove([access.avatarImagePath])
      .catch(() => {});
  }

  const tokenParam =
    typeof explicitToken === "string" ? explicitToken.trim() : null;

  return NextResponse.json(
    {
      profile: mapSupporterProfileRow(
        updated as Record<string, unknown>,
        access.profile.verificationStatus,
        tokenParam
      ),
    },
    { status: 200 }
  );
}

export async function DELETE(request: Request) {
  const csrf = verifySameOriginAndJsonRequest(request, {
    allowEmptyBodyWithoutContentType: true,
  });
  if (!csrf.valid) {
    return csrfForbiddenResponse(csrf);
  }

  const clientIp = getClientIpFromRequest(request);
  const rateDecision = await enforceRateLimitPolicies([
    {
      namespace: "appreciation_avatar_ip",
      keyParts: [clientIp],
      limit: 15,
      windowSeconds: 3600,
    },
  ]);

  if (!rateDecision.allowed) {
    return rateLimitExceededResponse(rateDecision, {
      error: "Too many portrait photo changes recently. Please try again later.",
    });
  }

  let explicitToken: unknown;
  try {
    const body = (await request.json()) as Record<string, unknown>;
    explicitToken = body?.manageToken;
  } catch {
    // ignore empty body
  }

  const access = await resolveSupporterProfileAccess({
    request,
    explicitToken,
  });

  if (!access) {
    return NextResponse.json(
      { error: "Supporter authorization is required." },
      { status: 401 }
    );
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Portrait photo storage is not configured." },
      { status: 503 }
    );
  }

  const { data: updated, error } = await admin
    .from("supporter_profiles")
    .update({
      avatar_image_path: null,
      avatar_type:
        access.profile.avatarType === "uploaded"
          ? "symbolic"
          : access.profile.avatarType,
    })
    .eq("id", access.profile.id)
    .select(
      "id, submission_id, display_username, participate_anonymously, is_public, consent_granted, publication_status, avatar_type, avatar_preset, avatar_symbol, monogram_text, avatar_image_path, frame_style, updated_at"
    )
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      { error: "Unable to remove portrait photo right now." },
      { status: 500 }
    );
  }

  if (
    access.avatarImagePath &&
    isOwnedSupporterAvatarPath({
      path: access.avatarImagePath,
      profileId: access.profile.id,
      userId: access.userId,
    })
  ) {
    await admin.storage
      .from(SUPPORTER_AVATAR_BUCKET)
      .remove([access.avatarImagePath])
      .catch(() => {});
  }

  const tokenParam =
    typeof explicitToken === "string" ? explicitToken.trim() : null;

  return NextResponse.json(
    {
      profile: mapSupporterProfileRow(
        updated as Record<string, unknown>,
        access.profile.verificationStatus,
        tokenParam
      ),
    },
    { status: 200 }
  );
}
