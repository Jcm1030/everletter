import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  mapPublicAppreciationRow,
  normalizeAvatarPreset,
  normalizeAvatarSymbol,
  normalizeAvatarType,
  normalizeFrameStyle,
  normalizePublicationStatus,
  type AppreciationPublicPortrait,
  type SupporterOwnProfile,
} from "@/lib/support/appreciation-types";
import { normalizeSupportStatus, type SupportSubmissionStatus } from "@/lib/support/validation";

export const SUPPORTER_MANAGE_COOKIE = "everletter_supporter_token";
export const SUPPORTER_AVATAR_BUCKET = "supporter-avatars";
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

export type AllowedAvatarMime = "image/jpeg" | "image/png" | "image/webp";

const OWN_PROFILE_COLUMNS =
  "id, submission_id, user_id, manage_token_hash, display_username, participate_anonymously, is_public, consent_granted, publication_status, avatar_type, avatar_preset, avatar_symbol, monogram_text, avatar_image_path, frame_style, updated_at";

const PUBLIC_GARDEN_COLUMNS =
  "id, display_name, is_anonymous, avatar_type, avatar_preset, avatar_symbol, monogram_text, has_uploaded_avatar, frame_style, verified_at";

export function generateManageToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashManageToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken.trim()).digest("hex");
}

