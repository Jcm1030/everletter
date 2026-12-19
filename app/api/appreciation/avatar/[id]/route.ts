import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { isEverletterDeveloper } from "@/lib/support/auth";
import {
  constantTimeHashMatches,
  detectImageMimeFromMagicBytes,
  extractManageToken,
  isOwnedSupporterAvatarPath,
  SUPPORTER_AVATAR_BUCKET,
} from "@/lib/support/appreciation-server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json({ error: "Invalid portrait identifier." }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Portrait storage is unavailable." },
      { status: 503 }
    );
  }

  const { data: profile, error } = await admin
    .from("supporter_profiles")
    .select(
      "id, submission_id, user_id, manage_token_hash, participate_anonymously, is_public, consent_granted, publication_status, avatar_type, avatar_image_path"
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !profile || !profile.avatar_image_path) {
    return NextResponse.json({ error: "Portrait not found." }, { status: 404 });
  }

  const { data: submission } = await admin
    .from("support_submissions")
    .select("status")
    .eq("id", profile.submission_id)
    .maybeSingle();

  const isPubliclyVisible =
    submission?.status === "CONFIRMED" &&
    profile.is_public === true &&
    profile.consent_granted === true &&
    profile.publication_status === "APPROVED" &&
    profile.participate_anonymously !== true &&
    profile.avatar_type === "uploaded";

  let authorized = isPubliclyVisible;

  if (!authorized) {
    const token = await extractManageToken(request);
    if (
      token &&
      constantTimeHashMatches(
        token,
        typeof profile.manage_token_hash === "string"
          ? profile.manage_token_hash
          : null
      )
    ) {
      authorized = true;
    }
  }

  if (!authorized) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        if (user.id === profile.user_id) {
          authorized = true;
        } else if (await isEverletterDeveloper(user, supabase)) {
          authorized = true;
        }
      }
    }
  }

  if (!authorized) {
    return NextResponse.json({ error: "Portrait access denied." }, { status: 403 });
  }

  if (
    !isOwnedSupporterAvatarPath({
      path: typeof profile.avatar_image_path === "string" ? profile.avatar_image_path : null,
      profileId: String(profile.id),
      userId: typeof profile.user_id === "string" ? profile.user_id : null,
    })
  ) {
    return NextResponse.json({ error: "Portrait access denied." }, { status: 403 });
  }

  const { data: fileBlob, error: downloadError } = await admin.storage
    .from(SUPPORTER_AVATAR_BUCKET)
    .download(profile.avatar_image_path);

  if (downloadError || !fileBlob) {
    return NextResponse.json({ error: "Portrait image not found." }, { status: 404 });
  }

  const arrayBuffer = await fileBlob.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const contentType = detectImageMimeFromMagicBytes(bytes);

  if (!contentType) {
    return NextResponse.json({ error: "Unsupported image format." }, { status: 415 });
  }

  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store, max-age=0",
      Pragma: "no-cache",
      "Referrer-Policy": "no-referrer",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}
