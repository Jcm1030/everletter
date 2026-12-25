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
  isValidTokenFormat,
  mapSupporterProfileRow,
  resolveSupporterProfileAccess,
  SUPPORTER_MANAGE_COOKIE,
} from "@/lib/support/appreciation-server";
import { sanitizeAppreciationProfilePatch } from "@/lib/support/appreciation-types";

export async function GET(request: Request) {
  const access = await resolveSupporterProfileAccess({ request });
  if (!access) {
    return NextResponse.json({ profile: null }, { status: 200 });
  }

  return NextResponse.json(
    { profile: access.profile },
    { status: 200, headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(request: Request) {
  const csrf = verifySameOriginAndJsonRequest(request);
  if (!csrf.valid) {
    return csrfForbiddenResponse(csrf);
  }

  const clientIp = getClientIpFromRequest(request);
  const rateDecision = await enforceRateLimitPolicies([
    {
      namespace: "appreciation_invite_bootstrap_ip",
      keyParts: [clientIp],
      limit: 20,
      windowSeconds: 3600,
    },
  ]);
  if (!rateDecision.allowed) {
    return rateLimitExceededResponse(rateDecision, {
      error: "Too many invite verification attempts. Please try again later.",
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const record =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};
  const inviteToken = isValidTokenFormat(
    typeof record.manageToken === "string" ? record.manageToken : null
  )
    ? (record.manageToken as string).trim()
    : null;

  if (!inviteToken) {
    return NextResponse.json({ error: "A valid supporter invite is required." }, { status: 400 });
  }

  const access = await resolveSupporterProfileAccess({
    request,
    explicitToken: inviteToken,
  });
  if (!access || access.via !== "token") {
    return NextResponse.json({ error: "Supporter invite is invalid or expired." }, { status: 401 });
  }

  const response = NextResponse.json(
    { profile: access.profile },
    { status: 200, headers: { "Cache-Control": "private, no-store" } }
  );
  response.cookies.set(SUPPORTER_MANAGE_COOKIE, inviteToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/appreciation",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}

export async function PATCH(request: Request) {
  const csrf = verifySameOriginAndJsonRequest(request);
  if (!csrf.valid) {
    return csrfForbiddenResponse(csrf);
  }

  const clientIp = getClientIpFromRequest(request);
  const rateDecision = await enforceRateLimitPolicies([
    {
      namespace: "appreciation_profile_ip",
      keyParts: [clientIp],
      limit: 30,
      windowSeconds: 3600,
    },
  ]);

  if (!rateDecision.allowed) {
    return rateLimitExceededResponse(rateDecision, {
      error: "Too many profile updates recently. Please try again later.",
    });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const record =
    rawBody && typeof rawBody === "object" && !Array.isArray(rawBody)
      ? (rawBody as Record<string, unknown>)
      : {};

  const access = await resolveSupporterProfileAccess({
    request,
    explicitToken: record.manageToken,
  });

  if (!access) {
    return NextResponse.json(
      {
        error:
          "Please sign in with the account linked to your support note or open your personal supporter link to customize your profile.",
      },
      { status: 401 }
    );
  }

  const parsed = sanitizeAppreciationProfilePatch(record);
  if (!parsed.valid) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supporter profile storage is not configured." },
      { status: 503 }
    );
  }

  if (
    parsed.data.avatarType === "uploaded" &&
    !access.avatarImagePath
  ) {
    return NextResponse.json(
      { error: "Please upload a portrait photo before selecting the uploaded photo option." },
      { status: 400 }
    );
  }

  const nextPublicationStatus = !parsed.data.isPublic
    ? access.profile.publicationStatus === "WITHDRAWN"
      ? "WITHDRAWN"
      : "PRIVATE"
    : "APPROVED";

  const { data: updated, error } = await admin
    .from("supporter_profiles")
    .update({
      display_username: parsed.data.displayUsername,
      participate_anonymously: parsed.data.participateAnonymously,
      is_public: parsed.data.isPublic,
      consent_granted: parsed.data.consentGranted,
      publication_status: nextPublicationStatus,
      avatar_type: parsed.data.avatarType,
      avatar_preset: parsed.data.avatarPreset,
      avatar_symbol: parsed.data.avatarSymbol,
      monogram_text: parsed.data.monogramText,
      frame_style: parsed.data.frameStyle,
    })
    .eq("id", access.profile.id)
    .select(
      "id, submission_id, display_username, participate_anonymously, is_public, consent_granted, publication_status, avatar_type, avatar_preset, avatar_symbol, monogram_text, avatar_image_path, frame_style, updated_at"
    )
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      { error: "Unable to save your appreciation profile right now." },
      { status: 500 }
    );
  }

  const tokenParam =
    typeof record.manageToken === "string" ? record.manageToken.trim() : null;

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