export function constantTimeHashMatches(
  rawToken: string,
  expectedHash: string | null | undefined
): boolean {
  if (!rawToken || !expectedHash) return false;
  const computed = hashManageToken(rawToken);
  const a = Buffer.from(computed, "utf8");
  const b = Buffer.from(expectedHash, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function isValidTokenFormat(token: string | null | undefined): token is string {
  if (typeof token !== "string") return false;
  const trimmed = token.trim();
  return trimmed.length >= 24 && trimmed.length <= 128 && /^[A-Za-z0-9_-]+$/.test(trimmed);
}

export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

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

export async function extractManageToken(
  request: Request,
  explicitToken?: unknown
): Promise<string | null> {
  if (typeof explicitToken === "string" && isValidTokenFormat(explicitToken)) {
    return explicitToken.trim();
  }

  const headerToken = request.headers.get("x-supporter-token");
  if (isValidTokenFormat(headerToken)) {
    return headerToken.trim();
  }

  try {
    const url = new URL(request.url);
    const queryToken =
      url.searchParams.get("invite") ?? url.searchParams.get("token");
    if (isValidTokenFormat(queryToken)) {
      return queryToken.trim();
    }
  } catch {
    // ignore malformed URL
  }

  try {
    const cookieStore = await cookies();
    const cookieToken = cookieStore.get(SUPPORTER_MANAGE_COOKIE)?.value;
    if (isValidTokenFormat(cookieToken)) {
      return cookieToken.trim();
    }
  } catch {
    // ignore outside request cookie context
  }

  return null;
}

export function detectImageMimeFromMagicBytes(
  bytes: Uint8Array
): AllowedAvatarMime | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function validateSupporterAvatarUpload(params: {
  bytes: Uint8Array;
  declaredMime?: string | null;
}):
  | { valid: true; mime: AllowedAvatarMime; extension: "jpg" | "png" | "webp" }
  | { valid: false; error: string } {
  const { bytes, declaredMime } = params;

  if (bytes.byteLength === 0) {
    return { valid: false, error: "Selected image file is empty." };
  }

  if (bytes.byteLength > MAX_AVATAR_BYTES) {
    return {
      valid: false,
      error: "Portrait photo must be 2 MB or smaller.",
    };
  }

  const sniffedMime = detectImageMimeFromMagicBytes(bytes);
  if (!sniffedMime) {
    return {
      valid: false,
      error: "Unsupported image format. Please upload a PNG, JPEG, or WebP photo.",
    };
  }

  if (
    declaredMime &&
    declaredMime !== "application/octet-stream" &&
    declaredMime.toLowerCase() !== sniffedMime
  ) {
    return {
      valid: false,
      error: "Uploaded file contents do not match the declared image type.",
    };
  }

  const extension =
    sniffedMime === "image/png"
      ? "png"
      : sniffedMime === "image/webp"
      ? "webp"
      : "jpg";

  return {
    valid: true,
    mime: sniffedMime,
    extension,
  };
}

export async function getPublicAppreciationPortraits(): Promise<
  AppreciationPublicPortrait[]
> {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return [];
  }

  try {
    const { data, error } = await supabase
      .from("appreciation_garden_public")
      .select(PUBLIC_GARDEN_COLUMNS)
      .order("verified_at", { ascending: false })
      .limit(80);

    if (!error && Array.isArray(data)) {
      return data
        .map((row) =>
          mapPublicAppreciationRow(row as Record<string, unknown>)
        )
        .filter(
          (entry): entry is AppreciationPublicPortrait => entry !== null
        );
    }

    // Fallback to legacy public garden_entries if the newest migration is not applied yet
    const legacy = await supabase
      .from("garden_entries")
      .select("id, display_name, verified_at")
      .order("verified_at", { ascending: false })
      .limit(60);

    if (!legacy.error && Array.isArray(legacy.data)) {
      return legacy.data
        .filter(
          (
            row
          ): row is { id: string; display_name: string; verified_at: string } =>
            typeof row?.id === "string" &&
            typeof row?.display_name === "string" &&
            row.display_name.trim().length >= 2
        )
        .map((row) => ({
          id: row.id,
          displayName: row.display_name.trim(),
          isAnonymous: false,
          avatarType: "symbolic",
          avatarPreset: null,
          avatarSymbol: "flower",
          monogramText: null,
          avatarImageUrl: null,
          frameStyle: "champagne-gold",
          verifiedAt:
            typeof row.verified_at === "string"
              ? row.verified_at
              : new Date().toISOString(),
        }));
    }

    return [];
  } catch {
    return [];
  }
}

export interface ResolvedSupporterAccess {
  profile: SupporterOwnProfile;
  avatarImagePath: string | null;
  userId: string | null;
  via: "session" | "token";
}

export function mapSupporterProfileRow(
  row: Record<string, unknown>,
  verificationStatus: SupportSubmissionStatus,
  viaToken?: string | null
): SupporterOwnProfile {
  const id = String(row.id);
  const avatarImagePath =
    typeof row.avatar_image_path === "string" && row.avatar_image_path.trim()
      ? row.avatar_image_path.trim()
      : null;

  const ownerImageUrl = avatarImagePath
    ? viaToken
      ? `/api/appreciation/avatar/${encodeURIComponent(id)}?token=${encodeURIComponent(viaToken)}`
      : `/api/appreciation/avatar/${encodeURIComponent(id)}`
    : null;

  return {
    id,
    submissionId: String(row.submission_id),
    verificationStatus,
    displayUsername:
      typeof row.display_username === "string" ? row.display_username : null,
    participateAnonymously: row.participate_anonymously === true,
    isPublic: row.is_public === true,
    consentGranted: row.consent_granted === true,
    publicationStatus: normalizePublicationStatus(row.publication_status),
    avatarType: normalizeAvatarType(row.avatar_type),
    avatarPreset: normalizeAvatarPreset(row.avatar_preset),
    avatarSymbol: normalizeAvatarSymbol(row.avatar_symbol),
    monogramText:
      typeof row.monogram_text === "string" ? row.monogram_text : null,
    hasUploadedAvatar: Boolean(avatarImagePath),
    avatarImageUrl: ownerImageUrl,
    frameStyle: normalizeFrameStyle(row.frame_style),
    updatedAt:
      typeof row.updated_at === "string"
        ? row.updated_at
        : new Date().toISOString(),
  };
}

export async function resolveSupporterProfileAccess(options: {
  request: Request;
  explicitToken?: unknown;
}): Promise<ResolvedSupporterAccess | null> {
  const token = await extractManageToken(options.request, options.explicitToken);

  if (token) {
    const admin = getSupabaseAdminClient();
    if (admin) {
      const tokenHash = hashManageToken(token);
      const { data: row } = await admin
        .from("supporter_profiles")
        .select(OWN_PROFILE_COLUMNS)
        .eq("manage_token_hash", tokenHash)
        .maybeSingle();

      if (
        row &&
        constantTimeHashMatches(
          token,
          typeof row.manage_token_hash === "string"
            ? row.manage_token_hash
            : null
        )
      ) {
        const { data: submission } = await admin
          .from("support_submissions")
          .select("status")
          .eq("id", row.submission_id)
          .maybeSingle();

        const verificationStatus = normalizeSupportStatus(submission?.status);
        return {
          profile: mapSupporterProfileRow(
            row as Record<string, unknown>,
            verificationStatus,
            token
          ),
          avatarImagePath:
            typeof row.avatar_image_path === "string"
              ? row.avatar_image_path
              : null,
          userId: typeof row.user_id === "string" ? row.user_id : null,
          via: "token",
        };
      }
    }
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  // Prefer reading via admin when available to read submission status consistently,
  // while strictly constraining query by user.id === auth.uid().
  const admin = getSupabaseAdminClient();
  const reader = admin ?? supabase;

  const { data: rows } = await reader
    .from("supporter_profiles")
    .select(OWN_PROFILE_COLUMNS)
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(1);

  const profileRow = Array.isArray(rows) ? rows[0] : null;
  if (!profileRow) {
    return null;
  }

  let verificationStatus: SupportSubmissionStatus = "PENDING";
  if (admin) {
    const { data: sub } = await admin
      .from("support_submissions")
      .select("status")
      .eq("id", profileRow.submission_id)
      .maybeSingle();
    verificationStatus = normalizeSupportStatus(sub?.status);
  } else {
    // Check if present in public appreciation wall as fallback signal when admin client absent
    const { data: pub } = await supabase
      .from("appreciation_garden_public")
      .select("id")
      .eq("id", profileRow.id)
      .maybeSingle();
    if (pub?.id) {
      verificationStatus = "CONFIRMED";
    }
  }

  return {
    profile: mapSupporterProfileRow(
      profileRow as Record<string, unknown>,
      verificationStatus
    ),
    avatarImagePath:
      typeof profileRow.avatar_image_path === "string"
        ? profileRow.avatar_image_path
        : null,
    userId: user.id,
    via: "session",
  };
}
