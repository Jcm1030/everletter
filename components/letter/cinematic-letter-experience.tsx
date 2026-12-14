"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Heart, Mic, RotateCcw, Sparkles, Video, X } from "lucide-react";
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
  const [hasUserInteracted, setHasUserInteracted] = useState(false);
  const [completedInteractivesBeforeOpening, setCompletedInteractivesBeforeOpening] =
    useState(false);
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
      if (!letter.trackInteractions) {
        return;
      }

      onRecordInteraction?.(payload);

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
    [letter.shareToken, letter.trackInteractions, onRecordInteraction]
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
      timer = setTimeout(() => setStage("opening"), 1650);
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
  }, [hasInteractives, markOpened, reducedMotion, stage]);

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
    setHasUserInteracted(true);
  }, []);

  const handleProceedToEnvelope = useCallback(() => {
    setHasUserInteracted(true);
    setCompletedInteractivesBeforeOpening(true);
    setStage("arrival");
  }, []);

  const handleSkipOpening = useCallback(() => {
    setHasUserInteracted(true);
    setStage("revealed");
    markOpened();
  }, [markOpened]);

  const handleSealTrigger = useCallback(() => {
    setHasUserInteracted(true);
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
    setHasUserInteracted(false);
    setCompletedInteractivesBeforeOpening(false);
    setReplayCounter((prev) => prev + 1);
    setIsReplay(true);
    setStage("intro");
  }, [animationDisabledByTheme, reducedMotion]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClose]);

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

  const combinedMedia = [
    ...(letter.photos ?? []).map((photo) => ({
      id: photo.id,
      kind: "photo" as const,
      url: photo.url,
      caption: photo.caption,
    })),
    ...(letter.mediaItems ?? []),
  ].filter((item) => isSafeStudioMediaUrl(item.url, true));

  const photos = combinedMedia.filter((item) => item.kind === "photo");
  const videos = combinedMedia.filter((item) => item.kind === "video");
  const audios = combinedMedia.filter((item) => item.kind === "audio");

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

              {/* Photos */}
              {photos.length > 0 && (
                <div className="mt-8 grid gap-5 sm:grid-cols-2">
                  {photos.map((photo) => (
                    <figure
                      key={photo.id}
                      className={`overflow-hidden rounded-2xl border p-2.5 shadow-sm ${
                        paperStyle.isDark
                          ? "border-[#dec49a]/30 bg-[#252a40]"
                          : "border-[#c8a26b]/35 bg-[#fcf8f3]"
                      }`}
                    >
                      <img
                        src={photo.url}
                        alt={photo.caption || "Attached letter keepsake photo"}
                        className="h-52 w-full rounded-xl object-cover"
                      />
                      {photo.caption && (
                        <figcaption
                          className="mt-2 px-1 text-center font-display text-base italic"
                          style={{ color: paperStyle.muted }}
                        >
                          {photo.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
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
                      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] opacity-80">
                        <Video className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{videoItem.caption || copy.videoMemory}</span>
                      </div>
                      <video
                        controls
                        playsInline
                        preload="metadata"
                        src={videoItem.url}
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
                      <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em]">
                        <Mic className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
                        <span>{audioItem.caption || copy.voiceRecording}</span>
                      </div>
                      <audio
                        controls
                        preload="metadata"
                        src={audioItem.url}
                        className="w-full"
                      />
                    </div>
                  ))}
                </div>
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

        {/* Soundtrack: compact button during pre-opening & envelope, expanding smoothly once revealed */}
        {letter.music && (isInteractivesStage || isEnvelopeVisible || isRevealed) && (
          <div className={isRevealed ? "mt-6 w-full" : "mt-4 flex justify-center"}>
            <LetterMusicPlayer
              key={`letter-music-${replayCounter}`}
              music={letter.music}
              variant={isRevealed ? "card" : "envelope-button"}
              allowAutoplayOnMount={hasUserInteracted}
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
    </div>
  );
}
