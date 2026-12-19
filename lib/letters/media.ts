import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ExperienceMediaItem, MediaAttachmentKind } from "@/lib/experiences/types";
import { sanitizePlainText } from "@/lib/experiences/validation";
import {
  DEFAULT_LETTER_MEDIA_BUCKET,
  DEFAULT_MAX_AUDIO_MB,
  DEFAULT_MAX_MEDIA_COUNT,
  DEFAULT_MAX_PHOTO_MB,
  DEFAULT_MAX_VIDEO_MB,
  extractManagedMediaIdFromUrl,
} from "@/lib/letters/media-config";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const DEFAULT_SIGNED_URL_TTL_SECONDS = 60;
export const MIN_SIGNED_URL_TTL_SECONDS = 15;
export const MAX_SIGNED_URL_TTL_SECONDS = 300;

export interface LetterMediaLimits {
  bucketName: string;
  maxPhotoBytes: number;
  maxAudioBytes: number;
  maxVideoBytes: number;
  maxAttachmentsPerLetter: number;
  signedUrlTtlSeconds: number;
}

function parsePositiveEnvNumber(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number
): number {
  if (!raw) return fallback;
  const parsed = Number(raw.trim());
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

export function getLetterMediaLimits(): LetterMediaLimits {
  const bucketName =
    process.env.LETTER_MEDIA_STORAGE_BUCKET?.trim() ||
    DEFAULT_LETTER_MEDIA_BUCKET;

  const photoMb = parsePositiveEnvNumber(
    process.env.LETTER_MEDIA_MAX_PHOTO_MB,
    DEFAULT_MAX_PHOTO_MB,
    1,
    50
  );
  const audioMb = parsePositiveEnvNumber(
    process.env.LETTER_MEDIA_MAX_AUDIO_MB,
    DEFAULT_MAX_AUDIO_MB,
    1,
    50
  );
  const videoMb = parsePositiveEnvNumber(
    process.env.LETTER_MEDIA_MAX_VIDEO_MB,
    DEFAULT_MAX_VIDEO_MB,
    1,
    50
  );
  const maxAttachmentsPerLetter = parsePositiveEnvNumber(
    process.env.LETTER_MEDIA_MAX_COUNT,
    DEFAULT_MAX_MEDIA_COUNT,
    1,
    50
  );
  const signedUrlTtlSeconds = parsePositiveEnvNumber(
    process.env.LETTER_MEDIA_SIGNED_URL_TTL_SECONDS,
    DEFAULT_SIGNED_URL_TTL_SECONDS,
    MIN_SIGNED_URL_TTL_SECONDS,
    MAX_SIGNED_URL_TTL_SECONDS
  );

  return {
    bucketName,
    maxPhotoBytes: photoMb * 1024 * 1024,
    maxAudioBytes: audioMb * 1024 * 1024,
    maxVideoBytes: videoMb * 1024 * 1024,
    maxAttachmentsPerLetter,
    signedUrlTtlSeconds,
  };
}

const OWNED_STORAGE_FOLDER_PATTERN = /^[a-z0-9_-]{1,80}$/i;
const OWNED_STORAGE_EXT_PATTERN = /^(jpg|png|webp|mp4|webm|ogg|m4a|mp3|wav)$/;

export function isOwnedLetterMediaStoragePath(params: {
  storagePath: string | null | undefined;
  userId?: string | null;
  mediaId: string;
}): boolean {
  const { storagePath, userId, mediaId } = params;
  if (!storagePath || typeof storagePath !== "string") {
    return false;
  }

  const trimmed = storagePath.trim();
  if (
    !trimmed ||
    trimmed.startsWith("/") ||
    trimmed.includes("..") ||
    trimmed.includes("\\") ||
    trimmed.includes("?") ||
    trimmed.includes("#")
  ) {
    return false;
  }

  const segments = trimmed.split("/");
  if (segments.length !== 3) {
    return false;
  }

  const [ownerSegment, folderSegment, filenameSegment] = segments;
  if (!UUID_PATTERN.test(ownerSegment)) {
    return false;
  }
  if (userId && ownerSegment.toLowerCase() !== userId.trim().toLowerCase()) {
    return false;
  }
  if (!OWNED_STORAGE_FOLDER_PATTERN.test(folderSegment)) {
    return false;
  }

  const dotIndex = filenameSegment.lastIndexOf(".");
  if (dotIndex <= 0) {
    return false;
  }
  const fileMediaId = filenameSegment.slice(0, dotIndex).toLowerCase();
  const ext = filenameSegment.slice(dotIndex + 1).toLowerCase();
  if (
    fileMediaId !== mediaId.trim().toLowerCase() ||
    !OWNED_STORAGE_EXT_PATTERN.test(ext)
  ) {
    return false;
  }

  return true;
}

export function isSafeSignedStorageUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== "string") {
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  if (parsed.username || parsed.password) {
    return false;
  }

  const isProductionLike =
    process.env.NODE_ENV === "production" ||
    Boolean(process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "development");

  const isLocalHost =
    parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";

  if (parsed.protocol !== "https:") {
    if (isProductionLike || parsed.protocol !== "http:" || !isLocalHost) {
      return false;
    }
  }

  const configuredSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (configuredSupabaseUrl) {
    try {
      const expected = new URL(configuredSupabaseUrl);
      if (parsed.origin !== expected.origin) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return parsed.pathname.includes("/storage/v1/object/");
}

export function getMaxBytesForMediaKind(
  kind: MediaAttachmentKind,
  limits = getLetterMediaLimits()
): number {
  if (kind === "photo") return limits.maxPhotoBytes;
  if (kind === "video") return limits.maxVideoBytes;
  return limits.maxAudioBytes;
}

export type SupportedMediaMime =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "video/mp4"
  | "video/webm"
  | "audio/webm"
  | "audio/ogg"
  | "audio/mp4"
  | "audio/mpeg"
  | "audio/wav";

export type SupportedMediaExtension =
  | "jpg"
  | "png"
  | "webp"
  | "mp4"
  | "webm"
  | "ogg"
  | "m4a"
  | "mp3"
  | "wav";

function normalizeDeclaredMime(rawMime: string | null | undefined): string {
  if (!rawMime || typeof rawMime !== "string") return "";
  const base = rawMime.split(";")[0]?.trim().toLowerCase() ?? "";
  if (base === "image/jpg") return "image/jpeg";
  if (base === "audio/x-wav" || base === "audio/wave") return "audio/wav";
  if (base === "audio/mp3") return "audio/mpeg";
  if (base === "audio/x-m4a") return "audio/mp4";
  return base;
}

function readAscii(bytes: Uint8Array, start: number, length: number): string {
  if (start + length > bytes.length) return "";
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += String.fromCharCode(bytes[start + i]);
  }
  return out;
}

function hasSuspiciousTextHeader(bytes: Uint8Array): boolean {
  const sample = readAscii(bytes, 0, Math.min(256, bytes.length))
    .replace(/^\uFEFF/, "")
    .trimStart()
    .toLowerCase();

  if (
    sample.startsWith("<svg") ||
    sample.startsWith("<?xml") ||
    sample.startsWith("<!doctype") ||
    sample.startsWith("<html") ||
    sample.startsWith("<script") ||
    sample.startsWith("#!")
  ) {
    return true;
  }

  // PE/DOS executable "MZ" or ELF binary "\x7fELF"
  if (bytes.length >= 2 && bytes[0] === 0x4d && bytes[1] === 0x5a) {
    return true;
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x7f &&
    bytes[1] === 0x45 &&
    bytes[2] === 0x4c &&
    bytes[3] === 0x46
  ) {
    return true;
  }

  return false;
}

function isEbmlWebm(bytes: Uint8Array): boolean {
  if (
    bytes.length < 16 ||
    bytes[0] !== 0x1a ||
    bytes[1] !== 0x45 ||
    bytes[2] !== 0xdf ||
    bytes[3] !== 0xa3
  ) {
    return false;
  }
  const headerSlice = readAscii(bytes, 4, Math.min(128, bytes.length - 4)).toLowerCase();
  return headerSlice.includes("webm") || headerSlice.includes("matroska");
}

function inspectFtypContainer(bytes: Uint8Array): {
  isMp4Family: boolean;
  majorBrand: string;
  brandsText: string;
} {
  if (bytes.length < 12 || readAscii(bytes, 4, 4) !== "ftyp") {
    return { isMp4Family: false, majorBrand: "", brandsText: "" };
  }
  const majorBrand = readAscii(bytes, 8, 4);
  const boxSize = Math.min(
    bytes.length,
    Math.max(12, ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0)
  );
  const brandsText = readAscii(bytes, 8, Math.min(96, boxSize - 8));
  return { isMp4Family: true, majorBrand, brandsText };
}

function detectSignatureForKind(
  bytes: Uint8Array,
  kind: MediaAttachmentKind,
  declaredBaseMime: string
): { mime: SupportedMediaMime; extension: SupportedMediaExtension } | null {
  if (bytes.length < 4 || hasSuspiciousTextHeader(bytes)) {
    return null;
  }

  if (kind === "photo") {
    if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return { mime: "image/jpeg", extension: "jpg" };
    }
    if (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    ) {
      return { mime: "image/png", extension: "png" };
    }
    if (
      bytes.length >= 12 &&
      readAscii(bytes, 0, 4) === "RIFF" &&
      readAscii(bytes, 8, 4) === "WEBP"
    ) {
      return { mime: "image/webp", extension: "webp" };
    }
    return null;
  }

  if (kind === "video") {
    if (isEbmlWebm(bytes)) {
      return { mime: "video/webm", extension: "webm" };
    }
    const ftyp = inspectFtypContainer(bytes);
    if (ftyp.isMp4Family) {
      // Reject pure audio-only M4A containers when uploading as video
      if (ftyp.majorBrand === "M4A " && !ftyp.brandsText.includes("mp4")) {
        return null;
      }
      const allowedBrands = ["isom", "iso2", "iso5", "iso6", "mp41", "mp42", "avc1", "M4V ", "qt  ", "MSNV", "dash"];
      if (allowedBrands.some((b) => ftyp.brandsText.includes(b))) {
        return { mime: "video/mp4", extension: "mp4" };
      }
    }
    return null;
  }

  // kind === "audio"
  if (isEbmlWebm(bytes)) {
    return { mime: "audio/webm", extension: "webm" };
  }
  if (readAscii(bytes, 0, 4) === "OggS") {
    return { mime: "audio/ogg", extension: "ogg" };
  }
  if (
    bytes.length >= 12 &&
    readAscii(bytes, 0, 4) === "RIFF" &&
    readAscii(bytes, 8, 4) === "WAVE"
  ) {
    return { mime: "audio/wav", extension: "wav" };
  }
  const ftyp = inspectFtypContainer(bytes);
  if (ftyp.isMp4Family) {
    const allowedAudioBrands = ["M4A ", "mp42", "isom", "iso2", "iso5", "dash", "mp41"];
    if (allowedAudioBrands.some((b) => ftyp.brandsText.includes(b))) {
      return { mime: "audio/mp4", extension: "m4a" };
    }
  }
  // MP3 with ID3 tag or raw MPEG Audio frame sync
  if (readAscii(bytes, 0, 3) === "ID3") {
    return { mime: "audio/mpeg", extension: "mp3" };
  }
  if (
    bytes[0] === 0xff &&
    (bytes[1] & 0xe0) === 0xe0 &&
    (bytes[1] & 0x06) !== 0x00 &&
    declaredBaseMime !== "image/jpeg"
  ) {
    return { mime: "audio/mpeg", extension: "mp3" };
  }

  return null;
}

