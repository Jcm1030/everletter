import {
  isStrictProductionSiteEnvironment,
  resolveTrustedSiteOrigin,
} from "@/lib/auth/redirects";
import { formatDateTimeWithTimezone } from "@/lib/letters/timezone";

export type NotificationEventType =
  | "recipient_delivery"
  | "sender_delivered"
  | "sender_opened"
  | "sender_failed";

export interface EmailSendResult {
  status: "sent" | "failed" | "skipped";
  provider: string | null;
  providerMessageId: string | null;
  retryable: boolean;
  errorMessage: string | null;
}

const EMAIL_PATTERN = /^[^\s@<>()[\],;:\\"]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export function isValidNotificationEmail(
  raw: string | null | undefined
): boolean {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  // eslint-disable-next-line no-control-regex
  if (/[\r\n\u0000-\u001F\u007F]/.test(trimmed)) return false;
  return EMAIL_PATTERN.test(trimmed);
}

export function sanitizeEmailError(raw: unknown): string {
  const message =
    raw instanceof Error
      ? raw.message
      : typeof raw === "string"
        ? raw
        : "Email delivery temporarily unavailable.";

  return message
    .replace(/re_[a-zA-Z0-9_]+/g, "[redacted]")
    .replace(/Bearer\s+[^\s]+/gi, "Bearer [redacted]")
    .replace(/[\r\n\t]+/g, " ")
    .trim()
    .slice(0, 240);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHeaderText(value: string, maxLength = 100): string {
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\r\n\u0000-\u001F\u007F]/g, " ").trim().slice(0, maxLength);
}

export function resolveNotificationSiteOrigin(): string | null {
  return resolveTrustedSiteOrigin();
}

export function isEmailProviderConfigured(): boolean {
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const fromAddress = process.env.EMAIL_FROM_ADDRESS?.trim() ?? "";
  return Boolean(apiKey && isValidNotificationEmail(fromAddress));
}

function buildSafeUrl(path: string): string {
  const siteOrigin = resolveNotificationSiteOrigin();
  if (!siteOrigin) return path;
  return `${siteOrigin}${path}`;
}

function renderEmailShell(params: {
  eyebrow: string;
  heading: string;
  bodyText: string;
  metaLine?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerText: string;
}): string {
  const ctaHtml =
    params.ctaLabel && params.ctaUrl && /^https?:\/\//i.test(params.ctaUrl)
      ? `<p style="margin:24px 0 0;"><a href="${escapeHtml(
          params.ctaUrl
        )}" style="display:inline-block;background:#9b3b54;color:#fcf8f3;text-decoration:none;padding:12px 24px;border-radius:9999px;font-weight:600;font-size:14px;">${escapeHtml(
          params.ctaLabel
        )}</a></p>`
      : "";

  const metaHtml = params.metaLine
    ? `<p style="margin:14px 0 0;font-size:12px;color:#856f76;">${escapeHtml(
        params.metaLine
      )}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;background:#f6efe6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2d1f24;">
  <div style="max-width:540px;margin:0 auto;background:#fcf8f3;border:1px solid #dcc4a3;border-radius:20px;padding:32px;">
    <p style="margin:0;font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:#9b3b54;font-weight:700;">${escapeHtml(
      params.eyebrow
    )}</p>
    <h1 style="margin:10px 0 0;font-size:24px;line-height:1.3;color:#2d1f24;">${escapeHtml(
      params.heading
    )}</h1>
    <p style="margin:16px 0 0;font-size:15px;line-height:1.6;color:#5e4b51;">${escapeHtml(
      params.bodyText
    )}</p>
    ${metaHtml}
    ${ctaHtml}
    <hr style="border:none;border-top:1px solid #eadbce;margin:28px 0 16px;" />
    <p style="margin:0;font-size:12px;line-height:1.5;color:#856f76;">${escapeHtml(
      params.footerText
    )}</p>
  </div>
</body>
</html>`;
}

