export type MusicProvider = "spotify" | "youtube";

export type SpotifyMediaKind = "track" | "album" | "playlist";
export type YouTubeMediaKind = "video" | "music" | "playlist";
export type MusicMediaKind = SpotifyMediaKind | YouTubeMediaKind;

export interface ValidatedMusicLink {
  provider: MusicProvider;
  kind: MusicMediaKind;
  resourceId: string;
  originalUrl: string;
  embedUrl: string;
  label: string;
}

export type MusicLinkParseResult =
  | { valid: true; link: ValidatedMusicLink }
  | { valid: false; error: string };

// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;
const SPOTIFY_ID_REGEX = /^[a-zA-Z0-9]{10,40}$/;
const YOUTUBE_VIDEO_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const YOUTUBE_PLAYLIST_ID_REGEX = /^[a-zA-Z0-9_-]{10,64}$/;

const SPOTIFY_ALLOWED_HOSTS = new Set(["open.spotify.com", "play.spotify.com"]);

const YOUTUBE_ALLOWED_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
]);

function parseSpotifyUrl(parsed: URL, originalUrl: string): MusicLinkParseResult {
  // Handle optional /intl-xx/ or /embed/ prefixes cleanly
  const segments = parsed.pathname.split("/").filter(Boolean);
  let startIndex = 0;

  if (segments[startIndex]?.startsWith("intl-")) {
    startIndex += 1;
  }
  if (segments[startIndex] === "embed") {
    startIndex += 1;
  }

  const kind = segments[startIndex];
  const resourceId = segments[startIndex + 1];

  if (
    (kind !== "track" && kind !== "album" && kind !== "playlist") ||
    !resourceId ||
    !SPOTIFY_ID_REGEX.test(resourceId)
  ) {
    return {
      valid: false,
      error:
        "Spotify links must point to a public song, album, or playlist (open.spotify.com/track, /album, or /playlist).",
    };
  }

  const labelMap: Record<SpotifyMediaKind, string> = {
    track: "Spotify Track",
    album: "Spotify Album",
    playlist: "Spotify Playlist",
  };

  return {
    valid: true,
    link: {
      provider: "spotify",
      kind,
      resourceId,
      originalUrl,
      embedUrl: `https://open.spotify.com/embed/${kind}/${encodeURIComponent(
        resourceId
      )}?utm_source=generator`,
      label: labelMap[kind],
    },
  };
}

function parseYouTubeUrl(parsed: URL, originalUrl: string): MusicLinkParseResult {
  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname.split("/").filter(Boolean);
  const isMusicHost = host === "music.youtube.com";

  let videoId: string | null = null;
  let playlistId: string | null = null;

  if (host === "youtu.be") {
    const candidate = segments[0] ?? "";
    if (YOUTUBE_VIDEO_ID_REGEX.test(candidate)) {
      videoId = candidate;
    }
  } else {
    const vParam = parsed.searchParams.get("v");
    if (vParam && YOUTUBE_VIDEO_ID_REGEX.test(vParam)) {
      videoId = vParam;
    } else if (
      (segments[0] === "embed" ||
        segments[0] === "shorts" ||
        segments[0] === "live") &&
      segments[1] &&
      YOUTUBE_VIDEO_ID_REGEX.test(segments[1])
    ) {
      videoId = segments[1];
    }

    const listParam = parsed.searchParams.get("list");
    if (listParam && YOUTUBE_PLAYLIST_ID_REGEX.test(listParam)) {
      playlistId = listParam;
    }
  }

  if (videoId) {
    const listQuery = playlistId
      ? `&list=${encodeURIComponent(playlistId)}`
      : "";
    return {
      valid: true,
      link: {
        provider: "youtube",
        kind: isMusicHost ? "music" : "video",
        resourceId: videoId,
        originalUrl,
        embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
          videoId
        )}?enablejsapi=1&rel=0&modestbranding=1&playsinline=1${listQuery}`,
        label: isMusicHost ? "YouTube Music" : "YouTube Video",
      },
    };
  }

  if (playlistId && (segments[0] === "playlist" || parsed.pathname === "/watch")) {
    return {
      valid: true,
      link: {
        provider: "youtube",
        kind: "playlist",
        resourceId: playlistId,
        originalUrl,
        embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(
          playlistId
        )}&enablejsapi=1&rel=0&playsinline=1`,
        label: isMusicHost ? "YouTube Music Playlist" : "YouTube Playlist",
      },
    };
  }

  return {
    valid: false,
    error:
      "YouTube links must point to a valid video, YouTube Music track, or playlist.",
  };
}

export function parseMusicLink(rawInput: string): MusicLinkParseResult {
  if (!rawInput || typeof rawInput !== "string") {
    return { valid: false, error: "Please paste a Spotify or YouTube link." };
  }

  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { valid: false, error: "Please paste a Spotify or YouTube link." };
  }

  if (CONTROL_CHAR_REGEX.test(trimmed)) {
    return { valid: false, error: "The music link contains invalid characters." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: "Please enter a full HTTPS link from Spotify or YouTube.",
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      valid: false,
      error: "Only HTTPS Spotify or YouTube links are supported.",
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      error: "Music links cannot contain embedded credentials.",
    };
  }

  const hostname = parsed.hostname.toLowerCase();

  if (SPOTIFY_ALLOWED_HOSTS.has(hostname)) {
    return parseSpotifyUrl(parsed, parsed.toString());
  }

  if (YOUTUBE_ALLOWED_HOSTS.has(hostname)) {
    return parseYouTubeUrl(parsed, parsed.toString());
  }

  return {
    valid: false,
    error:
      "Only official Spotify (open.spotify.com) and YouTube (youtube.com, youtu.be, music.youtube.com) links are supported.",
  };
}