const EXTENSION_MIME_COMPATIBILITY: Record<string, readonly SupportedMediaMime[]> = {
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  png: ["image/png"],
  webp: ["image/webp"],
  mp4: ["video/mp4", "audio/mp4"],
  m4v: ["video/mp4"],
  webm: ["video/webm", "audio/webm"],
  weba: ["audio/webm"],
  ogg: ["audio/ogg"],
  oga: ["audio/ogg"],
  opus: ["audio/ogg", "audio/webm"],
  m4a: ["audio/mp4"],
  mp3: ["audio/mpeg"],
  wav: ["audio/wav"],
};

export function validateLetterMediaUpload(params: {
  bytes: Uint8Array;
  kind: MediaAttachmentKind;
  declaredMime?: string | null;
  filename?: string | null;
}):
  | {
      valid: true;
      mime: SupportedMediaMime;
      extension: SupportedMediaExtension;
      sha256: string;
      cleanFilename: string | null;
    }
  | { valid: false; error: string; status: number } {
  const { bytes, kind, declaredMime, filename } = params;

  if (bytes.byteLength === 0) {
    return { valid: false, error: "Selected file is empty.", status: 400 };
  }

  const limits = getLetterMediaLimits();
  const maxBytes = getMaxBytesForMediaKind(kind, limits);
  if (bytes.byteLength > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return {
      valid: false,
      error: `This ${kind} exceeds the ${maxMb} MB limit.`,
      status: 413,
    };
  }

  const cleanFilename = filename
    ? sanitizePlainText(filename.replace(/[/\\]/g, "_"), 180) || null
    : null;

  if (cleanFilename && cleanFilename.includes(".")) {
    const ext = cleanFilename.split(".").pop()?.toLowerCase() ?? "";
    if (ext && !(ext in EXTENSION_MIME_COMPATIBILITY)) {
      return {
        valid: false,
        error: "This file type is not supported for private letter attachments.",
        status: 415,
      };
    }
  }

  const declaredBase = normalizeDeclaredMime(declaredMime);
  const detected = detectSignatureForKind(bytes, kind, declaredBase);
  if (!detected) {
    return {
      valid: false,
      error:
        kind === "photo"
          ? "Unsupported or invalid photo. Upload a valid JPEG, PNG, or WebP image."
          : kind === "video"
            ? "Unsupported or invalid video. Upload a valid MP4 or WebM clip."
            : "Unsupported or invalid voice recording. Use WebM, OGG, M4A/MP4, MP3, or WAV audio.",
      status: 415,
    };
  }

  if (
    declaredBase &&
    declaredBase !== "application/octet-stream" &&
    declaredBase !== detected.mime
  ) {
    // Allow browsers reporting video/webm for recorded audio/webm streams (or vice versa when kind matches audio)
    const compatibleWebmVoice =
      kind === "audio" &&
      detected.mime === "audio/webm" &&
      declaredBase === "video/webm";

    if (!compatibleWebmVoice) {
      return {
        valid: false,
        error: "File contents do not match the declared media type.",
        status: 415,
      };
    }
  }

  if (cleanFilename && cleanFilename.includes(".")) {
    const ext = cleanFilename.split(".").pop()?.toLowerCase() ?? "";
    const compatibleMimes = EXTENSION_MIME_COMPATIBILITY[ext];
    if (!compatibleMimes || !compatibleMimes.includes(detected.mime)) {
      return {
        valid: false,
        error: "File extension does not match the actual media format.",
        status: 415,
      };
    }
  }

  const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");

  return {
    valid: true,
    mime: detected.mime,
    extension: detected.extension,
    sha256,
    cleanFilename,
  };
}