export function buildNotificationEmailContent(params: {
  eventType: NotificationEventType;
  shareToken: string;
  senderDisplayName?: string;
  occasion?: string;
  timestampIso: string;
  timeZone?: string | null;
  safeFailureReason?: string | null;
}): { subject: string; html: string; text: string } {
  const safeSender = sanitizeHeaderText(
    params.senderDisplayName || "Someone who cares",
    80
  );
  const formattedTime =
    formatDateTimeWithTimezone(params.timestampIso, params.timeZone, "en") ||
    params.timestampIso;
  const letterUrl = buildSafeUrl(
    `/letter/${encodeURIComponent(params.shareToken)}`
  );
  const dashboardUrl = buildSafeUrl("/dashboard");

  // Strictly omit private letter body, salutation, closing, media URLs, passcodes, and recipient PII
  if (params.eventType === "recipient_delivery") {
    const subject = "A private EVERLETTER is ready for you";
    const bodyText = `${safeSender} sealed a private digital letter for you on EVERLETTER. Open your keepsake link when you are ready to break the wax seal.`;
    const metaLine = `Delivered on ${formattedTime}`;
    const footerText =
      "For your privacy, letter contents are never sent inside email notifications.";

    return {
      subject,
      html: renderEmailShell({
        eyebrow: "EVERLETTER",
        heading: "A private letter is waiting for you",
        bodyText,
        metaLine,
        ctaLabel: /^https?:\/\//i.test(letterUrl) ? "Open Private Letter" : undefined,
        ctaUrl: /^https?:\/\//i.test(letterUrl) ? letterUrl : undefined,
        footerText,
      }),
      text: `${subject}\n\n${bodyText}\n${metaLine}\n${letterUrl}\n\n${footerText}`,
    };
  }

  if (params.eventType === "sender_delivered") {
    const subject = "Your scheduled EVERLETTER has been delivered";
    const bodyText =
      "Your scheduled private letter has passed its delivery time and is now ready to be opened.";
    const metaLine = `Delivered on ${formattedTime}`;
    const footerText =
      "Manage your letters and delivery settings anytime in My Memories.";

    return {
      subject,
      html: renderEmailShell({
        eyebrow: "Scheduled Delivery Confirmed",
        heading: "Your scheduled letter was delivered",
        bodyText,
        metaLine,
        ctaLabel: /^https?:\/\//i.test(dashboardUrl) ? "Open My Memories" : undefined,
        ctaUrl: /^https?:\/\//i.test(dashboardUrl) ? dashboardUrl : undefined,
        footerText,
      }),
      text: `${subject}\n\n${bodyText}\n${metaLine}\n${dashboardUrl}\n\n${footerText}`,
    };
  }

  if (params.eventType === "sender_opened") {
    const subject = "Your EVERLETTER was just opened";
    const bodyText =
      "Your recipient opened the private letter you sent. No private message contents are included in this notice.";
    const metaLine = `Opened on ${formattedTime}`;
    const footerText =
      "You received this notice because read notifications were enabled for this letter.";

    return {
      subject,
      html: renderEmailShell({
        eyebrow: "Read Notification",
        heading: "Your letter was opened",
        bodyText,
        metaLine,
        ctaLabel: /^https?:\/\//i.test(dashboardUrl) ? "View in My Memories" : undefined,
        ctaUrl: /^https?:\/\//i.test(dashboardUrl) ? dashboardUrl : undefined,
        footerText,
      }),
      text: `${subject}\n\n${bodyText}\n${metaLine}\n${dashboardUrl}\n\n${footerText}`,
    };
  }

  // sender_failed
  const safeReason = sanitizeHeaderText(
    params.safeFailureReason || "Temporary delivery provider error.",
    200
  );
  const subject = "Action needed: Scheduled EVERLETTER delivery failed";
  const bodyText =
    "We could not complete your scheduled letter delivery after automatic retries. Your letter remains safe and private—you can review or reschedule it from My Memories.";
  const metaLine = `Status note: ${safeReason} (${formattedTime})`;
  const footerText =
    "Unopened scheduled letters stay sealed until delivery succeeds.";

  return {
    subject,
    html: renderEmailShell({
      eyebrow: "Scheduled Delivery Issue",
      heading: "Scheduled delivery could not be completed",
      bodyText,
      metaLine,
      ctaLabel: /^https?:\/\//i.test(dashboardUrl)
        ? "Reschedule in My Memories"
        : undefined,
      ctaUrl: /^https?:\/\//i.test(dashboardUrl) ? dashboardUrl : undefined,
      footerText,
    }),
    text: `${subject}\n\n${bodyText}\n${metaLine}\n${dashboardUrl}\n\n${footerText}`,
  };
}

