"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ExternalLink,
  Music2,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
import { getRecipientCopy } from "@/lib/i18n-copy";
import type { LetterMusic } from "@/lib/letters/types";

interface LetterMusicPlayerProps {
  music: LetterMusic;
  allowAutoplayOnMount?: boolean;
  userGestureSignal?: number;
  compact?: boolean;
  variant?: "card" | "envelope-button";
  onUserInteract?: () => void;
}

function buildEmbedSrc(music: LetterMusic, autoplay: boolean): string {
  if (music.provider === "youtube") {
    const separator = music.embedUrl.includes("?") ? "&" : "?";
    return `${music.embedUrl}${separator}autoplay=${autoplay ? "1" : "0"}`;
  }
  return music.embedUrl;
}

export function LetterMusicPlayer({
  music,
  allowAutoplayOnMount = false,
  userGestureSignal = 0,
  compact = false,
  variant = "card",
  onUserInteract,
}: LetterMusicPlayerProps) {
  const { locale } = useLocale();
  const copy = getRecipientCopy(locale);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const iframeLoadedRef = useRef(false);
  const didAutoStartRef = useRef(Boolean(allowAutoplayOnMount));
  const lastGestureSignalRef = useRef(userGestureSignal);

  const [autoplayEnabled, setAutoplayEnabled] = useState(
    music.provider === "youtube" && allowAutoplayOnMount
  );
  const [isPlaying, setIsPlaying] = useState(
    music.provider === "youtube" && allowAutoplayOnMount
  );
  const [isSpotifyDrawerOpen, setIsSpotifyDrawerOpen] = useState(
    music.provider === "spotify"
  );
  const [volume, setVolume] = useState(70);
  const [isMuted, setIsMuted] = useState(false);

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  useEffect(() => {
    iframeLoadedRef.current = false;
    didAutoStartRef.current = Boolean(allowAutoplayOnMount);
    setAutoplayEnabled(music.provider === "youtube" && allowAutoplayOnMount);
    setIsPlaying(music.provider === "youtube" && allowAutoplayOnMount);
    setIsSpotifyDrawerOpen(music.provider === "spotify");
  }, [allowAutoplayOnMount, music.embedUrl, music.provider]);

  const embedSrc = useMemo(
    () => buildEmbedSrc(music, autoplayEnabled),
    [autoplayEnabled, music]
  );

  const sendYouTubeCommand = useCallback(
    (func: string, args: unknown[] = []) => {
      if (music.provider !== "youtube") {
        return;
      }
      const win = iframeRef.current?.contentWindow;
      if (!win) {
        return;
      }
      win.postMessage(
        JSON.stringify({ event: "command", func, args }),
        "https://www.youtube-nocookie.com"
      );
    },
    [music.provider]
  );

  // Sync YouTube play/pause UI with real iframe playback state (handles browser autoplay policies)
  useEffect(() => {
    if (music.provider !== "youtube") {
      return;
    }

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== "https://www.youtube-nocookie.com") {
        return;
      }
      const win = iframeRef.current?.contentWindow;
      if (win && event.source !== win) {
        return;
      }
      let payload: unknown = event.data;
      if (typeof payload === "string") {
        try {
          payload = JSON.parse(payload);
        } catch {
          return;
        }
      }
      if (!payload || typeof payload !== "object") {
        return;
      }
      const record = payload as {
        event?: string;
        info?: number | { playerState?: number };
      };
      if (record.event !== "onStateChange" && record.event !== "infoDelivery") {
        return;
      }
      const playerState =
        typeof record.info === "number"
          ? record.info
          : record.info?.playerState;
      if (typeof playerState !== "number") {
        return;
      }
      if (playerState === 1 || playerState === 3) {
        setIsPlaying(true);
      } else if (playerState === -1 || playerState === 0 || playerState === 2) {
        setIsPlaying(false);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [music.provider]);

  // Start music automatically when allowAutoplayOnMount becomes true after mount
  useEffect(() => {
    if (!allowAutoplayOnMount || didAutoStartRef.current) {
      return;
    }

    didAutoStartRef.current = true;
    setIsPlaying(true);

    if (music.provider === "youtube") {
      setAutoplayEnabled(true);
      sendYouTubeCommand("playVideo");
      sendYouTubeCommand("setVolume", [isMuted ? 0 : volume]);
    } else if (variant === "envelope-button") {
      setIsSpotifyDrawerOpen(true);
    }
  }, [
    allowAutoplayOnMount,
    isMuted,
    music.provider,
    sendYouTubeCommand,
    variant,
    volume,
  ]);

  // Retry YouTube playback on user gesture if browser autoplay was initially blocked
  useEffect(() => {
    if (userGestureSignal === lastGestureSignalRef.current) {
      return;
    }
    lastGestureSignalRef.current = userGestureSignal;

    if (
      music.provider === "youtube" &&
      allowAutoplayOnMount &&
      !isPlayingRef.current
    ) {
      setAutoplayEnabled(true);
      sendYouTubeCommand("playVideo");
      sendYouTubeCommand("setVolume", [isMuted ? 0 : volume]);
      setIsPlaying(true);
    }
  }, [
    allowAutoplayOnMount,
    isMuted,
    music.provider,
    sendYouTubeCommand,
    userGestureSignal,
    volume,
  ]);

  const handleIframeLoad = useCallback(() => {
    iframeLoadedRef.current = true;
    if (music.provider === "youtube") {
      const win = iframeRef.current?.contentWindow;
      if (win) {
        win.postMessage(
          JSON.stringify({ event: "listening", id: 1 }),
          "https://www.youtube-nocookie.com"
        );
        sendYouTubeCommand("addEventListener", ["onStateChange"]);
      }
      if (isPlayingRef.current) {
        sendYouTubeCommand("playVideo");
        sendYouTubeCommand("setVolume", [isMuted ? 0 : volume]);
      }
    }
  }, [isMuted, music.provider, sendYouTubeCommand, volume]);

  const handleTogglePlay = () => {
    if (music.provider === "youtube") {
      if (isPlaying) {
        sendYouTubeCommand("pauseVideo");
        setIsPlaying(false);
      } else {
        didAutoStartRef.current = true;
        onUserInteract?.();
        if (!iframeLoadedRef.current) {
          setAutoplayEnabled(true);
        }
        sendYouTubeCommand("playVideo");
        sendYouTubeCommand("setVolume", [isMuted ? 0 : volume]);
        setIsPlaying(true);
      }
      return;
    }

    // Spotify embeds manage audio inside Spotify's official iframe
    didAutoStartRef.current = true;
    onUserInteract?.();
    if (variant === "envelope-button") {
      setIsSpotifyDrawerOpen((prev) => !prev);
      setIsPlaying((prev) => !prev);
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleVolumeChange = (nextVolume: number) => {
    setVolume(nextVolume);
    if (nextVolume > 0 && isMuted) {
      setIsMuted(false);
      sendYouTubeCommand("unMute");
    }
    sendYouTubeCommand("setVolume", [nextVolume]);
  };

  const handleToggleMute = () => {
    if (isMuted) {
      sendYouTubeCommand("unMute");
      sendYouTubeCommand("setVolume", [volume]);
      setIsMuted(false);
    } else {
      sendYouTubeCommand("mute");
      setIsMuted(true);
    }
  };

  const platformLabel = music.provider === "spotify" ? "Spotify" : "YouTube";
  const isEnvelopeButton = variant === "envelope-button";

  const embedNode =
    music.provider === "spotify" ? (
      <iframe
        ref={iframeRef}
        title={`Spotify ${music.kind} player`}
        src={embedSrc}
        width="100%"
        height={isEnvelopeButton ? 80 : 152}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading={isEnvelopeButton ? "eager" : "lazy"}
        referrerPolicy="strict-origin-when-cross-origin"
        onLoad={handleIframeLoad}
        className="block w-full border-0"
      />
    ) : (
      <div
        className={
          isEnvelopeButton
            ? "pointer-events-none h-px w-px overflow-hidden opacity-0"
            : "relative aspect-video w-full max-h-56"
        }
      >
        <iframe
          ref={iframeRef}
          title={`YouTube ${music.kind} player`}
          src={embedSrc}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading={isEnvelopeButton ? "eager" : "lazy"}
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={handleIframeLoad}
          className="h-full w-full border-0"
        />
      </div>
    );

  // Keep a consistent section -> [controls, embedContainer] structure so the iframe never remounts when transitioning to card mode
  return (
    <section
      aria-label={copy.soundtrackAria}
      data-music-variant={variant}
      onTouchStart={isEnvelopeButton ? (e) => e.stopPropagation() : undefined}
      onPointerDown={isEnvelopeButton ? (e) => e.stopPropagation() : undefined}
      className={
        isEnvelopeButton
          ? "relative z-30 flex flex-col items-center"
          : `rounded-2xl border border-[#c8a26b]/35 bg-[#f6efe6]/85 ${
              compact ? "p-3.5" : "p-4 sm:p-5"
            }`
      }
    >
      {isEnvelopeButton ? (
        <button
          type="button"
          onClick={handleTogglePlay}
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          aria-label={
            music.provider === "spotify"
              ? isSpotifyDrawerOpen
                ? copy.pauseMusicAria
                : copy.playMusicAria
              : isPlaying
                ? copy.pauseMusicAria
                : copy.playMusicAria
          }
          aria-pressed={
            music.provider === "spotify" ? isSpotifyDrawerOpen : isPlaying
          }
          className="inline-flex min-h-[44px] max-w-[260px] items-center gap-2 rounded-full border border-[#c8a26b]/55 bg-[#fcf8f3]/92 px-3.5 py-1.5 text-xs font-medium text-[#3b2930] shadow-sm backdrop-blur-sm transition-colors hover:border-[#9b3b54]/60 hover:bg-[#fcf8f3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
        >
          <span
            aria-hidden="true"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#9b3b54] text-[#fcf8f3]"
          >
            {(music.provider === "spotify" ? isSpotifyDrawerOpen : isPlaying) ? (
              <Pause className="h-3 w-3" />
            ) : (
              <Play className="h-3 w-3 translate-x-[0.5px]" />
            )}
          </span>
          <span className="truncate whitespace-nowrap">
            {(music.provider === "spotify" ? isSpotifyDrawerOpen : isPlaying)
              ? copy.pauseBtn
              : copy.playBtn}{" "}
            · {platformLabel}
          </span>
          <Music2
            className="h-3.5 w-3.5 shrink-0 text-[#9b3b54]"
            aria-hidden="true"
          />
        </button>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#c8a26b]/40 bg-[#fcf8f3] text-[#9b3b54]"
            >
              <Music2 className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6f836a]">
                {copy.soundtrackHeader(music.label)}
              </p>
              <p className="text-xs text-[#5e4b51]">
                {music.provider === "youtube"
                  ? isPlaying
                    ? copy.playingYoutube
                    : copy.readyToPlay
                  : copy.embeddedSpotify}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? copy.pauseMusicAria : copy.playMusicAria}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#9b3b54] px-4 py-1.5 text-xs font-semibold text-[#fcf8f3] transition-colors hover:bg-[#7c2b41] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.pauseBtn}</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.playBtn}</span>
                </>
              )}
            </button>

            {music.provider === "youtube" && (
              <div className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#c8a26b]/35 bg-[#fcf8f3] px-2.5 py-1">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={isMuted ? copy.unmuteMusicAria : copy.muteMusicAria}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#5e4b51] hover:text-[#2d1f24] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  aria-label={copy.musicVolumeAria}
                  className="h-2 w-16 cursor-pointer accent-[#9b3b54] sm:w-20"
                />
              </div>
            )}

            <a
              href={music.originalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-3.5 py-1.5 text-xs font-medium text-[#5e4b51] transition-colors hover:border-[#9b3b54]/50 hover:text-[#2d1f24]"
            >
              <span>{copy.openInPlatform(platformLabel)}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}

      {/* Official Platform Embed */}
      <div
        className={
          isEnvelopeButton
            ? music.provider === "spotify"
              ? isSpotifyDrawerOpen
                ? "mt-2.5 w-[280px] overflow-hidden rounded-xl border border-[#c8a26b]/45 bg-[#fcf8f3]/95 shadow-md sm:w-[320px]"
                : "sr-only h-0 w-0 overflow-hidden opacity-0 pointer-events-none"
              : "pointer-events-none absolute h-px w-px overflow-hidden opacity-0"
            : "mt-3 overflow-hidden rounded-xl border border-[#c8a26b]/25 bg-[#fcf8f3]"
        }
      >
        {isEnvelopeButton && music.provider === "spotify" && isSpotifyDrawerOpen && (
          <p className="border-b border-[#c8a26b]/20 px-3 py-1 text-center text-[11px] font-medium text-[#5e4b51]">
            {copy.spotifyPreOpeningPrompt}
          </p>
        )}
        {embedNode}
      </div>

      {!isEnvelopeButton && (
        <p className="mt-2 text-[11px] leading-relaxed text-[#856f76]">
          {music.provider === "spotify" ? copy.spotifyNote : copy.youtubeNote}
        </p>
      )}
    </section>
  );
}
