import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { dispatchImmediateDeliveryNotifications } from "@/lib/letters/delivery";
import {
  mapLetterRowToDraftPayload,
  mapLetterRowToSummary,
  sanitizeGuidedLetterPayload,
} from "@/lib/letters/drafts";
import {
  deleteUnreferencedMediaRows,
  extractReferencedManagedMediaIds,
  linkAndCleanupLetterMedia,
  verifyOwnedMediaIds,
} from "@/lib/letters/media";
import {
  isValidTimeZone,
  localDateTimeInputToUtcIso,
} from "@/lib/letters/timezone";
import type { LetterDeliveryStatus } from "@/lib/letters/types";
import {
  csrfForbiddenResponse,
  verifySameOriginAndJsonRequest,
} from "@/lib/security/csrf";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const LETTER_SELECT_COLUMNS =
  "id, share_token, status, delivery_status, delivery_cycle, wizard_step, client_draft_key, occasion_slug, occasion, creation_mode, preset_slug, recipient_name, recipient_email, recipient_salutation, body, closing_line, sender_display_name, is_anonymous, paper_tone, theme_config, interactive_elements, media_items, allow_media_downloads, music_provider, music_url, track_interactions, notify_on_open, notify_recipient_on_delivery, notify_sender_on_delivery, notify_on_delivery_failure, sender_timezone, scheduled_at, expires_at, password_hash, sent_at, delivered_at, failed_at, cancelled_at, opened_at, last_delivery_error, updated_at";

function hashLetterPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

function generateShareToken(): string {
  return crypto.randomBytes(18).toString("base64url");
}

function resolveExistingDeliveryStatus(row: {
  status?: string | null;
  delivery_status?: string | null;
  scheduled_at?: string | null;
}): LetterDeliveryStatus {
  const raw = row.delivery_status;
  if (
    raw === "draft" ||
    raw === "scheduled" ||
    raw === "processing" ||
    raw === "delivered" ||
    raw === "failed" ||
    raw === "cancelled"
  ) {
    return raw;
  }
  if (row.status === "sent") {
    if (
      typeof row.scheduled_at === "string" &&
      Date.parse(row.scheduled_at) > Date.now()
    ) {
      return "scheduled";
    }
    return "delivered";
  }
  return "draft";
}