export function sanitizeDownloadFilename(
  rawFilename: string | null | undefined,
  mediaId: string,
  mimeType: string
): string {
  const extByMime: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "video/mp4": "mp4",
    "video/webm": "webm",
    "audio/webm": "webm",
    "audio/ogg": "ogg",
    "audio/mp4": "m4a",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
  };
  const fallbackExt = extByMime[mimeType] ?? "bin";

  if (!rawFilename || typeof rawFilename !== "string") {
    return `everletter-${mediaId.slice(0, 8)}.${fallbackExt}`;
  }

  const base = rawFilename
    .replace(/[\r\n"\\/:*?<>|]/g, "_")
    .replace(/[^a-zA-Z0-9._ -]/g, "_")
    .trim()
    .slice(0, 100);

  if (!base) {
    return `everletter-${mediaId.slice(0, 8)}.${fallbackExt}`;
  }

  return base.includes(".") ? base : `${base}.${fallbackExt}`;
}

export function parseByteRange(
  rangeHeader: string | null,
  totalSize: number
): { start: number; end: number } | "invalid" | null {
  if (!rangeHeader || !rangeHeader.trim()) return null;
  if (!Number.isFinite(totalSize) || totalSize <= 0) return "invalid";

  const trimmed = rangeHeader.trim();
  const match = /^bytes=(\d*)-(\d*)$/i.exec(trimmed);
  if (!match) return "invalid";

  const [, rawStart, rawEnd] = match;
  if (!rawStart && !rawEnd) return "invalid";

  if (!rawStart && rawEnd) {
    const suffixLength = Number(rawEnd);
    if (!Number.isFinite(suffixLength) || suffixLength <= 0) return "invalid";
    const start = Math.max(0, totalSize - suffixLength);
    return { start, end: totalSize - 1 };
  }

  const start = Number(rawStart);
  const end = rawEnd ? Number(rawEnd) : totalSize - 1;
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    start >= totalSize ||
    end < start
  ) {
    return "invalid";
  }

  return {
    start,
    end: Math.min(end, totalSize - 1),
  };
}

