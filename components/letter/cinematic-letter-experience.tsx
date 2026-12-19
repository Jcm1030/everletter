"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Heart,
  Maximize2,
  Mic,
  RotateCcw,
  Sparkles,
  Video,
  X,
} from "lucide-react";
import { LanguageToggle, useLocale } from "@/components/i18n/locale-provider";
import { EnvelopeOpeningAnimation } from "@/components/artifact/envelope-opening-animation";
import { LetterContent } from "@/components/artifact/letter-content";
import { LetterPaper } from "@/components/artifact/letter-paper";
import { LetterSignature } from "@/components/artifact/letter-signature";
import {
  InteractiveElementsRenderer,
  type ElementInteractionPayload,
} from "@/components/letter/interactive-elements-renderer";
import { LetterMusicPlayer } from "@/components/letter/letter-music-player";
import { WatercolorGarden } from "@/components/letter/watercolor-garden";
import {
  LETTER_PAPER_PALETTES,
  resolveLetterSheetStyle,
} from "@/lib/experiences/artifact";
import {
  DEFAULT_EXPERIENCE_THEME,
  type ExperienceTheme,
} from "@/lib/experiences/types";
import { isSafeStudioMediaUrl } from "@/lib/experiences/validation";
import { getRecipientCopy } from "@/lib/i18n-copy";
import {
  buildManagedMediaUrl,
  extractManagedMediaIdFromUrl,
} from "@/lib/letters/media-config";
import {
  sanitizeLetterReturnPath,
  type LetterPresentation,
} from "@/lib/letters/types";
import { getOccasionNameBySlugOrName } from "@/lib/occasions";

export type OpeningStage =
  | "intro"
  | "interactives"
  | "arrival"
  | "opening"
  | "emergence"
  | "revealed";

interface CinematicLetterExperienceProps {
  letter: LetterPresentation;
  returnHref?: string;
  onClose?: () => void;
  persistOpeningState?: boolean;
  onRecordInteraction?: (event: {
    elementId: string;
    elementType: ElementInteractionPayload["elementType"] | "letter";
    interactionKind: string;
    responseText?: string;
  }) => void;
}

const STORAGE_PREFIX = "everletter:opened:";

