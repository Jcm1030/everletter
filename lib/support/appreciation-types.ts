import type { SupportSubmissionStatus } from "@/lib/support/validation";

export const APPRECIATION_AVATAR_TYPES = [
  "uploaded",
  "illustrated",
  "symbolic",
  "anonymous",
] as const;

export type AppreciationAvatarType = (typeof APPRECIATION_AVATAR_TYPES)[number];

export const ILLUSTRATED_AVATAR_PRESET_IDS = [
  "rose-botanist",
  "ivory-poet",
  "sage-dreamer",
  "golden-herald",
  "starlight-muse",
  "tea-garden",
] as const;

export type IllustratedAvatarPresetId =
  (typeof ILLUSTRATED_AVATAR_PRESET_IDS)[number];

export const SYMBOLIC_AVATAR_IDS = [
  "flower",
  "heart",
  "star",
  "monogram",
] as const;

export type SymbolicAvatarId = (typeof SYMBOLIC_AVATAR_IDS)[number];

export const PORTRAIT_FRAME_STYLE_IDS = [
  "champagne-gold",
  "blush-rose",
  "sage-botanical",
  "ivory-oval",
] as const;

export type PortraitFrameStyleId = (typeof PORTRAIT_FRAME_STYLE_IDS)[number];

export const PUBLICATION_STATUSES = [
  "PRIVATE",
  "PENDING_REVIEW",
  "APPROVED",
  "WITHDRAWN",
] as const;

export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

export interface IllustratedAvatarPresetMeta {
  id: IllustratedAvatarPresetId;
  label: string;
  subtitle: string;
  bgHex: string;
  accentHex: string;
  petalHex: string;
}

export const ILLUSTRATED_AVATAR_PRESETS: IllustratedAvatarPresetMeta[] = [
  {
    id: "rose-botanist",
    label: "Rose Botanist",
    subtitle: "Blush petals & ivory silhouette",
    bgHex: "#fdf3f4",
    accentHex: "#9b3b54",
    petalHex: "#efc8cf",
  },
  {
    id: "ivory-poet",
    label: "Ivory Poet",
    subtitle: "Warm parchment & quill motif",
    bgHex: "#fcf8f3",
    accentHex: "#8c6538",
    petalHex: "#dec49a",
  },
  {
    id: "sage-dreamer",
    label: "Sage Dreamer",
    subtitle: "Garden leaves & morning dew",
    bgHex: "#eef3ec",
    accentHex: "#4d6449",
    petalHex: "#8fa189",
  },
  {
    id: "golden-herald",
    label: "Golden Herald",
    subtitle: "Champagne halo & wax crest",
    bgHex: "#f9f1e4",
    accentHex: "#9f7840",
    petalHex: "#dec49a",
  },
  {
    id: "starlight-muse",
    label: "Starlight Muse",
    subtitle: "Dusk rose & twilight glimmer",
    bgHex: "#f6ebef",
    accentHex: "#7c2b41",
    petalHex: "#cf7286",
  },
  {
    id: "tea-garden",
    label: "Tea Garden",
    subtitle: "Porcelain blossom & soft moss",
    bgHex: "#f4f5ee",
    accentHex: "#5d7258",
    petalHex: "#f0c8d0",
  },
];

export interface SymbolicAvatarOptionMeta {
  id: SymbolicAvatarId;
  label: string;
  description: string;
}

export const SYMBOLIC_AVATAR_OPTIONS: SymbolicAvatarOptionMeta[] = [
  {
    id: "flower",
    label: "Garden Bloom",
    description: "Pressed rose medallion",
  },
  {
    id: "heart",
    label: "Wax Heart",
    description: "Warm burgundy seal emblem",
  },
  {
    id: "star",
    label: "Evening Star",
    description: "Champagne keepsake glint",
  },
  {
    id: "monogram",
    label: "Initials Monogram",
    description: "1–3 classic engraved letters",
  },
];