export async function GET(request: Request) {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { authenticated: false, configured: false, letters: [] },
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
    const id = url.searchParams.get("id");
    const draftKey = url.searchParams.get("draftKey");

    if (id) {
      if (!UUID_PATTERN.test(id)) {
        return NextResponse.json(
          { error: "Invalid letter identifier." },
          { status: 400 }
        );
      }

      const { data, error } = await supabase
        .from("letters")
        .select(LETTER_SELECT_COLUMNS)
        .eq("id", id)
        .eq("user_id", user.id)
        .maybeSingle();

      if (error || !data) {
        return NextResponse.json(
          { error: "Letter draft not found." },
          { status: 404 }
        );
      }

      return NextResponse.json(
        { letter: mapLetterRowToDraftPayload(data as Record<string, unknown>) },
        { status: 200 }
      );
    }

    if (draftKey) {
      if (!UUID_PATTERN.test(draftKey)) {
        return NextResponse.json(
          { error: "Invalid draft key." },
          { status: 400 }
        );
      }

      const { data, error } = await supabase
        .from("letters")
        .select(LETTER_SELECT_COLUMNS)
        .eq("client_draft_key", draftKey.toLowerCase())
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) {
        return NextResponse.json(
          { error: "Unable to load draft." },
          { status: 500 }
        );
      }

      return NextResponse.json(
        {
          letter: data
            ? mapLetterRowToDraftPayload(data as Record<string, unknown>)
            : null,
        },
        { status: 200 }
      );
    }

    const { data, error } = await supabase
      .from("letters")
      .select(LETTER_SELECT_COLUMNS)
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json(
        { error: "Unable to load saved letters." },
        { status: 500 }
      );
    }

    const letters = (data ?? []).map((row) =>
      mapLetterRowToSummary(row as Record<string, unknown>)
    );

    return NextResponse.json({ letters }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to load saved letters." },
      { status: 500 }
    );
  }
}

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
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = sanitizeGuidedLetterPayload(rawBody);
  if (!parsed.valid) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Cloud letter storage is not configured.", configured: false },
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
        { error: "Sign in to save cloud drafts and send private letters." },
        { status: 401 }
      );
    }

    const input = parsed.data;
    const admin = getSupabaseAdminClient();
    const mediaClient = admin ?? supabase;

    const referencedMediaIds = extractReferencedManagedMediaIds(input.mediaItems);
    if (referencedMediaIds.length > 0) {
      const ownership = await verifyOwnedMediaIds(
        mediaClient,
        user.id,
        referencedMediaIds
      );
      if (!ownership.valid) {
        return NextResponse.json(
          { error: ownership.error },
          { status: 403 }
        );
      }
    }

    // Look up existing draft by id or client_draft_key (strictly scoped to user.id)
    // to prevent duplicate draft creation on rapid autosaves or refreshes.
    let existingRow: {
      id: string;
      share_token: string;
      status: string;
      delivery_status?: string | null;
      delivery_cycle?: number | null;
      sent_at: string | null;
      delivered_at?: string | null;
      scheduled_at?: string | null;
      password_hash: string | null;
    } | null = null;

    if (input.letterId) {
      const { data } = await supabase
        .from("letters")
        .select(
          "id, share_token, status, delivery_status, delivery_cycle, sent_at, delivered_at, scheduled_at, password_hash"
        )
        .eq("id", input.letterId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) {
        existingRow = data;
      }
    }

    if (!existingRow) {
      const { data } = await supabase
        .from("letters")
        .select(
          "id, share_token, status, delivery_status, delivery_cycle, sent_at, delivered_at, scheduled_at, password_hash"
        )
        .eq("client_draft_key", input.clientDraftKey)
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) {
        existingRow = data;
      }
    }

    const existingDeliveryStatus = existingRow
      ? resolveExistingDeliveryStatus(existingRow)
      : "draft";

    if (existingRow && existingDeliveryStatus === "processing") {
      return NextResponse.json(
        {
          error:
            "This letter is currently being delivered and cannot be modified right now.",
        },
        { status: 409 }
      );
    }

    if (existingRow && existingDeliveryStatus === "delivered") {
      return NextResponse.json(
        {
          error:
            "This letter has already been delivered and can no longer be edited.",
        },
        { status: 409 }
      );
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const scheduledMs = input.scheduledAt ? Date.parse(input.scheduledAt) : NaN;

    if (
      input.action === "send" &&
      input.scheduledAt &&
      !Number.isNaN(scheduledMs) &&
      scheduledMs < nowMs - 60_000
    ) {
      return NextResponse.json(
        {
          error:
            "Scheduled delivery time must be in the future, or clear scheduling to deliver immediately.",
        },
        { status: 400 }
      );
    }

    const isFutureSchedule =
      input.action === "send" &&
      Boolean(input.scheduledAt) &&
      !Number.isNaN(scheduledMs) &&
      scheduledMs > nowMs;

    const nextDeliveryStatus: LetterDeliveryStatus =
      input.action === "send"
        ? isFutureSchedule
          ? "scheduled"
          : "delivered"
        : "draft";

    const nextStatus = nextDeliveryStatus === "draft" ? "draft" : "sent";
    const shareToken = existingRow?.share_token || generateShareToken();

    const currentCycle =
      existingRow && typeof existingRow.delivery_cycle === "number"
        ? existingRow.delivery_cycle
        : 1;
    const shouldAdvanceCycle =
      Boolean(existingRow) &&
      nextDeliveryStatus !== "draft" &&
      (existingDeliveryStatus === "failed" ||
        existingDeliveryStatus === "cancelled" ||
        (existingDeliveryStatus === "scheduled" &&
          existingRow?.scheduled_at !== input.scheduledAt));
    const nextDeliveryCycle = shouldAdvanceCycle
      ? currentCycle + 1
      : currentCycle;

    const deliveredAt =
      nextDeliveryStatus === "delivered"
        ? existingRow?.delivered_at || existingRow?.sent_at || nowIso
        : null;
    const sentAt =
      nextDeliveryStatus === "delivered"
        ? existingRow?.sent_at || deliveredAt
        : null;

    let nextPasswordHash: string | null | undefined;
    if (input.letterPassword) {
      nextPasswordHash = hashLetterPassword(input.letterPassword);
    } else if (input.clearPassword) {
      nextPasswordHash = null;
    }

    const writeRecord: Record<string, unknown> = {
      share_token: shareToken,
      status: nextStatus,
      delivery_status: nextDeliveryStatus,
      delivery_cycle: nextDeliveryCycle,
      wizard_step: input.wizardStep,
      occasion_slug: input.occasionSlug,
      occasion: input.occasion,
      creation_mode: input.creationMode,
      preset_slug: input.presetSlug,
      recipient_name: input.recipientName,
      recipient_email: input.recipientEmail,
      recipient_salutation: input.recipient,
      body: input.body,
      closing_line: input.closing,
      sender_display_name: input.sender,
      is_anonymous: input.isAnonymous,
      paper_tone: input.theme.paperTone,
      theme_config: input.theme,
      interactive_elements: input.interactiveElements,
      media_items: input.mediaItems,
      allow_media_downloads: input.allowMediaDownloads,
      music_provider: input.musicProvider,
      music_url: input.musicUrl,
      track_interactions: input.trackInteractions,
      notify_on_open: input.notifyOnOpen,
      notify_recipient_on_delivery: input.notifyRecipientOnDelivery,
      notify_sender_on_delivery: input.notifySenderOnDelivery,
      notify_on_delivery_failure: input.notifyOnDeliveryFailure,
      sender_timezone: input.senderTimezone,
      scheduled_at:
        nextDeliveryStatus === "delivered" ? null : input.scheduledAt,
      expires_at: input.expiresAt,
      sent_at: sentAt,
      cancelled_at: null,
    };

    if (nextPasswordHash !== undefined) {
      writeRecord.password_hash = nextPasswordHash;
    }

    const result = existingRow
      ? await supabase
          .from("letters")
          .update(writeRecord)
          .eq("id", existingRow.id)
          .eq("user_id", user.id)
          .select(LETTER_SELECT_COLUMNS)
          .single()
      : await supabase
          .from("letters")
          .insert({
            ...writeRecord,
            client_draft_key: input.clientDraftKey,
          })
          .select(LETTER_SELECT_COLUMNS)
          .single();

    if (result.error || !result.data) {
      const code = result.error?.code ?? "";
      const msg = result.error?.message?.toLowerCase() ?? "";
      console.error("[api/letters] Failed to persist letter", {
        action: input.action,
        operation: existingRow ? "update" : "insert",
        code,
        message: result.error?.message ?? "No row returned",
      });
      const isConflict =
        code === "23505" ||
        msg.includes("while delivery is in progress") ||
        msg.includes("delivered letters");
      return NextResponse.json(
        {
          error:
            code === "23505"
              ? "This draft was just updated. Please tap Confirm & Send again."
              : isConflict
                ? "This letter is currently delivering or has already been delivered."
                : "Could not save your letter right now.",
        },
        { status: isConflict ? 409 : 500 }
      );
    }

    const resultRow = result.data as Record<string, unknown>;
    const letter = mapLetterRowToDraftPayload(resultRow);

    if (letter.id) {
      try {
        await linkAndCleanupLetterMedia({
          supabase: mediaClient,
          storageClient: mediaClient,
          userId: user.id,
          letterId: letter.id,
          clientDraftKey: input.clientDraftKey,
          activeMediaItems: input.mediaItems,
        });
      } catch {
        // Non-fatal cleanup error; never fail letter save/send after DB commit
      }
    }

    if (nextDeliveryStatus === "delivered" && admin && letter.id) {
      try {
        const persistedDeliveredAt =
          typeof resultRow.delivered_at === "string"
            ? resultRow.delivered_at
            : deliveredAt ?? nowIso;
        await dispatchImmediateDeliveryNotifications(admin, {
          id: letter.id,
          userId: user.id,
          shareToken,
          deliveryStatus: nextDeliveryStatus,
          scheduledAt: null,
          deliveryCycle: nextDeliveryCycle,
          senderDisplayName: input.sender,
          isAnonymous: input.isAnonymous,
          occasion: input.occasion,
          recipientEmail: input.recipientEmail,
          notifyRecipientOnDelivery: input.notifyRecipientOnDelivery,
          notifySenderOnDelivery: input.notifySenderOnDelivery,
          senderTimezone: input.senderTimezone,
          deliveredAt: persistedDeliveredAt,
        });
      } catch {
        // Non-fatal notification failure; immediate delivery already succeeded
      }
    }

    return NextResponse.json(
      {
        letter,
        shareUrl:
          nextDeliveryStatus === "delivered" ? `/letter/${shareToken}` : null,
        scheduledDelivery: nextDeliveryStatus === "scheduled",
        deliveryStatus: nextDeliveryStatus,
        savedAt: new Date().toISOString(),
      },
      { status: existingRow ? 200 : 201 }
    );
  } catch (err) {
    console.error("[api/letters] Unexpected error saving letter", {
      message: err instanceof Error ? err.message : String(err),
    });
    return NextResponse.json(
      { error: "Could not save your letter right now." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const csrf = verifySameOriginAndJsonRequest(request);
  if (!csrf.valid) {
    return csrfForbiddenResponse(csrf);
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

  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return NextResponse.json(
      { error: "Schedule action payload is required." },
      { status: 400 }
    );
  }

  const record = rawBody as Record<string, unknown>;
  const id = typeof record.id === "string" ? record.id.trim() : "";
  const action =
    record.action === "cancel" || record.action === "reschedule"
      ? record.action
      : null;

  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json(
      { error: "Valid letter identifier is required." },
      { status: 400 }
    );
  }

  if (!action) {
    return NextResponse.json(
      { error: "Unsupported delivery action." },
      { status: 400 }
    );
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Cloud letter storage is not configured.", configured: false },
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

    const { data: existing, error: fetchError } = await supabase
      .from("letters")
      .select(
        "id, status, delivery_status, delivery_cycle, scheduled_at, expires_at, sender_timezone"
      )
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (fetchError || !existing) {
      return NextResponse.json(
        { error: "Letter could not be found." },
        { status: 404 }
      );
    }

    const currentStatus = resolveExistingDeliveryStatus(existing);
    if (currentStatus === "delivered" || currentStatus === "processing") {
      return NextResponse.json(
        {
          error:
            currentStatus === "delivered"
              ? "Delivered letters cannot be cancelled or rescheduled."
              : "This letter is currently delivering and cannot be modified right now.",
        },
        { status: 409 }
      );
    }

    if (action === "cancel") {
      const { data: updated, error: updateError } = await supabase
        .from("letters")
        .update({
          status: "draft",
          delivery_status: "cancelled",
          cancelled_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("user_id", user.id)
        .select(LETTER_SELECT_COLUMNS)
        .single();

      if (updateError || !updated) {
        const msg = updateError?.message?.toLowerCase() ?? "";
        const isConflict =
          msg.includes("while delivery is in progress") ||
          msg.includes("delivered letters");
        return NextResponse.json(
          {
            error: isConflict
              ? "This letter is currently delivering or has already been delivered."
              : "Could not cancel scheduled delivery right now.",
          },
          { status: isConflict ? 409 : 500 }
        );
      }

      return NextResponse.json(
        {
          letter: mapLetterRowToSummary(updated as Record<string, unknown>),
        },
        { status: 200 }
      );
    }

    const rawTimezone =
      typeof record.senderTimezone === "string"
        ? record.senderTimezone.trim()
        : typeof existing.sender_timezone === "string"
          ? existing.sender_timezone
          : "UTC";
    const senderTimezone = isValidTimeZone(rawTimezone) ? rawTimezone : "UTC";

    const rawScheduledAt =
      typeof record.scheduledAt === "string" ? record.scheduledAt.trim() : "";
    const utcScheduledAt = rawScheduledAt
      ? localDateTimeInputToUtcIso(rawScheduledAt, senderTimezone)
      : null;

    if (!utcScheduledAt) {
      return NextResponse.json(
        { error: "Please provide a valid future delivery date and time." },
        { status: 400 }
      );
    }

    const scheduledMs = Date.parse(utcScheduledAt);
    if (scheduledMs <= Date.now() + 30_000) {
      return NextResponse.json(
        { error: "Rescheduled delivery time must be in the future." },
        { status: 400 }
      );
    }

    if (
      typeof existing.expires_at === "string" &&
      Date.parse(existing.expires_at) <= scheduledMs
    ) {
      return NextResponse.json(
        {
          error:
            "Rescheduled delivery time must be earlier than the letter's expiration time.",
        },
        { status: 400 }
      );
    }

    const nextCycle =
      (typeof existing.delivery_cycle === "number"
        ? existing.delivery_cycle
        : 1) + 1;

    const { data: updated, error: updateError } = await supabase
      .from("letters")
      .update({
        status: "sent",
        delivery_status: "scheduled",
        scheduled_at: utcScheduledAt,
        sender_timezone: senderTimezone,
        delivery_cycle: nextCycle,
        cancelled_at: null,
      })
      .eq("id", id)
      .eq("user_id", user.id)
      .select(LETTER_SELECT_COLUMNS)
      .single();

    if (updateError || !updated) {
      const msg = updateError?.message?.toLowerCase() ?? "";
      const isConflict =
        msg.includes("while delivery is in progress") ||
        msg.includes("delivered letters");
      return NextResponse.json(
        {
          error: isConflict
            ? "This letter is currently delivering or has already been delivered."
            : "Could not reschedule delivery right now.",
        },
        { status: isConflict ? 409 : 500 }
      );
    }

    return NextResponse.json(
      {
        letter: mapLetterRowToSummary(updated as Record<string, unknown>),
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not update scheduled delivery right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const csrf = verifySameOriginAndJsonRequest(request, {
    allowEmptyBodyWithoutContentType: true,
  });
  if (!csrf.valid) {
    return csrfForbiddenResponse(csrf);
  }

  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id || !UUID_PATTERN.test(id)) {
    return NextResponse.json(
      { error: "Valid draft identifier is required." },
      { status: 400 }
    );
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Cloud letter storage is not configured.", configured: false },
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

    const admin = getSupabaseAdminClient();
    const mediaClient = admin ?? supabase;

    const { data: existingToDelete } = await supabase
      .from("letters")
      .select("id, client_draft_key, media_items, photos")
      .eq("id", id)
      .eq("user_id", user.id)
      .maybeSingle();

    const candidateMediaIds = existingToDelete
      ? extractReferencedManagedMediaIds(
          existingToDelete.media_items,
          existingToDelete.photos
        )
      : [];

    let candidateRows: Array<{ id: string; storage_path: string }> = [];
    if (existingToDelete) {
      const draftKey =
        typeof existingToDelete.client_draft_key === "string"
          ? existingToDelete.client_draft_key
          : null;
      const orParts = [`letter_id.eq.${id}`];
      if (draftKey) orParts.push(`client_draft_key.eq.${draftKey}`);
      if (candidateMediaIds.length > 0) {
        orParts.push(`id.in.(${candidateMediaIds.join(",")})`);
      }

      const { data: mediaCandidates } = await mediaClient
        .from("letter_media_objects")
        .select("id, storage_path")
        .eq("user_id", user.id)
        .or(orParts.join(","));

      if (Array.isArray(mediaCandidates)) {
        candidateRows = mediaCandidates.map((row) => ({
          id: String(row.id),
          storage_path: String(row.storage_path),
        }));
      }
    }

    const { error } = await supabase
      .from("letters")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json(
        { error: "Unable to delete letter draft." },
        { status: 500 }
      );
    }

    if (candidateRows.length > 0) {
      try {
        await deleteUnreferencedMediaRows({
          supabase: mediaClient,
          storageClient: mediaClient,
          userId: user.id,
          candidates: candidateRows,
          excludeLetterId: id,
        });
      } catch {
        // Non-fatal orphan cleanup failure after deleting letter
      }
    }

    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Unable to delete letter draft." },
      { status: 500 }
    );
  }
}