export function extractReferencedManagedMediaIds(
  mediaItems: unknown,
  photos?: unknown
): string[] {
  const ids = new Set<string>();
  const scan = (list: unknown) => {
    if (!Array.isArray(list)) return;
    for (const entry of list) {
      if (!entry || typeof entry !== "object") continue;
      const rec = entry as Record<string, unknown>;
      if (typeof rec.url === "string") {
        const extracted = extractManagedMediaIdFromUrl(rec.url);
        if (extracted) ids.add(extracted);
      }
      if (typeof rec.mediaId === "string" && UUID_PATTERN.test(rec.mediaId.trim())) {
        ids.add(rec.mediaId.trim().toLowerCase());
      }
    }
  };
  scan(mediaItems);
  scan(photos);
  return Array.from(ids);
}

export async function verifyOwnedMediaIds(
  supabase: SupabaseClient,
  userId: string,
  mediaIds: string[]
): Promise<{ valid: true } | { valid: false; error: string }> {
  if (mediaIds.length === 0) {
    return { valid: true };
  }

  const uniqueIds = Array.from(new Set(mediaIds.map((id) => id.toLowerCase())));
  const { data, error } = await supabase
    .from("letter_media_objects")
    .select("id, user_id")
    .in("id", uniqueIds);

  if (error || !Array.isArray(data)) {
    return {
      valid: false,
      error: "Unable to verify attachment ownership right now.",
    };
  }

  const ownedSet = new Set(
    data
      .filter((row) => row && row.user_id === userId && typeof row.id === "string")
      .map((row) => String(row.id).toLowerCase())
  );

  for (const id of uniqueIds) {
    if (!ownedSet.has(id)) {
      return {
        valid: false,
        error: "One or more attached media files do not belong to your account.",
      };
    }
  }

  return { valid: true };
}

