import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isValidNotificationEmail,
  type NotificationEventType,
  sanitizeEmailError,
  sendEverletterNotificationEmail,
} from "@/lib/notifications/email";

export const DEFAULT_DELIVERY_BATCH_SIZE = 20;
export const DEFAULT_DELIVERY_MAX_ATTEMPTS = 5;
export const DEFAULT_STALE_LOCK_SECONDS = 300;

export interface ScheduledLetterRow {
  id: string;
  user_id: string;
  share_token: string;
  status: string;
  delivery_status: string;
  occasion?: string | null;
  sender_display_name?: string | null;
  is_anonymous?: boolean;
  recipient_email?: string | null;
  sender_timezone?: string | null;
  notify_recipient_on_delivery?: boolean;
  notify_sender_on_delivery?: boolean;
  notify_on_delivery_failure?: boolean;
  notify_on_open?: boolean;
  delivery_attempts: number;
  delivery_cycle: number;
  scheduled_at: string | null;
  expires_at: string | null;
  sent_at: string | null;
  delivered_at?: string | null;
  opened_at?: string | null;
}

export interface DeliveryWorkerSummary {
  processed: number;
  delivered: number;
  retried: number;
  failed: number;
  notificationsSent: number;
  notificationsSkipped: number;
  durationMs: number;
}

function computeRetryAtIso(attemptNumber: number): string {
  const backoffMinutes = Math.min(60, Math.pow(2, Math.max(0, attemptNumber - 1)) * 2);
  return new Date(Date.now() + backoffMinutes * 60_000).toISOString();
}

export function sanitizeSafeDeliveryError(
  rawError: string | null | undefined,
  redactions: Array<string | null | undefined> = []
): string {
  const base = sanitizeEmailError(rawError);
  let cleaned = base.replace(/[\r\n\t]+/g, " ");
  for (const secret of redactions) {
    if (typeof secret === "string" && secret.trim().length >= 3) {
      cleaned = cleaned.split(secret.trim()).join("[redacted]");
    }
  }
  cleaned = cleaned
    .replace(/https?:\/\/\S+/gi, "[redacted-url]")
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/\b(re|sb|sbp|eyJ)[A-Za-z0-9._-]+/g, "[redacted]")
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[redacted-email]")
    .trim();

  if (!cleaned) {
    return "Scheduled delivery encountered a temporary error.";
  }
  return cleaned.slice(0, 200);
}

export type DeliveryAuditEventType =
  | "scheduled"
  | "rescheduled"
  | "cancelled"
  | "claimed"
  | "delivered"
  | "retry_scheduled"
  | "failed";

export interface SafeDeliveryAuditRecord {
  letterId: string;
  eventType: DeliveryAuditEventType;
  actorType: "sender" | "worker" | "system";
  fromStatus: string | null;
  toStatus: string;
  deliveryCycle: number;
  attemptNumber: number;
  scheduledFor: string | null;
  nextRetryAt: string | null;
  safeReason: string | null;
}

export function buildSafeDeliveryAuditRecord(params: {
  letterId: string;
  eventType: DeliveryAuditEventType;
  actorType: "sender" | "worker" | "system";
  fromStatus?: string | null;
  toStatus: string;
  deliveryCycle?: number;
  attemptNumber?: number;
  scheduledFor?: string | null;
  nextRetryAt?: string | null;
  rawReason?: string | null;
  redactions?: Array<string | null | undefined>;
}): SafeDeliveryAuditRecord {
  return {
    letterId: params.letterId,
    eventType: params.eventType,
    actorType: params.actorType,
    fromStatus: params.fromStatus ?? null,
    toStatus: params.toStatus,
    deliveryCycle: Math.max(1, Number(params.deliveryCycle) || 1),
    attemptNumber: Math.max(0, Number(params.attemptNumber) || 0),
    scheduledFor: params.scheduledFor ?? null,
    nextRetryAt: params.nextRetryAt ?? null,
    safeReason: params.rawReason
      ? sanitizeSafeDeliveryError(params.rawReason, params.redactions)
      : null,
  };
}

interface ClaimedUpdateQuery {
  eq?: (
    col: string,
    val: unknown
  ) => ClaimedUpdateQuery &
    PromiseLike<{ error?: { message?: string } | null; data?: unknown }>;
  select?: (cols: string) => {
    maybeSingle: () => Promise<{
      data?: { id?: string } | null;
      error?: { message?: string } | null;
    }>;
  };
}