export interface PortraitFrameStyleMeta {
  id: PortraitFrameStyleId;
  label: string;
  frameHex: string;
  innerTrimHex: string;
  backdropHex: string;
  shape: "arch" | "oval" | "rectangle";
}

export const PORTRAIT_FRAME_STYLES: PortraitFrameStyleMeta[] = [
  {
    id: "champagne-gold",
    label: "Champagne Gold",
    frameHex: "#c8a26b",
    innerTrimHex: "#f4e7cf",
    backdropHex: "#fcf8f3",
    shape: "rectangle",
  },
  {
    id: "blush-rose",
    label: "Blush Rose Arch",
    frameHex: "#b8536b",
    innerTrimHex: "#f7dfe3",
    backdropHex: "#fdf3f4",
    shape: "arch",
  },
  {
    id: "sage-botanical",
    label: "Sage Botanical",
    frameHex: "#6f836a",
    innerTrimHex: "#eef3ec",
    backdropHex: "#f7faf5",
    shape: "rectangle",
  },
  {
    id: "ivory-oval",
    label: "Ivory Cameo",
    frameHex: "#b69567",
    innerTrimHex: "#ede1d2",
    backdropHex: "#fbf6ef",
    shape: "oval",
  },
];

export interface AppreciationPublicPortrait {
  id: string;
  displayName: string;
  isAnonymous: boolean;
  avatarType: AppreciationAvatarType;
  avatarPreset: IllustratedAvatarPresetId | null;
  avatarSymbol: SymbolicAvatarId;
  monogramText: string | null;
  avatarImageUrl: string | null;
  frameStyle: PortraitFrameStyleId;
  verifiedAt: string;
}

export interface SupporterOwnProfile {
  id: string;
  submissionId: string;
  verificationStatus: SupportSubmissionStatus;
  displayUsername: string | null;
  participateAnonymously: boolean;
  isPublic: boolean;
  consentGranted: boolean;
  publicationStatus: PublicationStatus;
  avatarType: AppreciationAvatarType;
  avatarPreset: IllustratedAvatarPresetId | null;
  avatarSymbol: SymbolicAvatarId;
  monogramText: string | null;
  hasUploadedAvatar: boolean;
  avatarImageUrl: string | null;
  frameStyle: PortraitFrameStyleId;
  updatedAt: string;
}

export interface SanitizedProfilePatch {
  displayUsername: string | null;
  participateAnonymously: boolean;
  isPublic: boolean;
  consentGranted: boolean;
  avatarType: AppreciationAvatarType;
  avatarPreset: IllustratedAvatarPresetId | null;
  avatarSymbol: SymbolicAvatarId;
  monogramText: string | null;
  frameStyle: PortraitFrameStyleId;
}

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/g;
const UNSAFE_TEXT = /[<>@]|https?:\/\//i;
const MONOGRAM_ALLOWED = /^[A-Za-z0-9]{1,3}$/;

export function getFrameStyleMeta(id: string | null | undefined): PortraitFrameStyleMeta {
  return (
    PORTRAIT_FRAME_STYLES.find((f) => f.id === id) ?? PORTRAIT_FRAME_STYLES[0]
  );
}

export function getIllustratedPresetMeta(
  id: string | null | undefined
): IllustratedAvatarPresetMeta {
  return (
    ILLUSTRATED_AVATAR_PRESETS.find((p) => p.id === id) ??
    ILLUSTRATED_AVATAR_PRESETS[0]
  );
}

export function normalizeAvatarType(value: unknown): AppreciationAvatarType {
  if (
    value === "uploaded" ||
    value === "illustrated" ||
    value === "symbolic" ||
    value === "anonymous"
  ) {
    return value;
  }
  return "symbolic";
}

export function normalizeAvatarPreset(
  value: unknown
): IllustratedAvatarPresetId | null {
  if (
    typeof value === "string" &&
    (ILLUSTRATED_AVATAR_PRESET_IDS as readonly string[]).includes(value)
  ) {
    return value as IllustratedAvatarPresetId;
  }
  return null;
}

