import { NextResponse } from "next/server";
import { sanitizeInteractionInput } from "@/lib/experiences/validation";
import { recordFirstOpenAndNotifySender } from "@/lib/letters/delivery";
import {
  readUnlockCookie,
  verifyUnlockCookieValue,
} from "@/lib/letters/passcode";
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

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
      { recorded: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = sanitizeInteractionInput(rawBody);
  if (!parsed.valid) {
    return NextResponse.json(
      { recorded: false, error: parsed.error },
      { status: 400 }
    );
  }

  const clientIp = getClientIpFromRequest(request);
  const rateDecision = await enforceRateLimitPolicies([
    {
      namespace: "interact_token",
      keyParts: [clientIp, parsed.data.shareToken],
      limit: 30,
      windowSeconds: 60,
    },
    {
      namespace: "interact_ip",
      keyParts: [clientIp],
      limit: 60,
      windowSeconds: 60,
    },
  ]);

  if (!rateDecision.allowed) {
    return rateLimitExceededResponse(rateDecision, {
      recorded: false,
      error: "Too many interaction requests. Please slow down briefly.",
    });
  }

  const adminSupabase = getSupabaseAdminClient();
  const serverSupabase = adminSupabase ? null : await getSupabaseServerClient();
  const lookupClient = adminSupabase ?? serverSupabase;

  if (!lookupClient) {
    return NextResponse.json(
      { recorded: false, reason: "storage_not_configured" },
      { status: 202 }
    );
  }

  try {
    const { data: tableLetter, error: tableLookupError } = await lookupClient
      .from("letters")
      .select(
        "id, user_id, share_token, status, delivery_status, delivery_cycle, occasion, sender_display_name, is_anonymous, sender_timezone, track_interactions, notify_on_open, opened_at, scheduled_at, expires_at, password_hash"
      )
      .eq("share_token", parsed.data.shareToken)
      .maybeSingle();

    let letter: Record<string, unknown> | null =
      (tableLetter as Record<string, unknown> | null) ?? null;
    let lookupError = tableLookupError;

    if (
      !adminSupabase &&
      !letter &&
      !lookupError &&
      serverSupabase &&
      typeof serverSupabase.rpc === "function"
    ) {
      const rpcResult = await serverSupabase.rpc("get_shared_letter_by_token", {
        p_share_token: parsed.data.shareToken,
      });
      lookupError = rpcResult.error;
      if (Array.isArray(rpcResult.data)) {
        letter =
          (rpcResult.data[0] as Record<string, unknown> | undefined) ?? null;
      } else if (rpcResult.data && typeof rpcResult.data === "object") {
        letter = rpcResult.data as Record<string, unknown>;
      }
    }

    const deliveryStatus =
      letter && typeof letter.delivery_status === "string"
        ? letter.delivery_status
        : null;

    if (
      lookupError ||
      !letter ||
      letter.status === "draft" ||
      deliveryStatus === "draft" ||
      deliveryStatus === "cancelled"
    ) {
      return NextResponse.json(
        { recorded: false, error: "Letter not found." },
        { status: 404 }
      );
    }

    const now = Date.now();
    if (
      deliveryStatus === "scheduled" ||
      deliveryStatus === "processing" ||
      deliveryStatus === "failed" ||
      (typeof letter.scheduled_at === "string" &&
        Date.parse(letter.scheduled_at) > now)
    ) {
      return NextResponse.json(
        { recorded: false, error: "Letter is not yet available." },
        { status: 403 }
      );
    }

    if (
      typeof letter.expires_at === "string" &&
      Date.parse(letter.expires_at) <= now
    ) {
      return NextResponse.json(
        { recorded: false, error: "Letter has expired." },
        { status: 403 }
      );
    }

    const passwordHash =
      typeof letter.password_hash === "string" && letter.password_hash.length > 0
        ? letter.password_hash
        : null;
    const hasPasswordGate = Boolean(passwordHash || letter.has_password);

    let isPasswordUnlocked = false;
    if (hasPasswordGate) {
      if (passwordHash) {
        const cookieVal = await readUnlockCookie(parsed.data.shareToken);
        isPasswordUnlocked = verifyUnlockCookieValue(
          parsed.data.shareToken,
          passwordHash,
          cookieVal
        );
      }

      if (!isPasswordUnlocked) {
        return NextResponse.json(
          { recorded: false, error: "Password verification is required." },
          { status: 403 }
        );
      }
    }

    const isOpenEvent = parsed.data.interactionKind === "letter_opened";
    const notifyOnOpen = Boolean(letter.notify_on_open);

    if (isOpenEvent && notifyOnOpen && adminSupabase && typeof letter.user_id === "string") {
      try {
        await recordFirstOpenAndNotifySender(adminSupabase, {
          id: String(letter.id),
          user_id: letter.user_id,
          share_token: String(letter.share_token ?? parsed.data.shareToken),
          delivery_status: deliveryStatus,
          scheduled_at:
            typeof letter.scheduled_at === "string"
              ? letter.scheduled_at
              : null,
          delivery_cycle:
            typeof letter.delivery_cycle === "number" ? letter.delivery_cycle : 1,
          sender_display_name:
            typeof letter.sender_display_name === "string"
              ? letter.sender_display_name
              : null,
          is_anonymous: Boolean(letter.is_anonymous),
          occasion: typeof letter.occasion === "string" ? letter.occasion : null,
          sender_timezone:
            typeof letter.sender_timezone === "string"
              ? letter.sender_timezone
              : null,
          notify_on_open: true,
          opened_at:
            typeof letter.opened_at === "string" ? letter.opened_at : null,
        });
      } catch {
        // Non-fatal notification failure; never block recipient interaction response
      }
    }

    if (!letter.track_interactions) {
      if (isOpenEvent && notifyOnOpen) {
        return NextResponse.json(
          { recorded: false, openNotified: true },
          { status: 200 }
        );
      }

      return NextResponse.json(
        {
          recorded: false,
          privacyProtected: true,
          error: "Interaction tracking is disabled for this letter.",
        },
        { status: 403 }
      );
    }

    if (hasPasswordGate && isPasswordUnlocked && adminSupabase) {
      const { error: insertError } = await adminSupabase
        .from("letter_interactions")
        .insert({
          letter_id: String(letter.id),
          element_id: parsed.data.elementId,
          element_type: parsed.data.elementType,
          interaction_kind: parsed.data.interactionKind,
          response_text: parsed.data.responseText,
        });

      if (insertError) {
        return NextResponse.json(
          { recorded: false, error: "Unable to record interaction." },
          { status: 403 }
        );
      }

      return NextResponse.json({ recorded: true }, { status: 201 });
    }

    const { data: recorded, error: rpcError } = await lookupClient.rpc(
      "record_letter_interaction",
      {
        p_share_token: parsed.data.shareToken,
        p_element_id: parsed.data.elementId,
        p_element_type: parsed.data.elementType,
        p_interaction_kind: parsed.data.interactionKind,
        p_response_text: parsed.data.responseText,
      }
    );

    if (rpcError || !recorded) {
      return NextResponse.json(
        { recorded: false, error: "Unable to record interaction." },
        { status: 403 }
      );
    }

    return NextResponse.json({ recorded: true }, { status: 201 });
  } catch {
    return NextResponse.json(
      { recorded: false, error: "Unable to process interaction." },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { events: [], configured: false },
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

    const url = new URL(request.url);
    const letterId = url.searchParams.get("letterId");
    if (letterId && !UUID_PATTERN.test(letterId)) {
      return NextResponse.json(
        { error: "Invalid letter identifier." },
        { status: 400 }
      );
    }

    let lettersQuery = supabase
      .from("letters")
      .select("id")
      .eq("user_id", user.id)
      .eq("track_interactions", true);

    if (letterId) {
      lettersQuery = lettersQuery.eq("id", letterId);
    }

    const { data: optedInLetters, error: lettersError } = await lettersQuery;
    if (lettersError) {
      return NextResponse.json(
        { error: "Unable to load letter activity." },
        { status: 500 }
      );
    }

    const allowedIds = (optedInLetters ?? []).map((row) => String(row.id));
    if (allowedIds.length === 0) {
      return NextResponse.json({ events: [] }, { status: 200 });
    }

    const { data: rows, error: eventsError } = await supabase
      .from("letter_interactions")
      .select(
        "id, letter_id, element_id, element_type, interaction_kind, response_text, created_at"
      )
      .in("letter_id", allowedIds)
      .order("created_at", { ascending: false })
      .limit(100);

    if (eventsError) {
      return NextResponse.json(
        { error: "Unable to load interaction activity." },
        { status: 500 }
      );
    }

    const events = (rows ?? []).map((row) => ({
      id: String(row.id),
      letterId: String(row.letter_id),
      elementId: String(row.element_id),
      elementType: String(row.element_type),
      interactionKind: String(row.interaction_kind),
      responseText:
        typeof row.response_text === "string" ? row.response_text : undefined,
      createdAt: String(row.created_at),
    }));

    return NextResponse.json({ events }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to load letter activity." },
      { status: 500 }
    );
  }
}