async function updateClaimedLetterState(params: {
  adminClient: SupabaseClient;
  letterId: string;
  deliveryCycle: number;
  attempts: number;
  payload: Record<string, unknown>;
}): Promise<{ updated: boolean; error: { message?: string } | null }> {
  const { adminClient, letterId, deliveryCycle, attempts, payload } = params;
  const query = adminClient
    .from("letters")
    .update(payload)
    .eq("id", letterId) as unknown as ClaimedUpdateQuery &
    PromiseLike<{ error?: { message?: string } | null }>;

  // Chain strict optimistic concurrency guards when using real Supabase PostgREST builder
  if (typeof query.eq === "function") {
    let guarded: ClaimedUpdateQuery &
      PromiseLike<{ error?: { message?: string } | null; data?: unknown }> =
      query.eq("delivery_status", "processing");
    if (typeof guarded.eq === "function") {
      guarded = guarded.eq("delivery_cycle", deliveryCycle);
    }
    if (typeof guarded.eq === "function") {
      guarded = guarded.eq("delivery_attempts", attempts);
    }
    if (typeof guarded.select === "function") {
      const res = await guarded.select("id").maybeSingle();
      return {
        updated: Boolean(res?.data?.id),
        error: res?.error ?? null,
      };
    }
    const res = await guarded;
    return {
      updated: !res?.error,
      error: res?.error ?? null,
    };
  }

  const res = await query;
  return {
    updated: !res?.error,
    error: res?.error ?? null,
  };
}

async function resolveSenderAccountEmail(
  adminClient: SupabaseClient,
  userId: string
): Promise<string | null> {
  try {
    const adminAuth = (
      adminClient as unknown as {
        auth?: {
          admin?: {
            getUserById?: (
              id: string
            ) => Promise<{ data?: { user?: { email?: string | null } } }>;
          };
        };
      }
    ).auth?.admin;

    if (!adminAuth || typeof adminAuth.getUserById !== "function") {
      return null;
    }

    const res = await adminAuth.getUserById(userId);
    const email = res?.data?.user?.email;
    return isValidNotificationEmail(email) ? email!.trim() : null;
  } catch {
    return null;
  }
}

async function dispatchIdempotentNotification(params: {
  adminClient: SupabaseClient;
  letterId: string;
  deliveryCycle: number;
  eventType: NotificationEventType;
  toEmail: string | null | undefined;
  shareToken: string;
  senderDisplayName: string;
  occasion: string;
  timestampIso: string;
  timeZone?: string | null;
  safeFailureReason?: string | null;
}): Promise<{
  outcome: "sent" | "failed" | "skipped";
  retryable: boolean;
  errorMessage: string | null;
}> {
  const {
    adminClient,
    letterId,
    deliveryCycle,
    eventType,
    toEmail,
    shareToken,
    senderDisplayName,
    occasion,
    timestampIso,
    timeZone,
    safeFailureReason,
  } = params;

  const { data: existingLog } = await adminClient
    .from("letter_notifications")
    .select("id, status")
    .eq("letter_id", letterId)
    .eq("delivery_cycle", deliveryCycle)
    .eq("event_type", eventType)
    .maybeSingle();

  if (
    existingLog &&
    (existingLog.status === "sent" || existingLog.status === "pending")
  ) {
    return { outcome: "skipped", retryable: false, errorMessage: null };
  }

  if (!existingLog) {
    const { error: reserveError } = await adminClient
      .from("letter_notifications")
      .insert({
        letter_id: letterId,
        delivery_cycle: deliveryCycle,
        event_type: eventType,
        channel: "email",
        status: "pending",
      });

    if (reserveError) {
      // Unique constraint conflict from an overlapping worker means another worker handled it
      return { outcome: "skipped", retryable: false, errorMessage: null };
    }
  } else {
    const { error: resetError } = await adminClient
      .from("letter_notifications")
      .update({ status: "pending", error_message: null })
      .eq("id", existingLog.id);

    if (resetError) {
      return {
        outcome: "failed",
        retryable: true,
        errorMessage: "Unable to reserve notification log entry.",
      };
    }
  }

  const sendResult = await sendEverletterNotificationEmail({
    eventType,
    toEmail,
    shareToken,
    senderDisplayName,
    occasion,
    timestampIso,
    timeZone,
    safeFailureReason,
    idempotencyKey: `everletter-${letterId}-c${deliveryCycle}-${eventType}`,
  });

  const { error: logUpdateError } = await adminClient
    .from("letter_notifications")
    .update({
      status: sendResult.status,
      provider: sendResult.provider,
      provider_message_id: sendResult.providerMessageId,
      error_message: sendResult.errorMessage,
      sent_at: sendResult.status === "sent" ? new Date().toISOString() : null,
    })
    .eq("letter_id", letterId)
    .eq("delivery_cycle", deliveryCycle)
    .eq("event_type", eventType);

  if (logUpdateError && sendResult.status === "failed") {
    return {
      outcome: sendResult.status,
      retryable: sendResult.retryable,
      errorMessage: sendResult.errorMessage,
    };
  }

  return {
    outcome: sendResult.status,
    retryable: sendResult.retryable,
    errorMessage: sendResult.errorMessage,
  };
}

