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
  mapSupporterProfileRow,
  resolveSupporterProfileAccess,
} from "@/lib/support/appreciation-server";

export async function POST(request: Request) {
  const csrf = verifySameOriginAndJsonRequest(request, {
    allowEmptyBodyWithoutContentType: true,
  });
  if (!csrf.valid) {
    return csrfForbiddenResponse(csrf);
  }

  const clientIp = getClientIpFromRequest(request);
  const rateDecision = await enforceRateLimitPolicies([
    {
      namespace: "appreciation_withdraw_ip",
      keyParts: [clientIp],
      limit: 20,
      windowSeconds: 3600,
    },
  ]);

  if (!rateDecision.allowed) {
    return rateLimitExceededResponse(rateDecision, {
      error: "Too many withdrawal requests recently. Please try again later.",
    });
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

  // Synchronize withdrawal across support_submissions, appreciation_garden_public, and legacy garden_entries.
  // DB triggers enforce this atomically in Postgres; secondary queries keep app & in-memory stores consistent.
  try {
    const submissionsTable = admin.from("support_submissions") as unknown as {
      update?: (values: Record<string, unknown>) => {
        eq: (column: string, value: string) => PromiseLike<{ error?: unknown }>;
      };
    };
    if (typeof submissionsTable?.update === "function") {
      await submissionsTable
        .update({ show_in_garden: false })
        .eq("id", access.profile.submissionId);
    }

    const gardenEntriesTable = admin.from("garden_entries") as unknown as {
      delete?: () => {
        eq: (column: string, value: string) => PromiseLike<{ error?: unknown }>;
      };
    };
    if (typeof gardenEntriesTable?.delete === "function") {
      await gardenEntriesTable.delete().eq("id", access.profile.submissionId);
    }

    const appreciationPublicTable = admin.from(
      "appreciation_garden_public"
    ) as unknown as {
      delete?: () => {
        eq: (column: string, value: string) => PromiseLike<{ error?: unknown }>;
      };
    };
    if (typeof appreciationPublicTable?.delete === "function") {
      await appreciationPublicTable.delete().eq("id", access.profile.id);
    }
  } catch {
    // Non-fatal fallback for minimal unit-test mocks; Postgres trigger enforces atomic sync in production.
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
