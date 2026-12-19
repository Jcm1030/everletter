import type { ExperienceMediaItem, MediaAttachmentKind } from "@/lib/experiences/types";
import type { LetterPhoto } from "@/lib/letters/types";

export const DEFAULT_LETTER_MEDIA_BUCKET = "letter-media";

export const DEFAULT_MAX_PHOTO_MB = 5;
export const DEFAULT_MAX_AUDIO_MB = 5;
export const DEFAULT_MAX_VIDEO_MB = 20;
export const DEFAULT_MAX_MEDIA_COUNT = 15;

export const MANAGED_MEDIA_PATH_PREFIX = "/api/letters/media/";

const MANAGED_MEDIA_URL_PATTERN =
  /^\/api\/letters\/media\/([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})(?:\?.*)?$/i;

export const ALLOWED_MEDIA_MIMES_BY_KIND: Record<
  MediaAttachmentKind,
  readonly string[]
> = {
  photo: ["image/jpeg", "image/png", "image/webp"],
  video: ["video/mp4", "video/webm"],
  audio: ["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav"],
};

export const ACCEPT_ATTRIBUTE_BY_KIND: Record<MediaAttachmentKind, string> = {
  photo: "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp",
  video: "video/mp4,video/webm,.mp4,.webm",
  audio: "audio/webm,audio/ogg,audio/mp4,audio/mpeg,audio/wav,.webm,.ogg,.m4a,.mp3,.wav",
};

export function formatMegabytes(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return Number.isInteger(mb) ? `${mb} MB` : `${mb.toFixed(1)} MB`;
}

export function formatByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function extractManagedMediaIdFromUrl(
  rawUrl: string | null | undefined
): string | null {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  const match = MANAGED_MEDIA_URL_PATTERN.exec(trimmed);
  return match ? match[1].toLowerCase() : null;
}

export function buildManagedMediaUrl(
  mediaId: string,
  options?: { shareToken?: string; download?: boolean }
): string {
  const base = `${MANAGED_MEDIA_PATH_PREFIX}${encodeURIComponent(mediaId.toLowerCase())}`;
  const params = new URLSearchParams();
  if (options?.shareToken) {
    params.set("shareToken", options.shareToken);
  }
  if (options?.download) {
    params.set("download", "1");
  }
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}

export function attachShareTokenToMediaUrl(
  url: string,
  shareToken?: string | null
): string {
  if (!shareToken) return url;
  const mediaId = extractManagedMediaIdFromUrl(url);
  if (!mediaId) return url;
  return buildManagedMediaUrl(mediaId, { shareToken });
}

export function attachShareTokenToMediaItems(
  items: ExperienceMediaItem[],
  shareToken?: string | null
): ExperienceMediaItem[] {
  if (!shareToken) return items;
  return items.map((item) => ({
    ...item,
    url: attachShareTokenToMediaUrl(item.url, shareToken),
  }));
}

export function attachShareTokenToPhotos(
  photos: LetterPhoto[],
  shareToken?: string | null
): LetterPhoto[] {
  if (!shareToken) return photos;
  return photos.map((photo) => ({
    ...photo,
    url: attachShareTokenToMediaUrl(photo.url, shareToken),
  }));
}