export async function processDueScheduledLetters(
  adminClient: SupabaseClient,
  options?: {
    batchSize?: number;
    maxAttempts?: number;
    staleLockSeconds?: number;
  }
): Promise<DeliveryWorkerSummary> {
  const startedAt = Date.now();
  const batchSize = options?.batchSize ?? DEFAULT_DELIVERY_BATCH_SIZE;
  const maxAttempts = options?.maxAttempts ?? DEFAULT_DELIVERY_MAX_ATTEMPTS;
  const staleLockSeconds =
    options?.staleLockSeconds ?? DEFAULT_STALE_LOCK_SECONDS;

  const summary: DeliveryWorkerSummary = {
    processed: 0,
    delivered: 0,
    retried: 0,
    failed: 0,
    notificationsSent: 0,
    notificationsSkipped: 0,
    durationMs: 0,
  };

  const { data: claimedRows, error: claimError } = await adminClient.rpc(
    "claim_due_scheduled_letters",
    {
      p_batch_size: batchSize,
      p_max_attempts: maxAttempts,
      p_stale_lock_seconds: staleLockSeconds,
    }
  );

  if (claimError || !Array.isArray(claimedRows) || claimedRows.length === 0) {
    summary.durationMs = Date.now() - startedAt;
    return summary;
  }

  const senderEmailCache = new Map<string, string | null>();
  const getSenderEmail = async (userId: string) => {
    if (!senderEmailCache.has(userId)) {
      senderEmailCache.set(userId, await resolveSenderAccountEmail(adminClient, userId));
    }
    return senderEmailCache.get(userId) ?? null;
  };

  for (const rawRow of claimedRows) {
    const letter = rawRow as ScheduledLetterRow;
    summary.processed += 1;
    const nowIso = new Date().toISOString();
    const deliveryCycle = Number(letter.delivery_cycle) || 1;
    const attempts = Number(letter.delivery_attempts) || 1;
    const senderLabel = letter.is_anonymous
      ? "Someone who cares"
      : letter.sender_display_name || "Someone who cares";
    const occasion = letter.occasion || "Private Letter";
    const redactions = [letter.share_token, letter.recipient_email];

    // Defense-in-depth: never deliver drafts, cancelled letters, or pre-schedule letters
    if (
      letter.status !== "sent" ||
      !letter.scheduled_at ||
      Number.isNaN(Date.parse(letter.scheduled_at)) ||
      Date.parse(letter.scheduled_at) > Date.now()
    ) {
      await updateClaimedLetterState({
        adminClient,
        letterId: letter.id,
        deliveryCycle,
        attempts,
        payload: {
          delivery_status: letter.status === "sent" ? "scheduled" : "draft",
          processing_started_at: null,
        },
      });
      continue;
    }

    // Permanent check: did the letter expire before its scheduled delivery ran?
    if (
      typeof letter.expires_at === "string" &&
      Date.parse(letter.expires_at) <= Date.now()
    ) {
      const safeError = "Letter expiration time passed before scheduled delivery.";
      await updateClaimedLetterState({
        adminClient,
        letterId: letter.id,
        deliveryCycle,
        attempts,
        payload: {
          delivery_status: "failed",
          failed_at: nowIso,
          next_retry_at: null,
          processing_started_at: null,
          last_delivery_error: safeError,
        },
      });

      summary.failed += 1;

      if (letter.notify_on_delivery_failure !== false) {
        const senderEmail = await getSenderEmail(letter.user_id);
        const failNotice = await dispatchIdempotentNotification({
          adminClient,
          letterId: letter.id,
          deliveryCycle,
          eventType: "sender_failed",
          toEmail: senderEmail,
          shareToken: letter.share_token,
          senderDisplayName: senderLabel,
          occasion,
          timestampIso: nowIso,
          timeZone: letter.sender_timezone,
          safeFailureReason: safeError,
        });
        if (failNotice.outcome === "sent") summary.notificationsSent += 1;
        else if (failNotice.outcome === "skipped") summary.notificationsSkipped += 1;
      }
      continue;
    }

    // Attempt optional recipient delivery email if configured & requested
    let recipientDeliveryFailure: {
      retryable: boolean;
      errorMessage: string;
    } | null = null;

    if (
      letter.notify_recipient_on_delivery !== false &&
      isValidNotificationEmail(letter.recipient_email)
    ) {
      const recipientNotice = await dispatchIdempotentNotification({
        adminClient,
        letterId: letter.id,
        deliveryCycle,
        eventType: "recipient_delivery",
        toEmail: letter.recipient_email,
        shareToken: letter.share_token,
        senderDisplayName: senderLabel,
        occasion,
        timestampIso: nowIso,
        timeZone: letter.sender_timezone,
      });

      if (recipientNotice.outcome === "sent") {
        summary.notificationsSent += 1;
      } else if (recipientNotice.outcome === "skipped") {
        summary.notificationsSkipped += 1;
      } else if (recipientNotice.outcome === "failed") {
        recipientDeliveryFailure = {
          retryable: recipientNotice.retryable,
          errorMessage: sanitizeSafeDeliveryError(
            recipientNotice.errorMessage,
            redactions
          ),
        };
      }
    }

    if (recipientDeliveryFailure) {
      const canRetry =
        recipientDeliveryFailure.retryable && attempts < maxAttempts;
      const nextRetryAt = canRetry ? computeRetryAtIso(attempts) : null;

      await updateClaimedLetterState({
        adminClient,
        letterId: letter.id,
        deliveryCycle,
        attempts,
        payload: {
          delivery_status: "failed",
          failed_at: nowIso,
          next_retry_at: nextRetryAt,
          processing_started_at: null,
          last_delivery_error: recipientDeliveryFailure.errorMessage,
        },
      });

      if (canRetry) {
        summary.retried += 1;
      } else {
        summary.failed += 1;
        if (letter.notify_on_delivery_failure !== false) {
          const senderEmail = await getSenderEmail(letter.user_id);
          const failNotice = await dispatchIdempotentNotification({
            adminClient,
            letterId: letter.id,
            deliveryCycle,
            eventType: "sender_failed",
            toEmail: senderEmail,
            shareToken: letter.share_token,
            senderDisplayName: senderLabel,
            occasion,
            timestampIso: nowIso,
            timeZone: letter.sender_timezone,
            safeFailureReason: recipientDeliveryFailure.errorMessage,
          });
          if (failNotice.outcome === "sent") summary.notificationsSent += 1;
          else if (failNotice.outcome === "skipped") summary.notificationsSkipped += 1;
        }
      }
      continue;
    }

    // Delivery succeeded -> atomically expose letter and record timestamp
    const deliverResult = await updateClaimedLetterState({
      adminClient,
      letterId: letter.id,
      deliveryCycle,
      attempts,
      payload: {
        status: "sent",
        delivery_status: "delivered",
        delivered_at: nowIso,
        sent_at: letter.sent_at ?? nowIso,
        processing_started_at: null,
        failed_at: null,
        next_retry_at: null,
        last_delivery_error: null,
      },
    });

    if (deliverResult.error) {
      const safeError = sanitizeSafeDeliveryError(
        deliverResult.error.message,
        redactions
      );
      const canRetry = attempts < maxAttempts;
      await updateClaimedLetterState({
        adminClient,
        letterId: letter.id,
        deliveryCycle,
        attempts,
        payload: {
          delivery_status: "failed",
          failed_at: nowIso,
          next_retry_at: canRetry ? computeRetryAtIso(attempts) : null,
          processing_started_at: null,
          last_delivery_error: safeError,
        },
      });
      if (canRetry) summary.retried += 1;
      else summary.failed += 1;
      continue;
    }

    if (!deliverResult.updated) {
      continue;
    }

    summary.delivered += 1;

    // Optional sender delivery confirmation email (non-fatal if email skips/fails)
    if (letter.notify_sender_on_delivery !== false) {
      const senderEmail = await getSenderEmail(letter.user_id);
      const senderNotice = await dispatchIdempotentNotification({
        adminClient,
        letterId: letter.id,
        deliveryCycle,
        eventType: "sender_delivered",
        toEmail: senderEmail,
        shareToken: letter.share_token,
        senderDisplayName: senderLabel,
        occasion,
        timestampIso: nowIso,
        timeZone: letter.sender_timezone,
      });
      if (senderNotice.outcome === "sent") summary.notificationsSent += 1;
      else if (senderNotice.outcome === "skipped") summary.notificationsSkipped += 1;
    }
  }

  summary.durationMs = Date.now() - startedAt;
  return summary;
}