export function normalizeAvatarSymbol(value: unknown): SymbolicAvatarId {
  if (
    typeof value === "string" &&
    (SYMBOLIC_AVATAR_IDS as readonly string[]).includes(value)
  ) {
    return value as SymbolicAvatarId;
  }
  return "flower";
}

export function normalizeFrameStyle(value: unknown): PortraitFrameStyleId {
  if (
    typeof value === "string" &&
    (PORTRAIT_FRAME_STYLE_IDS as readonly string[]).includes(value)
  ) {
    return value as PortraitFrameStyleId;
  }
  return "champagne-gold";
}

export function normalizePublicationStatus(value: unknown): PublicationStatus {
  if (
    value === "PRIVATE" ||
    value === "PENDING_REVIEW" ||
    value === "APPROVED" ||
    value === "WITHDRAWN"
  ) {
    return value;
  }
  return "PRIVATE";
}

export function sanitizeDisplayUsername(raw: unknown):
  | { valid: true; value: string | null }
  | { valid: false; error: string } {
  if (raw === undefined || raw === null) {
    return { valid: true, value: null };
  }
  if (typeof raw !== "string") {
    return { valid: false, error: "Display username must be plain text." };
  }
  const cleaned = raw.replace(CONTROL_CHARS, "").replace(/\s+/g, " ").trim();
  if (!cleaned) {
    return { valid: true, value: null };
  }
  if (cleaned.length < 2 || cleaned.length > 40) {
    return {
      valid: false,
      error: "Display username must be between 2 and 40 characters.",
    };
  }
  if (UNSAFE_TEXT.test(cleaned)) {
    return {
      valid: false,
      error: "Display username cannot contain emails, links, or HTML characters.",
    };
  }
  return { valid: true, value: cleaned };
}

export function sanitizeMonogram(raw: unknown):
  | { valid: true; value: string | null }
  | { valid: false; error: string } {
  if (raw === undefined || raw === null) {
    return { valid: true, value: null };
  }
  if (typeof raw !== "string") {
    return { valid: false, error: "Monogram must be plain text." };
  }
  const cleaned = raw.replace(CONTROL_CHARS, "").trim().toUpperCase();
  if (!cleaned) {
    return { valid: true, value: null };
  }
  if (!MONOGRAM_ALLOWED.test(cleaned)) {
    return {
      valid: false,
      error: "Monogram may contain 1 to 3 letters or numbers only.",
    };
  }
  return { valid: true, value: cleaned };
}

export function sanitizeAppreciationProfilePatch(raw: unknown):
  | { valid: true; data: SanitizedProfilePatch }
  | { valid: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "Invalid supporter profile payload." };
  }
  const record = raw as Record<string, unknown>;

  const usernameCheck = sanitizeDisplayUsername(record.displayUsername);
  if (!usernameCheck.valid) {
    return usernameCheck;
  }

  const monogramCheck = sanitizeMonogram(record.monogramText);
  if (!monogramCheck.valid) {
    return monogramCheck;
  }

  const participateAnonymously = record.participateAnonymously === true;
  const isPublic = record.isPublic === true;
  const consentGranted = record.consentGranted === true;

  // Explicit publication consent is mandatory to appear publicly
  if (isPublic && !consentGranted) {
    return {
      valid: false,
      error:
        "Explicit publication consent is required before appearing in the public Garden of Appreciation.",
    };
  }

  let avatarType = normalizeAvatarType(record.avatarType);
  if (participateAnonymously) {
    avatarType = "anonymous";
  }

  const avatarPreset =
    avatarType === "illustrated"
      ? normalizeAvatarPreset(record.avatarPreset) ?? "rose-botanist"
      : null;

  const avatarSymbol = normalizeAvatarSymbol(record.avatarSymbol);
  const frameStyle = normalizeFrameStyle(record.frameStyle);

  // If not anonymous and public with a chosen username, validate it cleanly (username remains optional)
  return {
    valid: true,
    data: {
      displayUsername: participateAnonymously ? null : usernameCheck.value,
      participateAnonymously,
      isPublic,
      consentGranted,
      avatarType,
      avatarPreset,
      avatarSymbol,
      monogramText:
        avatarType === "symbolic" && avatarSymbol === "monogram"
          ? monogramCheck.value ?? "E"
          : null,
      frameStyle,
    },
  };
}

