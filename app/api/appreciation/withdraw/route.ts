import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isSameOriginRequest,
  mapSupporterProfileRow,
  resolveSupporterProfileAccess,
} from "@/lib/support/appreciation-server";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin withdrawal request rejected." },
      { status: 403 }
    );
  }

  let rawBody: unknown = {};
  try {
    rawBody = await request.json();
  } catch {
    // Allow empty body withdrawal using cookie/session/query token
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
      { error: "Supporter authorization is required to withdraw participation." },
      { status: 401 }
    );
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supporter profile storage is not configured." },
      { status: 503 }
    );
  }

  const { data: updated, error } = await admin
    .from("supporter_profiles")
    .update({
      is_public: false,
      consent_granted: false,
      publication_status: "WITHDRAWN",
    })
    .eq("id", access.profile.id)
    .select(
      "id, submission_id, display_username, participate_anonymously, is_public, consent_granted, publication_status, avatar_type, avatar_preset, avatar_symbol, monogram_text, avatar_image_path, frame_style, updated_at"
    )
    .maybeSingle();

  if (error || !updated) {
    return NextResponse.json(
      { error: "Unable to withdraw public participation right now." },
      { status: 500 }
    );
  }

  const tokenParam =
    typeof record.manageToken === "string" ? record.manageToken.trim() : null;

  return NextResponse.json(
    {
      withdrawn: true,
      profile: mapSupporterProfileRow(
        updated as Record<string, unknown>,
        access.profile.verificationStatus,
        tokenParam
      ),
    },
    { status: 200 }
  );
}