export async function dispatchImmediateDeliveryNotifications(
  adminClient: SupabaseClient,
  letter: {
    id: string;
    userId: string;
    shareToken: string;
    deliveryStatus?: string;
    scheduledAt?: string | null;
    deliveryCycle: number;
    senderDisplayName: string;
    isAnonymous: boolean;
    occasion: string;
    recipientEmail: string | null;
    notifyRecipientOnDelivery: boolean;
    notifySenderOnDelivery: boolean;
    senderTimezone: string;
    deliveredAt: string;
  }
): Promise<void> {
  if (letter.deliveryStatus && letter.deliveryStatus !== "delivered") {
    return;
  }
  if (
    typeof letter.scheduledAt === "string" &&
    Date.parse(letter.scheduledAt) > Date.now()
  ) {
    return;
  }

  const senderLabel = letter.isAnonymous
    ? "Someone who cares"
    : letter.senderDisplayName || "Someone who cares";

  if (
    letter.notifyRecipientOnDelivery &&
    isValidNotificationEmail(letter.recipientEmail)
  ) {
    await dispatchIdempotentNotification({
      adminClient,
      letterId: letter.id,
      deliveryCycle: letter.deliveryCycle,
      eventType: "recipient_delivery",
      toEmail: letter.recipientEmail,
      shareToken: letter.shareToken,
      senderDisplayName: senderLabel,
      occasion: letter.occasion,
      timestampIso: letter.deliveredAt,
      timeZone: letter.senderTimezone,
    });
  }

  if (letter.notifySenderOnDelivery) {
    const senderEmail = await resolveSenderAccountEmail(adminClient, letter.userId);
    if (senderEmail) {
      await dispatchIdempotentNotification({
        adminClient,
        letterId: letter.id,
        deliveryCycle: letter.deliveryCycle,
        eventType: "sender_delivered",
        toEmail: senderEmail,
        shareToken: letter.shareToken,
        senderDisplayName: senderLabel,
        occasion: letter.occasion,
        timestampIso: letter.deliveredAt,
        timeZone: letter.senderTimezone,
      });
    }
  }
}