export function mapPublicAppreciationRow(
  row: Record<string, unknown>
): AppreciationPublicPortrait | null {
  if (typeof row.id !== "string" || typeof row.display_name !== "string") {
    return null;
  }
  const isAnonymous = row.is_anonymous === true;
  const rawType = normalizeAvatarType(row.avatar_type);
  const effectiveType: AppreciationAvatarType = isAnonymous
    ? "anonymous"
    : rawType;
  const hasUploadedAvatar =
    !isAnonymous &&
    effectiveType === "uploaded" &&
    row.has_uploaded_avatar === true;

  return {
    id: row.id,
    displayName: isAnonymous ? "Anonymous Bloom" : row.display_name.trim(),
    isAnonymous,
    avatarType: effectiveType,
    avatarPreset:
      effectiveType === "illustrated"
        ? normalizeAvatarPreset(row.avatar_preset) ?? "rose-botanist"
        : null,
    avatarSymbol: normalizeAvatarSymbol(row.avatar_symbol),
    monogramText:
      effectiveType === "symbolic" && typeof row.monogram_text === "string"
        ? row.monogram_text.trim().slice(0, 3)
        : null,
    avatarImageUrl: hasUploadedAvatar
      ? `/api/appreciation/avatar/${encodeURIComponent(row.id)}`
      : null,
    frameStyle: normalizeFrameStyle(row.frame_style),
    verifiedAt:
      typeof row.verified_at === "string"
        ? row.verified_at
        : new Date().toISOString(),
  };
}

/**
 * Pure domain filter ensuring private, unverified, non-consented, or withdrawn profiles
 * never leak into the public Garden of Appreciation.
 */
export interface FilterableProfileCandidate {
  id: string;
  submissionStatus: SupportSubmissionStatus;
  isPublic: boolean;
  consentGranted: boolean;
  publicationStatus: PublicationStatus;
  participateAnonymously: boolean;
  displayUsername: string | null;
  avatarType: AppreciationAvatarType;
  avatarPreset: IllustratedAvatarPresetId | null;
  avatarSymbol: SymbolicAvatarId;
  monogramText: string | null;
  hasUploadedAvatar: boolean;
  frameStyle: PortraitFrameStyleId;
  verifiedAt: string | null;
}

export function filterQualifiedPublicPortraits(
  candidates: FilterableProfileCandidate[]
): AppreciationPublicPortrait[] {
  return candidates
    .filter(
      (item) =>
        item.submissionStatus === "CONFIRMED" &&
        item.isPublic === true &&
        item.consentGranted === true &&
        item.publicationStatus === "APPROVED"
    )
    .map((item) => {
      const effectiveType: AppreciationAvatarType = item.participateAnonymously
        ? "anonymous"
        : item.avatarType;
      const hasUploaded =
        !item.participateAnonymously &&
        effectiveType === "uploaded" &&
        item.hasUploadedAvatar;

      return {
        id: item.id,
        displayName: item.participateAnonymously
          ? "Anonymous Bloom"
          : item.displayUsername?.trim() || "Kind Supporter",
        isAnonymous: item.participateAnonymously,
        avatarType: effectiveType,
        avatarPreset:
          effectiveType === "illustrated"
            ? item.avatarPreset ?? "rose-botanist"
            : null,
        avatarSymbol: item.avatarSymbol,
        monogramText:
          effectiveType === "symbolic" && item.avatarSymbol === "monogram"
            ? item.monogramText
            : null,
        avatarImageUrl: hasUploaded
          ? `/api/appreciation/avatar/${encodeURIComponent(item.id)}`
          : null,
        frameStyle: item.frameStyle,
        verifiedAt: item.verifiedAt ?? new Date().toISOString(),
      };
    });
}