export async function sendEverletterNotificationEmail(params: {
  eventType: NotificationEventType;
  toEmail: string | null | undefined;
  shareToken: string;
  senderDisplayName?: string;
  occasion?: string;
  timestampIso: string;
  timeZone?: string | null;
  safeFailureReason?: string | null;
  idempotencyKey: string;
}): Promise<EmailSendResult> {
  if (!isValidNotificationEmail(params.toEmail)) {
    return {
      status: "skipped",
      provider: null,
      providerMessageId: null,
      retryable: false,
      errorMessage: "No valid recipient email address provided.",
    };
  }

  if (!isEmailProviderConfigured()) {
    return {
      status: "skipped",
      provider: null,
      providerMessageId: null,
      retryable: false,
      errorMessage: "Email notifications are not configured on this server.",
    };
  }

  if (isStrictProductionSiteEnvironment() && !resolveNotificationSiteOrigin()) {
    return {
      status: "failed",
      provider: "resend",
      providerMessageId: null,
      retryable: false,
      errorMessage:
        "Canonical HTTPS site origin is required before sending production notification links.",
    };
  }

  const apiKey = process.env.RESEND_API_KEY!.trim();
  const fromAddress = process.env.EMAIL_FROM_ADDRESS!.trim();
  const fromName = sanitizeHeaderText(
    process.env.EMAIL_FROM_NAME?.trim() || "EVERLETTER",
    60
  );
  const fromHeader = fromName ? `${fromName} <${fromAddress}>` : fromAddress;
  const content = buildNotificationEmailContent({
    eventType: params.eventType,
    shareToken: params.shareToken,
    senderDisplayName: params.senderDisplayName,
    occasion: params.occasion,
    timestampIso: params.timestampIso,
    timeZone: params.timeZone,
    safeFailureReason: params.safeFailureReason,
  });

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": params.idempotencyKey.slice(0, 128),
      },
      body: JSON.stringify({
        from: fromHeader,
        to: [params.toEmail!.trim()],
        subject: content.subject,
        html: content.html,
        text: content.text,
      }),
    });

    if (response.ok) {
      let messageId: string | null = null;
      try {
        const json = (await response.json()) as { id?: unknown };
        if (typeof json.id === "string") {
          messageId = json.id.slice(0, 160);
        }
      } catch {
        messageId = null;
      }

      return {
        status: "sent",
        provider: "resend",
        providerMessageId: messageId,
        retryable: false,
        errorMessage: null,
      };
    }

    let errorText = `Email provider returned HTTP ${response.status}.`;
    try {
      const errBody = (await response.json()) as { message?: unknown };
      if (typeof errBody.message === "string" && errBody.message.trim()) {
        errorText = sanitizeEmailError(errBody.message);
      }
    } catch {
      // Keep generic HTTP error text
    }

    const retryable = response.status === 429 || response.status >= 500;
    return {
      status: "failed",
      provider: "resend",
      providerMessageId: null,
      retryable,
      errorMessage: errorText,
    };
  } catch (err) {
    return {
      status: "failed",
      provider: "resend",
      providerMessageId: null,
      retryable: true,
      errorMessage: sanitizeEmailError(err),
    };
  }
}
