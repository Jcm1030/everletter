import type {
  CreationMode,
  ExperienceMediaItem,
  ExperienceTheme,
  InteractiveElement,
} from "@/lib/experiences/types";
import type { MusicProvider, ValidatedMusicLink } from "@/lib/music/links";

export type LetterPaperTone =
  | "ivory"
  | "blush"
  | "parchment"
  | "sage"
  | "midnight";

export interface LetterPhoto {
  id: string;
  url: string;
  caption?: string;
}

export type LetterMusic = ValidatedMusicLink;

export type LetterRecordStatus = "draft" | "sent";

export type LetterDeliveryStatus =
  | "draft"
  | "scheduled"
  | "processing"
  | "delivered"
  | "failed"
  | "cancelled";

export interface LetterDraftPayload {
  id?: string;
  clientDraftKey?: string;
  wizardStep?: number;
  maxCompletedStep?: number;
  status?: LetterRecordStatus;
  deliveryStatus?: LetterDeliveryStatus;
  shareToken?: string | null;
  occasionSlug: string;
  paperTone: LetterPaperTone;
  recipientName?: string;
  recipientEmail?: string | null;
  recipient: string;
  body: string;
  closing: string;
  sender: string;
  isAnonymous?: boolean;
  musicProvider: MusicProvider | null;
  musicUrl: string | null;
  creationMode?: CreationMode;
  presetSlug?: string | null;
  theme?: ExperienceTheme;
  interactiveElements?: InteractiveElement[];
  mediaItems?: ExperienceMediaItem[];
  allowMediaDownloads?: boolean;
  trackInteractions?: boolean;
  notifyOnOpen?: boolean;
  notifyRecipientOnDelivery?: boolean;
  notifySenderOnDelivery?: boolean;
  notifyOnDeliveryFailure?: boolean;
  senderTimezone?: string;
  scheduledAt?: string | null;
  expiresAt?: string | null;
  deliveredAt?: string | null;
  failedAt?: string | null;
  cancelledAt?: string | null;
  openedAt?: string | null;
  lastDeliveryError?: string | null;
  hasPassword?: boolean;
}

export interface LetterSummaryRecord {
  id: string;
  clientDraftKey: string | null;
  shareToken: string;
  status: LetterRecordStatus;
  deliveryStatus?: LetterDeliveryStatus;
  wizardStep: number;
  occasionSlug: string;
  occasion: string;
  recipientName: string;
  recipientEmail?: string | null;
  recipient: string;
  sender: string;
  isAnonymous: boolean;
  hasPassword: boolean;
  senderTimezone?: string | null;
  scheduledAt: string | null;
  expiresAt: string | null;
  sentAt: string | null;
  deliveredAt?: string | null;
  failedAt?: string | null;
  cancelledAt?: string | null;
  openedAt?: string | null;
  lastDeliveryError?: string | null;
  updatedAt: string;
}

export interface LetterPresentation {
  id: string;
  occasionName: string;
  sender: string;
  recipient: string;
  closing: string;
  sentAtLabel: string;
  paperTone: LetterPaperTone;
  body: string;
  photos?: LetterPhoto[];
  mediaItems?: ExperienceMediaItem[];
  allowMediaDownloads?: boolean;
  music?: LetterMusic | null;
  theme?: ExperienceTheme;
  interactiveElements?: InteractiveElement[];
  trackInteractions?: boolean;
  notifyOnOpen?: boolean;
  shareToken?: string;
}

export type LetterAccessResult =
  | {
      status: "granted";
      letter: LetterPresentation;
      isPreviewShowcase: boolean;
    }
  | {
      status: "unavailable";
      reason: "not_found" | "scheduled" | "expired" | "access_denied";
      message: string;
      requiresPasscode?: boolean;
    };

// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;

export function sanitizeLetterReturnPath(
  rawFrom: string | null | undefined,
  fallback = "/templates"
): string {
  if (!rawFrom || typeof rawFrom !== "string") {
    return fallback;
  }

  const candidate = rawFrom.trim();
  if (
    !candidate ||
    CONTROL_CHAR_REGEX.test(candidate) ||
    candidate.includes("\\") ||
    !candidate.startsWith("/") ||
    candidate.startsWith("//")
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(candidate, "https://everletter.invalid");
    if (
      parsed.origin !== "https://everletter.invalid" ||
      parsed.username ||
      parsed.password ||
      parsed.pathname.startsWith("//")
    ) {
      return fallback;
    }

    const allowedPrefixes = ["/", "/templates", "/create", "/dashboard"];
    const isAllowed = allowedPrefixes.some(
      (prefix) =>
        parsed.pathname === prefix ||
        (prefix !== "/" && parsed.pathname.startsWith(`${prefix}/`))
    );

    if (!isAllowed) {
      return fallback;
    }

    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return fallback;
  }
}

export function isSafeMediaUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== "string") {
    return false;
  }

  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}