export async function recordFirstOpenAndNotifySender(
  adminClient: SupabaseClient,
  letter: {
    id: string;
    user_id: string;
    share_token: string;
    delivery_status?: string | null;
    scheduled_at?: string | null;
    delivery_cycle?: number | null;
    sender_display_name?: string | null;
    is_anonymous?: boolean;
    occasion?: string | null;
    sender_timezone?: string | null;
    notify_on_open?: boolean;
    opened_at?: string | null;
  }
): Promise<void> {
  if (!letter.notify_on_open) return;
  if (letter.delivery_status && letter.delivery_status !== "delivered") return;
  if (
    typeof letter.scheduled_at === "string" &&
    Date.parse(letter.scheduled_at) > Date.now()
  ) {
    return;
  }

  const nowIso = new Date().toISOString();
  if (!letter.opened_at) {
    await adminClient
      .from("letters")
      .update({ opened_at: nowIso })
      .eq("id", letter.id)
      .is("opened_at", null);
  }

  const senderEmail = await resolveSenderAccountEmail(adminClient, letter.user_id);
  if (!senderEmail) return;

  await dispatchIdempotentNotification({
    adminClient,
    letterId: letter.id,
    deliveryCycle: Number(letter.delivery_cycle) || 1,
    eventType: "sender_opened",
    toEmail: senderEmail,
    shareToken: letter.share_token,
    senderDisplayName: letter.is_anonymous
      ? "Someone who cares"
      : letter.sender_display_name || "Someone who cares",
    occasion: letter.occasion || "Private Letter",
    timestampIso: letter.opened_at || nowIso,
    timeZone: letter.sender_timezone,
  });
}
