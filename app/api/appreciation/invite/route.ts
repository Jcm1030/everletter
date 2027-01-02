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
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  generateManageToken,
  hashManageToken,
} from "@/lib/support/appreciation-server";
import { isEverletterDeveloper } from "@/lib/support/auth";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const csrf = verifySameOriginAndJsonRequest(request);
  if (!csrf.valid) {
    return csrfForbiddenResponse(csrf);
  }

  const clientIp = getClientIpFromRequest(request);
  const rateDecision = await enforceRateLimitPolicies([
    {
      namespace: "appreciation_invite_ip",
      keyParts: [clientIp],
      limit: 30,
      windowSeconds: 3600,
    },
  ]);

  if (!rateDecision.allowed) {
    return rateLimitExceededResponse(rateDecision, {
      error: "Too many invitation requests recently. Please try again later.",
    });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const submissionId =
    rawBody &&
    typeof rawBody === "object" &&
    typeof (rawBody as Record<string, unknown>).submissionId === "string"
      ? ((rawBody as Record<string, unknown>).submissionId as string).trim()
      : "";

  if (!UUID_PATTERN.test(submissionId)) {
    return NextResponse.json(
      { error: "Valid submission identifier is required." },
      { status: 400 }
    );
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Support storage is not configured." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  if (!(await isEverletterDeveloper(user, supabase))) {
    return NextResponse.json(
      { error: "Developer authorization required." },
      { status: 403 }
    );
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Service storage client is not configured." },
      { status: 503 }
    );
  }

  const { data: submission } = await admin
    .from("support_submissions")
    .select("id, status")
    .eq("id", submissionId)
    .maybeSingle();

  if (!submission) {
    return NextResponse.json(
      { error: "Support submission not found." },
      { status: 404 }
    );
  }

  if (submission.status !== "CONFIRMED") {
    return NextResponse.json(
      {
        error:
          "Only manually confirmed support submissions can receive a Garden customization invite.",
      },
      { status: 400 }
    );
  }

  const inviteToken = generateManageToken();
  const tokenHash = hashManageToken(inviteToken);

  const { error: updateError } = await admin
    .from("supporter_profiles")
    .update({ manage_token_hash: tokenHash })
    .eq("submission_id", submissionId);

  if (updateError) {
    return NextResponse.json(
      { error: "Unable to create Garden invite link right now." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      invitePath: `/appreciation#invite=${encodeURIComponent(inviteToken)}`,
    },
    { status: 200 }
  );
}
