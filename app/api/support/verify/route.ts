import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { isEverletterDeveloper } from "@/lib/support/auth";
import {
  mapSupportSubmissionRow,
  sanitizeVerificationAction,
} from "@/lib/support/validation";

const SUBMISSION_SELECT_COLUMNS =
  "id, payment_channel, transaction_reference, amount_php, supporter_note, show_in_garden, garden_display_name, status, verification_note, verified_at, created_at";

function isSameOriginIfPresent(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    return true;
  }

  try {
    const originHost = new URL(origin).host;
    const forwardedHost = request.headers.get("x-forwarded-host");
    const host = forwardedHost || request.headers.get("host");
    if (host && originHost === host) {
      return true;
    }

    const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
    if (configuredSiteUrl) {
      return originHost === new URL(configuredSiteUrl).host;
    }

    return false;
  } catch {
    return false;
  }
}

export async function GET() {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Support storage is not configured.", configured: false },
      { status: 503 }
    );
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const isDeveloper = await isEverletterDeveloper(user, supabase);
    if (!isDeveloper) {
      return NextResponse.json(
        { error: "Developer authorization required." },
        { status: 403 }
      );
    }

    const { data, error } = await supabase
      .from("support_submissions")
      .select(SUBMISSION_SELECT_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      return NextResponse.json(
        { error: "Unable to load support submissions." },
        { status: 500 }
      );
    }

    const submissions = (data ?? []).map((row) =>
      mapSupportSubmissionRow(row as Record<string, unknown>)
    );

    return NextResponse.json({ submissions }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to load support submissions." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  if (!isSameOriginIfPresent(request)) {
    return NextResponse.json(
      { error: "Cross-origin verification request rejected." },
      { status: 403 }
    );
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

  const parsed = sanitizeVerificationAction(rawBody);
  if (!parsed.valid) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Support storage is not configured.", configured: false },
      { status: 503 }
    );
  }

  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const isDeveloper = await isEverletterDeveloper(user, supabase);
    if (!isDeveloper) {
      return NextResponse.json(
        { error: "Developer authorization required." },
        { status: 403 }
      );
    }

    const { data, error } = await supabase
      .from("support_submissions")
      .update({
        status: parsed.data.decision,
        verification_note: parsed.data.verificationNote,
      })
      .eq("id", parsed.data.submissionId)
      .select(SUBMISSION_SELECT_COLUMNS)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json(
        { error: "Support submission not found or cannot be updated." },
        { status: error ? 500 : 404 }
      );
    }

    return NextResponse.json(
      { submission: mapSupportSubmissionRow(data as Record<string, unknown>) },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to verify support submission." },
      { status: 500 }
    );
  }
}
