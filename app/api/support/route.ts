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
  SUPPORTER_MANAGE_COOKIE,
} from "@/lib/support/appreciation-server";
import { sanitizeSupportSubmission } from "@/lib/support/validation";

export async function POST(request: Request) {
  const csrf = verifySameOriginAndJsonRequest(request);
  if (!csrf.valid) {
    return csrfForbiddenResponse(csrf);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { submitted: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = sanitizeSupportSubmission(rawBody);
  if (!parsed.valid) {
    return NextResponse.json(
      { submitted: false, error: parsed.error },
      { status: 400 }
    );
  }

  const clientIp = getClientIpFromRequest(request);
  const rateDecision = await enforceRateLimitPolicies([
    {
      namespace: "support_ip",
      keyParts: [clientIp],
      limit: 5,
      windowSeconds: 3600,
    },
  ]);

  if (!rateDecision.allowed) {
    return rateLimitExceededResponse(rateDecision, {
      submitted: false,
      error: "Too many support notes sent recently. Please try again later.",
    });
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      {
        submitted: false,
        configured: false,
        error: "Support submission storage is not connected yet.",
      },
      { status: 503 }
    );
  }

  try {
    // Insert only allowed columns; status is strictly forced to PENDING by DB trigger & RLS.
    // Unique submission_key prevents duplicate records from repeated clicks.
    const { error } = await supabase.from("support_submissions").insert({
      submission_key: parsed.data.submissionKey,
      transaction_reference: null,
      amount_php: null,
      supporter_note: parsed.data.supporterNote,
      show_in_garden: parsed.data.showInGarden,
      garden_display_name: parsed.data.gardenDisplayName,
    });

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          {
            submitted: true,
            duplicate: true,
            status: "PENDING" as const,
            message:
              "Your support note has already been recorded as pending manual verification.",
          },
          { status: 200 }
        );
      }

      return NextResponse.json(
        {
          submitted: false,
          error: "Unable to record your support note right now. Please try again.",
        },
        { status: 500 }
      );
    }

    let manageInvitePath: string | undefined;
    let mintedToken: string | undefined;

    // Issue a server-hashed manage token when service-role storage is active
    // so supporters without an account can manage or withdraw their Garden profile later.
    if (parsed.data.submissionKey) {
      const admin = getSupabaseAdminClient();
      if (admin) {
        mintedToken = generateManageToken();
        const tokenHash = hashManageToken(mintedToken);
        await admin
          .from("support_submissions")
          .update({ manage_token_hash: tokenHash })
          .eq("submission_key", parsed.data.submissionKey);

        manageInvitePath = `/appreciation?invite=${encodeURIComponent(mintedToken)}`;
      }
    }

    const response = NextResponse.json(
      {
        submitted: true,
        status: "PENDING" as const,
        message:
          "Thank you for helping EVERLETTER bloom! Your support note is pending manual verification.",
        ...(manageInvitePath ? { manageInvitePath } : {}),
      },
      { status: 201 }
    );

    if (mintedToken) {
      response.cookies.set(SUPPORTER_MANAGE_COOKIE, mintedToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 180,
      });
    }

    return response;
  } catch {
    return NextResponse.json(
      {
        submitted: false,
        error: "Unable to record your support note right now.",
      },
      { status: 500 }
    );
  }
}