export async function linkAndCleanupLetterMedia(params: {
  supabase: SupabaseClient;
  storageClient: SupabaseClient;
  userId: string;
  letterId: string;
  clientDraftKey: string;
  activeMediaItems: ExperienceMediaItem[];
}): Promise<void> {
  const {
    supabase,
    storageClient,
    userId,
    letterId,
    clientDraftKey,
    activeMediaItems,
  } = params;

  const activeIds = extractReferencedManagedMediaIds(activeMediaItems);

  // Link newly saved items to the letter
  if (activeIds.length > 0) {
    await supabase
      .from("letter_media_objects")
      .update({ letter_id: letterId, client_draft_key: clientDraftKey })
      .eq("user_id", userId)
      .in("id", activeIds);
  }

  // Find candidate media objects previously associated with this letter or draft key
  const { data: candidates } = await supabase
    .from("letter_media_objects")
    .select("id, storage_path")
    .eq("user_id", userId)
    .or(`letter_id.eq.${letterId},client_draft_key.eq.${clientDraftKey}`);

  if (!Array.isArray(candidates) || candidates.length === 0) {
    return;
  }

  const activeSet = new Set(activeIds);
  const removedCandidates = candidates.filter(
    (row) => row && typeof row.id === "string" && !activeSet.has(row.id.toLowerCase())
  );

  if (removedCandidates.length === 0) {
    return;
  }

  await deleteUnreferencedMediaRows({
    supabase,
    storageClient,
    userId,
    candidates: removedCandidates.map((r) => ({
      id: String(r.id),
      storage_path: String(r.storage_path),
    })),
    excludeLetterId: letterId,
  });
}

export async function deleteUnreferencedMediaRows(params: {
  supabase: SupabaseClient;
  storageClient: SupabaseClient;
  userId: string;
  candidates: Array<{ id: string; storage_path: string }>;
  excludeLetterId?: string;
}): Promise<string[]> {
  const { supabase, storageClient, userId, candidates, excludeLetterId } = params;
  if (candidates.length === 0) return [];

  // Check all remaining letters & personal templates of this user before removing Storage files
  const stillReferenced = new Set<string>();

  const { data: userLetters } = await supabase
    .from("letters")
    .select("id, media_items, photos")
    .eq("user_id", userId);

  if (Array.isArray(userLetters)) {
    for (const row of userLetters) {
      if (excludeLetterId && row.id === excludeLetterId) continue;
      for (const refId of extractReferencedManagedMediaIds(
        row.media_items,
        row.photos
      )) {
        stillReferenced.add(refId);
      }
    }
  }

  const { data: userTemplates } = await supabase
    .from("personal_templates")
    .select("id, media_items")
    .eq("user_id", userId);

  if (Array.isArray(userTemplates)) {
    for (const tpl of userTemplates) {
      for (const refId of extractReferencedManagedMediaIds(tpl.media_items)) {
        stillReferenced.add(refId);
      }
    }
  }

  const orphanRows = candidates.filter(
    (item) => !stillReferenced.has(item.id.toLowerCase())
  );

  if (orphanRows.length === 0) return [];

  const { bucketName } = getLetterMediaLimits();
  const paths = orphanRows
    .map((row) => row.storage_path)
    .filter((p) => typeof p === "string" && p.length > 0);

  if (paths.length > 0) {
    await storageClient.storage.from(bucketName).remove(paths);
  }

  const orphanIds = orphanRows.map((row) => row.id);
  await supabase
    .from("letter_media_objects")
    .delete()
    .eq("user_id", userId)
    .in("id", orphanIds);

  return orphanIds;
}