export function CinematicLetterExperience({
  letter,
  returnHref = "/templates",
  onClose,
  persistOpeningState = true,
  onRecordInteraction,
}: CinematicLetterExperienceProps) {
  const { locale } = useLocale();
  const copy = getRecipientCopy(locale);
  const occasionDisplayName = getOccasionNameBySlugOrName(
    letter.occasionName,
    locale
  );
  const router = useRouter();
  const safeReturnHref = sanitizeLetterReturnPath(returnHref, "/templates");
  const storageKey = `${STORAGE_PREFIX}${letter.id}`;

  const resolvedTheme: ExperienceTheme = {
    ...DEFAULT_EXPERIENCE_THEME,
    ...(letter.theme ?? {}),
    paperTone: letter.theme?.paperTone ?? letter.paperTone ?? "ivory",
  };

  const animationDisabledByTheme = resolvedTheme.animationStyle === "none";

  const [reducedMotion, setReducedMotion] = useState(animationDisabledByTheme);
  const [stage, setStage] = useState<OpeningStage>(
    animationDisabledByTheme ? "revealed" : "intro"
  );
  const [isReplay, setIsReplay] = useState(false);
  const [replayCounter, setReplayCounter] = useState(0);
  const [gestureSignal, setGestureSignal] = useState(0);
  const [completedInteractivesBeforeOpening, setCompletedInteractivesBeforeOpening] =
    useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const lightboxTriggerRef = useRef<HTMLButtonElement | null>(null);
  const lightboxCloseBtnRef = useRef<HTMLButtonElement | null>(null);
  const recordedOpenRef = useRef(false);

  const allInteractiveElements = letter.interactiveElements ?? [];
  const beforeLetterElements = allInteractiveElements.filter(
    (item) =>
      !(item.type === "blooming_flower" && item.placement === "inside-letter")
  );
  const insideLetterElements = allInteractiveElements.filter(
    (item) =>
      item.type === "blooming_flower" && item.placement === "inside-letter"
  );
  const hasInteractives = beforeLetterElements.length > 0;

  const sendInteraction = useCallback(
    (payload: {
      elementId: string;
      elementType: ElementInteractionPayload["elementType"] | "letter";
      interactionKind: string;
      responseText?: string;
    }) => {
      const isOpenNotifyOnly =
        payload.interactionKind === "letter_opened" && Boolean(letter.notifyOnOpen);

      if (!letter.trackInteractions && !isOpenNotifyOnly) {
        return;
      }

      if (letter.trackInteractions) {
        onRecordInteraction?.(payload);
      }

      if (!letter.shareToken || typeof fetch !== "function") {
        return;
      }

      void fetch("/api/letters/interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          shareToken: letter.shareToken,
          elementId: payload.elementId,
          elementType: payload.elementType,
          interactionKind: payload.interactionKind,
          responseText: payload.responseText,
        }),
      }).catch(() => {
        // Never interrupt recipient reading on background analytics errors
      });
    },
    [
      letter.notifyOnOpen,
      letter.shareToken,
      letter.trackInteractions,
      onRecordInteraction,
    ]
  );

  const markOpened = useCallback(() => {
    if (!recordedOpenRef.current) {
      recordedOpenRef.current = true;
      sendInteraction({
        elementId: letter.id,
        elementType: "letter",
        interactionKind: "letter_opened",
      });
    }

    if (!persistOpeningState) {
      return;
    }
    try {
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      // Ignore storage access errors in restricted browsing contexts
    }
  }, [letter.id, persistOpeningState, sendInteraction, storageKey]);

  // Honor prefers-reduced-motion, animationStyle === "none", and skip replay on refresh
  useEffect(() => {
    if (animationDisabledByTheme) {
      setReducedMotion(true);
      setStage("revealed");
      markOpened();
      return;
    }

    const mediaQuery =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    if (mediaQuery?.matches) {
      setReducedMotion(true);
      setStage("revealed");
      markOpened();
      return;
    }

    if (persistOpeningState && !isReplay) {
      try {
        if (window.sessionStorage.getItem(storageKey) === "1") {
          setStage("revealed");
          return;
        }
      } catch {
        // Ignore storage errors
      }
    }

    const handleMotionChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches);
      if (event.matches) {
        setStage("revealed");
        markOpened();
      }
    };

    mediaQuery?.addEventListener?.("change", handleMotionChange);
    return () => {
      mediaQuery?.removeEventListener?.("change", handleMotionChange);
    };
  }, [
    animationDisabledByTheme,
    isReplay,
    markOpened,
    persistOpeningState,
    storageKey,
  ]);

  // Orchestrate sequence transitions (interactives are presented before the envelope opens)
  useEffect(() => {
    if (reducedMotion || stage === "revealed" || stage === "interactives") {
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;

    if (stage === "intro") {
      timer = setTimeout(
        () => setStage(hasInteractives ? "interactives" : "arrival"),
        1250
      );
    } else if (stage === "arrival") {
      // Spotify embeds require an inside-iframe tap before opening, so let the recipient start it before unsealing
      if (letter.music?.provider !== "spotify") {
        timer = setTimeout(() => setStage("opening"), 1650);
      }
    } else if (stage === "opening") {
      timer = setTimeout(() => setStage("emergence"), 1350);
    } else if (stage === "emergence") {
      timer = setTimeout(() => {
        setStage("revealed");
        markOpened();
      }, 1350);
    }

    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [hasInteractives, letter.music?.provider, markOpened, reducedMotion, stage]);

  // Lock page scrolling during the non-scrollable intro and envelope animation stages
  useEffect(() => {
    if (stage === "revealed" || stage === "interactives") {
      document.body.style.overflow = "";
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [stage]);

  const handleTouchRecognized = useCallback(() => {
    setGestureSignal((prev) => prev + 1);
  }, []);

  const handleProceedToEnvelope = useCallback(() => {
    setGestureSignal((prev) => prev + 1);
    setCompletedInteractivesBeforeOpening(true);
    setStage("arrival");
  }, []);

  const handleSkipOpening = useCallback(() => {
    setGestureSignal((prev) => prev + 1);
    setStage("revealed");
    markOpened();
  }, [markOpened]);

  const handleSealTrigger = useCallback(() => {
    setGestureSignal((prev) => prev + 1);
    if (stage === "arrival") {
      setStage("opening");
    }
  }, [stage]);

  const handleClose = useCallback(() => {
    if (onClose) {
      onClose();
      return;
    }
    router.push(safeReturnHref);
  }, [onClose, router, safeReturnHref]);

  const handleReplay = useCallback(() => {
    if (reducedMotion || animationDisabledByTheme) {
      return;
    }
    setGestureSignal(0);
    setCompletedInteractivesBeforeOpening(false);
    setReplayCounter((prev) => prev + 1);
    setIsReplay(true);
    setStage("intro");
  }, [animationDisabledByTheme, reducedMotion]);

  const allowDownloads = letter.allowMediaDownloads !== false;

  const combinedMediaRaw = [
    ...(letter.photos ?? []).map((photo) => ({
      id: photo.id,
      kind: "photo" as const,
      url: photo.url,
      caption: photo.caption,
      fileName: undefined as string | undefined,
      mediaId: extractManagedMediaIdFromUrl(photo.url) ?? undefined,
    })),
    ...(letter.mediaItems ?? []),
  ].filter((item) => isSafeStudioMediaUrl(item.url, true));

  const seenMediaKeys = new Set<string>();
  const combinedMedia = combinedMediaRaw.filter((item) => {
    const key = `${item.kind}:${item.mediaId ?? extractManagedMediaIdFromUrl(item.url) ?? item.url}`;
    if (seenMediaKeys.has(key)) return false;
    seenMediaKeys.add(key);
    return true;
  });

  const photos = combinedMedia.filter((item) => item.kind === "photo");
  const videos = combinedMedia.filter((item) => item.kind === "video");
  const audios = combinedMedia.filter((item) => item.kind === "audio");

  const getDownloadHref = (item: { url: string; mediaId?: string }) => {
    const managedId = item.mediaId ?? extractManagedMediaIdFromUrl(item.url);
    if (managedId) {
      return buildManagedMediaUrl(managedId, {
        shareToken: letter.shareToken,
        download: true,
      });
    }
    return item.url;
  };

  const closeLightbox = useCallback(() => {
    setLightboxIndex(null);
    window.requestAnimationFrame(() => {
      lightboxTriggerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (lightboxIndex !== null) {
      lightboxCloseBtnRef.current?.focus();
    }
  }, [lightboxIndex]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (lightboxIndex !== null) {
        if (event.key === "Escape") {
          event.preventDefault();
          closeLightbox();
          return;
        }
        if (event.key === "ArrowLeft" && photos.length > 1) {
          event.preventDefault();
          setLightboxIndex((prev) =>
            prev === null ? null : (prev - 1 + photos.length) % photos.length
          );
          return;
        }
        if (event.key === "ArrowRight" && photos.length > 1) {
          event.preventDefault();
          setLightboxIndex((prev) =>
            prev === null ? null : (prev + 1) % photos.length
          );
          return;
        }
        return;
      }

      if (event.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeLightbox, handleClose, lightboxIndex, photos.length]);

  const sheetStyle = resolveLetterSheetStyle(resolvedTheme);
  const paperStyle =
    LETTER_PAPER_PALETTES[sheetStyle.paperColor] ??
    LETTER_PAPER_PALETTES.ivory;

  const isRevealed = stage === "revealed";
  const isInteractivesStage = stage === "interactives";
  const isEnvelopeVisible =
    stage === "arrival" || stage === "opening" || stage === "emergence";
  const isScrollableStage = isRevealed || isInteractivesStage;
  const isStarryIntro = resolvedTheme.backgroundStyle === "starry-dusk";
  const activeLightboxPhoto =
    lightboxIndex !== null ? photos[lightboxIndex] ?? null : null;

  return (
    <div
      role="region"
      aria-label={copy.regionAria}
      data-stage={stage}
      data-paper-tone={resolvedTheme.paperTone}
      className={`fixed inset-0 z-50 h-dvh w-screen ${
        isScrollableStage
          ? "overflow-y-auto overflow-x-hidden"
          : "overflow-hidden overscroll-none touch-none"
      }`}
    >
      <WatercolorGarden
        bloomExtra={stage === "opening" || stage === "emergence" || isRevealed}
        reducedMotion={reducedMotion}
        backgroundStyle={resolvedTheme.backgroundStyle}
        illustration={resolvedTheme.illustration}
        animationStyle={resolvedTheme.animationStyle}
      />

      {/* Minimal Floating Top Controls */}
      <header className="relative z-30 mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-4 sm:px-6 sm:py-5">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#c8a26b]/35 bg-[#fcf8f3]/85 px-3.5 py-1.5 backdrop-blur-sm">
          <span
            aria-hidden="true"
            className="wax-seal-gradient flex h-5 w-5 items-center justify-center rounded-full text-[#fcf8f3]"
          >
            <Heart className="h-2.5 w-2.5" fill="currentColor" />
          </span>
          <span className="font-display text-sm font-semibold tracking-[0.16em] text-[#2d1f24]">
            EVERLETTER
          </span>
          <span className="hidden text-xs text-[#6f836a] sm:inline">
            · {occasionDisplayName}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <LanguageToggle compact />

          {!isRevealed && (
            <button
              type="button"
              onClick={handleSkipOpening}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3]/90 px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-[#5e4b51] shadow-xs backdrop-blur-sm transition-colors hover:border-[#9b3b54]/50 hover:text-[#2d1f24] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
            >
              {copy.skipOpening}
            </button>
          )}

          <button
            type="button"
            onClick={handleClose}
            aria-label={copy.closeLetterAria}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3]/90 px-3.5 py-2 text-xs font-semibold text-[#2d1f24] shadow-xs backdrop-blur-sm transition-colors hover:border-[#9b3b54]/50 hover:bg-[#f7dfe3]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>{copy.closeBtn}</span>
          </button>
        </div>
      </header>

      {/* Stages unified container so soundtrack stays mounted without audio interruption */}
      <main
        onTouchStart={!isRevealed ? handleTouchRecognized : undefined}
        onPointerDown={!isRevealed ? handleTouchRecognized : undefined}
        className={
          isScrollableStage
            ? "relative z-20 mx-auto max-w-3xl px-4 pb-16 pt-2 sm:px-6 sm:pb-24 sm:pt-4"
            : "relative z-20 flex h-[calc(100dvh-5rem)] flex-col items-center justify-center px-4 pb-10"
        }
      >
        {!isRevealed && stage === "intro" && (
          <div className="text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#8fa189]/40 bg-[#fcf8f3]/85 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#6f836a] backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#c8a26b]" aria-hidden="true" />
              <span>{copy.keepsakeAwaits}</span>
            </p>
            <p
              className={`font-display mt-4 text-2xl italic sm:text-3xl ${
                isStarryIntro ? "text-[#fcf8f3]" : "text-[#4a373e]"
              }`}
            >
              {copy.forRecipient(letter.recipient.replace(/[,:]\s*$/, ""))}
            </p>
          </div>
        )}

        {/* Pre-Opening Interactive Keepsakes Stage (before envelope / letter opens) */}
        {isInteractivesStage && hasInteractives && (
          <section
            aria-label={copy.beforeLetterEyebrow}
            className="mx-auto max-w-2xl rounded-[2rem] border p-6 shadow-2xl sm:p-9"
            style={{
              backgroundColor: paperStyle.bg,
              borderColor: paperStyle.border,
              color: paperStyle.body,
            }}
          >
            <div className="border-b border-[#c8a26b]/25 pb-4 text-center">
              <p
                className="text-xs font-semibold uppercase tracking-[0.2em]"
                style={{ color: paperStyle.muted }}
              >
                {copy.beforeLetterEyebrow}
              </p>
              <h1
                className="font-display mt-2 text-2xl font-semibold sm:text-3xl"
                style={{ color: paperStyle.heading }}
              >
                {copy.beforeLetterTitle}
              </h1>
              <p
                className="mt-1.5 text-sm leading-relaxed"
                style={{ color: paperStyle.muted }}
              >
                {copy.beforeLetterSubtitle}
              </p>
            </div>

            <InteractiveElementsRenderer
              elements={beforeLetterElements}
              theme={resolvedTheme}
              reducedMotion={reducedMotion}
              onInteract={(event) => sendInteraction(event)}
            />

            <div className="mt-7 flex justify-center">
              <button
                type="button"
                onClick={handleProceedToEnvelope}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#9b3b54] px-7 py-3 text-xs font-semibold uppercase tracking-[0.12em] text-[#fcf8f3] shadow-md transition-colors hover:bg-[#7c2b41] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{copy.openLetterEnvelopeBtn}</span>
              </button>
            </div>
          </section>
        )}

        {!isRevealed && isEnvelopeVisible && (
          <EnvelopeOpeningAnimation
            phase={
              stage === "arrival"
                ? "seal-prompt"
                : stage === "opening"
                  ? "flap-open"
                  : "unfold"
            }
            theme={resolvedTheme}
            occasionLabel={occasionDisplayName}
            recipient={letter.recipient}
            body={letter.body}
            reducedMotion={reducedMotion}
            sealAriaLabel={copy.breakSealAria}
            onSealClick={handleSealTrigger}
            statusLine={
              stage === "arrival"
                ? copy.tapSealPrompt
                : stage === "opening"
                  ? copy.unsealingPrompt
                  : copy.unfoldingPrompt
            }
          />
        )}

        {/* Fallback when opening was skipped / reduced-motion: still show interactives before the letter */}
        {isRevealed &&
          hasInteractives &&
          !completedInteractivesBeforeOpening && (
            <section
              aria-label={copy.beforeLetterEyebrow}
              className="mb-6 rounded-[2rem] border p-5 shadow-xl sm:p-8"
              style={{
                backgroundColor: paperStyle.bg,
                borderColor: paperStyle.border,
                color: paperStyle.body,
              }}
            >
              <InteractiveElementsRenderer
                elements={beforeLetterElements}
                theme={resolvedTheme}
                compact
                reducedMotion={reducedMotion}
                onInteract={(event) => sendInteraction(event)}
              />
            </section>
          )}

        {isRevealed && (
          <LetterPaper theme={resolvedTheme} unfoldReveal>
            <LetterContent
              theme={resolvedTheme}
              occasionLabel={occasionDisplayName}
              sentAtLabel={letter.sentAtLabel}
              salutation={letter.recipient}
              body={letter.body}
              asHeading="h1"
            />

              {/* Photo Gallery with Fullscreen Lightbox */}
              {photos.length > 0 && (
                <div className="mt-8 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p
                      className="text-xs font-semibold uppercase tracking-[0.16em]"
                      style={{ color: paperStyle.muted }}
                    >
                      {copy.photoGalleryHeading(photos.length)}
                    </p>
                    <p
                      className="text-[11px]"
                      style={{ color: paperStyle.muted }}
                    >
                      {copy.tapPhotoToExpand}
                    </p>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    {photos.map((photo, idx) => (
                      <figure
                        key={photo.id}
                        className={`overflow-hidden rounded-2xl border p-2.5 shadow-sm ${
                          paperStyle.isDark
                            ? "border-[#dec49a]/30 bg-[#252a40]"
                            : "border-[#c8a26b]/35 bg-[#fcf8f3]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            lightboxTriggerRef.current = e.currentTarget;
                            setLightboxIndex(idx);
                          }}
                          aria-label={copy.viewPhotoAria(photo.caption)}
                          className="group relative block w-full overflow-hidden rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
                        >
                          <img
                            src={photo.url}
                            alt={photo.caption || "Attached letter keepsake photo"}
                            draggable={allowDownloads}
                            onContextMenu={
                              allowDownloads
                                ? undefined
                                : (e) => e.preventDefault()
                            }
                            className="h-52 w-full rounded-xl object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
                          />
                          <span
                            aria-hidden="true"
                            className="absolute bottom-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white opacity-85 transition-opacity group-hover:opacity-100"
                          >
                            <Maximize2 className="h-3.5 w-3.5" />
                          </span>
                        </button>

                        {(photo.caption || allowDownloads) && (
                          <figcaption
                            className="mt-2 flex items-center justify-between gap-2 px-1"
                            style={{ color: paperStyle.muted }}
                          >
                            <span className="truncate font-display text-base italic">
                              {photo.caption ?? ""}
                            </span>
                            {allowDownloads && (
                              <a
                                href={getDownloadHref(photo)}
                                download={photo.fileName || "keepsake-photo"}
                                aria-label={copy.downloadMediaAria(
                                  photo.caption || "photo"
                                )}
                                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full border border-[#c8a26b]/40 px-3 py-1.5 text-[11px] font-semibold not-italic hover:opacity-80"
                              >
                                <Download className="h-3 w-3" aria-hidden="true" />
                                <span>{copy.downloadMediaBtn}</span>
                              </a>
                            )}
                          </figcaption>
                        )}
                      </figure>
                    ))}
                  </div>
                </div>
              )}

              {/* Videos (never autoplayed) */}
              {videos.length > 0 && (
                <div className="mt-8 space-y-4">
                  {videos.map((videoItem) => (
                    <figure
                      key={videoItem.id}
                      className={`overflow-hidden rounded-2xl border p-3 shadow-sm ${
                        paperStyle.isDark
                          ? "border-[#dec49a]/30 bg-[#252a40]"
                          : "border-[#c8a26b]/35 bg-[#fcf8f3]"
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] opacity-80">
                          <Video className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {videoItem.caption || copy.videoMemory}
                          </span>
                        </div>
                        {allowDownloads && (
                          <a
                            href={getDownloadHref(videoItem)}
                            download={videoItem.fileName || "keepsake-video"}
                            aria-label={copy.downloadMediaAria(
                              videoItem.caption || copy.videoMemory
                            )}
                            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full border border-[#c8a26b]/40 px-3 py-1.5 text-[11px] font-semibold hover:opacity-80"
                          >
                            <Download className="h-3 w-3" aria-hidden="true" />
                            <span>{copy.downloadMediaBtn}</span>
                          </a>
                        )}
                      </div>
                      <video
                        controls
                        controlsList={allowDownloads ? undefined : "nodownload"}
                        playsInline
                        preload="metadata"
                        src={videoItem.url}
                        onContextMenu={
                          allowDownloads
                            ? undefined
                            : (e) => e.preventDefault()
                        }
                        className="max-h-80 w-full rounded-xl bg-black/80"
                      />
                    </figure>
                  ))}
                </div>
              )}

              {/* Voice / Audio Recordings (user-initiated playback only) */}
              {audios.length > 0 && (
                <div className="mt-8 space-y-3">
                  {audios.map((audioItem) => (
                    <div
                      key={audioItem.id}
                      className={`rounded-2xl border p-4 ${
                        paperStyle.isDark
                          ? "border-[#dec49a]/30 bg-[#252a40]"
                          : "border-[#c8a26b]/35 bg-[#f6efe6]/85"
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em]">
                          <Mic className="h-3.5 w-3.5 shrink-0 text-[#9b3b54]" aria-hidden="true" />
                          <span className="truncate">
                            {audioItem.caption || copy.voiceRecording}
                          </span>
                        </div>
                        {allowDownloads && (
                          <a
                            href={getDownloadHref(audioItem)}
                            download={audioItem.fileName || "voice-recording"}
                            aria-label={copy.downloadMediaAria(
                              audioItem.caption || copy.voiceRecording
                            )}
                            className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full border border-[#c8a26b]/40 px-3 py-1.5 text-[11px] font-semibold hover:opacity-80"
                          >
                            <Download className="h-3 w-3" aria-hidden="true" />
                            <span>{copy.downloadMediaBtn}</span>
                          </a>
                        )}
                      </div>
                      <audio
                        controls
                        controlsList={allowDownloads ? undefined : "nodownload"}
                        preload="metadata"
                        src={audioItem.url}
                        onContextMenu={
                          allowDownloads
                            ? undefined
                            : (e) => e.preventDefault()
                        }
                        className="w-full"
                      />
                    </div>
                  ))}
                </div>
              )}

              {!allowDownloads &&
                (photos.length > 0 || videos.length > 0 || audios.length > 0) && (
                  <p
                    className="mt-3 text-center text-[11px]"
                    style={{ color: paperStyle.muted }}
                  >
                    {copy.downloadsDisabledNote}
                  </p>
                )}

              {insideLetterElements.length > 0 && (
                <InteractiveElementsRenderer
                  elements={insideLetterElements}
                  theme={resolvedTheme}
                  compact
                  hideHeading
                  reducedMotion={reducedMotion}
                  onInteract={(event) => sendInteraction(event)}
                />
              )}

              <LetterSignature
                theme={resolvedTheme}
                closing={letter.closing}
                sender={letter.sender}
              />
          </LetterPaper>
        )}

        {/* Soundtrack: mounted from intro through opening and reveal so background music never interrupts */}
        {letter.music && (
          <div
            className={
              isRevealed
                ? "mt-6 w-full"
                : stage === "intro"
                  ? "mt-6 flex justify-center"
                  : "mt-4 flex justify-center"
            }
          >
            <LetterMusicPlayer
              key={`letter-music-${replayCounter}`}
              music={letter.music}
              variant={isRevealed ? "card" : "envelope-button"}
              allowAutoplayOnMount
              userGestureSignal={gestureSignal}
              onUserInteract={handleTouchRecognized}
            />
          </div>
        )}

        {/* Subtle post-reading controls */}
        {isRevealed && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            {!reducedMotion && !animationDisabledByTheme && (
              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3]/85 px-5 py-2 text-xs font-semibold text-[#5e4b51] backdrop-blur-sm transition-colors hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.replayOpening}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleClose}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#9b3b54] px-6 py-2 text-xs font-semibold text-[#fcf8f3] shadow-sm transition-colors hover:bg-[#7c2b41]"
            >
              <span>{copy.returnBtn}</span>
            </button>
          </div>
        )}
      </main>

      {/* Fullscreen Photo Gallery Lightbox */}
      {activeLightboxPhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.photoLightboxAria}
          onClick={closeLightbox}
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-black/92 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex w-full max-w-4xl flex-col items-center gap-3"
          >
            <div className="flex w-full items-center justify-between gap-2 text-white">
              <span className="text-xs font-semibold tracking-[0.14em] uppercase opacity-85 tabular-nums">
                {photos.length > 1
                  ? `${lightboxIndex + 1} / ${photos.length}`
                  : activeLightboxPhoto.caption || ""}
              </span>
              <div className="flex items-center gap-2">
                {allowDownloads && (
                  <a
                    href={getDownloadHref(activeLightboxPhoto)}
                    download={activeLightboxPhoto.fileName || "keepsake-photo"}
                    aria-label={copy.downloadMediaAria(
                      activeLightboxPhoto.caption || "photo"
                    )}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.downloadMediaBtn}</span>
                  </a>
                )}
                <button
                  ref={lightboxCloseBtnRef}
                  type="button"
                  onClick={closeLightbox}
                  aria-label={copy.closePhotoAria}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/30 bg-white/10 text-white hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="relative flex w-full items-center justify-center">
              {photos.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex(
                      (lightboxIndex - 1 + photos.length) % photos.length
                    )
                  }
                  aria-label={copy.prevPhotoAria}
                  className="absolute left-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white hover:bg-black/80"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
              )}

              <img
                src={activeLightboxPhoto.url}
                alt={
                  activeLightboxPhoto.caption ||
                  "Attached letter keepsake photo"
                }
                draggable={allowDownloads}
                onContextMenu={
                  allowDownloads ? undefined : (e) => e.preventDefault()
                }
                className="max-h-[75dvh] max-w-full rounded-2xl object-contain shadow-2xl"
              />

              {photos.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex + 1) % photos.length)
                  }
                  aria-label={copy.nextPhotoAria}
                  className="absolute right-2 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white hover:bg-black/80"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              )}
            </div>

            {activeLightboxPhoto.caption && (
              <p className="font-display text-center text-lg italic text-white/90">
                {activeLightboxPhoto.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
