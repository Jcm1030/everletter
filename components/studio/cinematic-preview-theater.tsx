"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Edit3,
  Heart,
  ImageOff,
  Mic,
  RotateCcw,
  Sparkles,
  Video,
  X,
} from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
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
import { getTypographySpec } from "@/lib/experiences/typography";
import { getPreviewCopy, getRecipientCopy } from "@/lib/i18n-copy";
import type { LetterPresentation } from "@/lib/letters/types";
import { getOccasionNameBySlugOrName } from "@/lib/occasions";

export interface PreviewSceneDefinition {
  index: number;
  id: string;
  label: string;
  announcement: string;
}

export const PREVIEW_SCENES: PreviewSceneDefinition[] = [
  {
    index: 0,
    id: "intro",
    label: "Introduction",
    announcement: "Preview introduction ready. Tap Begin Preview to start.",
  },
  {
    index: 1,
    id: "stage_1_interactive",
    label: "Interactive Moments",
    announcement:
      "Scene 1 of 8: Explore interactive keepsakes before opening the letter.",
  },
  {
    index: 2,
    id: "stage_2_bloom",
    label: "Envelope Arrival",
    announcement: "Scene 2 of 8: Watercolor flowers bloom and the envelope appears.",
  },
  {
    index: 3,
    id: "stage_3_seal_prompt",
    label: "Break Wax Seal",
    announcement: "Scene 3 of 8: Tap the envelope or wax seal to open.",
  },
  {
    index: 4,
    id: "stage_4_open",
    label: "Envelope Opens",
    announcement: "Scene 4 of 8: The wax seal dissolves and the envelope opens.",
  },
  {
    index: 5,
    id: "stage_5_emerge",
    label: "Letter Emerges",
    announcement: "Scene 5 of 8: Your letter paper emerges from inside the envelope.",
  },
  {
    index: 6,
    id: "stage_6_content",
    label: "Read Letter",
    announcement: "Scene 6 of 8: The full letter content is revealed.",
  },
  {
    index: 7,
    id: "stage_7_media",
    label: "Media & Music",
    announcement: "Scene 7 of 8: Test attached photos, video, audio, and music.",
  },
  {
    index: 8,
    id: "stage_8_closing",
    label: "Closing Scene",
    announcement: "Scene 8 of 8: Closing scene of your recipient experience.",
  },
];

function PreviewPhotoCard({
  url,
  caption,
  isDark,
  mutedColor,
  onInspect,
  loadFailedLabel,
  viewPhotoAria,
  allowDownloads,
}: {
  url: string;
  caption?: string;
  isDark: boolean;
  mutedColor: string;
  onInspect: () => void;
  loadFailedLabel: string;
  viewPhotoAria: string;
  allowDownloads: boolean;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <figure
      className={`overflow-hidden rounded-2xl border p-2.5 ${
        isDark
          ? "border-[#dec49a]/30 bg-[#252a40]"
          : "border-[#c8a26b]/35 bg-[#fcf8f3]"
      }`}
    >
      {failed ? (
        <div
          className={`flex h-48 w-full flex-col items-center justify-center rounded-xl border border-dashed px-4 text-center text-xs ${
            isDark
              ? "border-[#dec49a]/30 bg-[#1c2033] text-[#cbb9d0]"
              : "border-[#c8a26b]/35 bg-[#f6efe6] text-[#5e4b51]"
          }`}
        >
          <ImageOff className="h-5 w-5 opacity-70" aria-hidden="true" />
          <span className="mt-2 font-medium">{loadFailedLabel}</span>
          {caption && <span className="mt-1 opacity-75">{caption}</span>}
        </div>
      ) : (
        <button
          type="button"
          onClick={onInspect}
          aria-label={viewPhotoAria}
          className="group block w-full overflow-hidden rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
        >
          <img
            src={url}
            alt={caption || "Letter photo attachment"}
            referrerPolicy="no-referrer"
            draggable={allowDownloads}
            onContextMenu={
              allowDownloads ? undefined : (e) => e.preventDefault()
            }
            onError={() => setFailed(true)}
            className="h-48 w-full rounded-xl object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
          />
        </button>
      )}
      {caption && (
        <figcaption
          className="mt-2 px-1 text-center font-display text-base italic"
          style={{ color: mutedColor }}
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export interface CinematicPreviewTheaterProps {
  letter: LetterPresentation;
  letterTitle?: string;
  onExitPreview: () => void;
  onBackToEdit: () => void;
}

export function CinematicPreviewTheater({
  letter,
  letterTitle,
  onExitPreview,
  onBackToEdit,
}: CinematicPreviewTheaterProps) {
  const { locale } = useLocale();
  const copy = getPreviewCopy(locale);
  const recCopy = getRecipientCopy(locale);
  const occasionDisplayName = getOccasionNameBySlugOrName(
    letter.occasionName,
    locale
  );

  const [sceneIndex, setSceneIndex] = useState(0);
  const [replayCounter, setReplayCounter] = useState(0);
  const [musicGestureSignal, setMusicGestureSignal] = useState(0);
  const [testedIds, setTestedIds] = useState<string[]>([]);
  const [inspectedPhoto, setInspectedPhoto] = useState<{
    url: string;
    caption?: string;
  } | null>(null);

  const resolvedTheme: ExperienceTheme = {
    ...DEFAULT_EXPERIENCE_THEME,
    ...(letter.theme ?? {}),
    paperTone: letter.theme?.paperTone ?? letter.paperTone ?? "ivory",
  };

  const [reducedMotion, setReducedMotion] = useState(
    resolvedTheme.animationStyle === "none"
  );

  // Respect system prefers-reduced-motion while still letting creators step through all scenes cleanly
  useEffect(() => {
    if (resolvedTheme.animationStyle === "none") {
      setReducedMotion(true);
      return;
    }

    const mediaQuery =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    if (mediaQuery?.matches) {
      setReducedMotion(true);
    }

    const handleChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches || resolvedTheme.animationStyle === "none");
    };

    mediaQuery?.addEventListener?.("change", handleChange);
    return () => {
      mediaQuery?.removeEventListener?.("change", handleChange);
    };
  }, [resolvedTheme.animationStyle]);

  // Lock background page scroll while full-screen preview theater is active
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const allInteractive = letter.interactiveElements ?? [];
  const beforeInteractiveCount = allInteractive.filter(
    (item) =>
      !(item.type === "blooming_flower" && item.placement === "inside-letter")
  ).length;
  const activeSceneCount =
    beforeInteractiveCount > 0 ? copy.scenes.length : copy.scenes.length - 1;
  const maxSceneIndex = Math.max(0, activeSceneCount - 1);

  const goNext = useCallback(() => {
    setSceneIndex((prev) => Math.min(maxSceneIndex, prev + 1));
  }, [maxSceneIndex]);

  const goBack = useCallback(() => {
    setInspectedPhoto(null);
    setSceneIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleReplay = useCallback(() => {
    setInspectedPhoto(null);
    setTestedIds([]);
    setMusicGestureSignal(0);
    setReplayCounter((prev) => prev + 1);
    setSceneIndex(0);
  }, []);

  // Keyboard support: Escape closes lightbox or preview; ArrowRight/ArrowLeft steps scenes when not typing
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (inspectedPhoto) {
          setInspectedPhoto(null);
        } else {
          onExitPreview();
        }
        return;
      }

      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
        return;
      }

      if (event.key === "ArrowRight") {
        goNext();
      } else if (event.key === "ArrowLeft") {
        goBack();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goBack, goNext, inspectedPhoto, onExitPreview]);

  // Simulated isolated interaction recorder (never persists, notifies, or emits analytics)
  const handleSimulatedInteract = useCallback(
    (payload: ElementInteractionPayload) => {
      setTestedIds((prev) =>
        prev.includes(payload.elementId) ? prev : [...prev, payload.elementId]
      );
    },
    []
  );

  const sheetStyle = resolveLetterSheetStyle(resolvedTheme);
  const paperStyle =
    LETTER_PAPER_PALETTES[sheetStyle.paperColor] ??
    LETTER_PAPER_PALETTES.ivory;
  const typographyStyle = getTypographySpec(resolvedTheme.typography);

  const isStarryIntro = resolvedTheme.backgroundStyle === "starry-dusk";
  const recipientClean = letter.recipient.replace(/[,:]\s*$/, "").trim();
  const displayIntroTitle =
    letterTitle?.trim() ||
    (recipientClean
      ? copy.introTitleFallback(recipientClean)
      : copy.introFallbackDefault);

  const allowDownloads = letter.allowMediaDownloads !== false;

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
  const interactiveElements = letter.interactiveElements ?? [];
  const beforeLetterElements = interactiveElements.filter(
    (item) =>
      !(item.type === "blooming_flower" && item.placement === "inside-letter")
  );
  const insideLetterElements = interactiveElements.filter(
    (item) =>
      item.type === "blooming_flower" && item.placement === "inside-letter"
  );
  const hasInteractives = beforeLetterElements.length > 0;

  const scenes = hasInteractives
    ? copy.scenes
    : copy.scenes
        .filter((scene) => scene.id !== "stage_1_interactive")
        .map((scene, idx) => {
          if (scene.id === "stage_2_bloom") return { ...scene, id: "stage_1_bloom", index: idx };
          if (scene.id === "stage_3_seal_prompt")
            return { ...scene, id: "stage_2_seal_prompt", index: idx };
          if (scene.id === "stage_4_open") return { ...scene, id: "stage_3_open", index: idx };
          if (scene.id === "stage_5_emerge") return { ...scene, id: "stage_4_emerge", index: idx };
          if (scene.id === "stage_6_content") return { ...scene, id: "stage_5_content", index: idx };
          return { ...scene, index: idx };
        });

  const totalStepCount = scenes.length - 1;
  const currentScene = scenes[sceneIndex] ?? scenes[0];
  const progressPercent = Math.round(
    (sceneIndex / Math.max(1, totalStepCount)) * 100
  );

  const envelopePhase =
    currentScene.id === "stage_2_bloom" || currentScene.id === "stage_1_bloom"
      ? "arrival"
      : currentScene.id === "stage_3_seal_prompt" ||
          currentScene.id === "stage_2_seal_prompt"
        ? "seal-prompt"
        : currentScene.id === "stage_4_open" || currentScene.id === "stage_3_open"
          ? "flap-open"
          : currentScene.id === "stage_5_emerge" ||
              currentScene.id === "stage_4_emerge"
            ? "emerge"
            : null;

  const isIntroScene = currentScene.id === "intro";
  const isInteractiveScene = currentScene.id === "stage_1_interactive";
  const isEnvelopeScene = envelopePhase !== null;
  const isContentScene =
    currentScene.id === "stage_6_content" ||
    currentScene.id === "stage_5_content";
  const isMediaScene = currentScene.id === "stage_7_media";
  const isClosingScene = currentScene.id === "stage_8_closing";

  const lockStageScroll = isIntroScene || isEnvelopeScene;

  const primaryCtaLabel = isIntroScene
    ? copy.beginPreview
    : envelopePhase === "seal-prompt"
      ? copy.openSeal
      : envelopePhase === "emerge"
        ? copy.unfoldLetter
        : isClosingScene
          ? copy.finishPreview
          : copy.continueBtn;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.dialogAria}
      data-preview-scene={currentScene.id}
      data-preview-step={sceneIndex}
      className="fixed inset-0 z-[70] flex h-dvh w-screen flex-col overflow-hidden"
    >
      {/* Background Garden / Atmosphere synced with Draft Theme */}
      <WatercolorGarden
        bloomExtra={sceneIndex >= 1}
        reducedMotion={reducedMotion}
        backgroundStyle={resolvedTheme.backgroundStyle}
        illustration={resolvedTheme.illustration}
        animationStyle={resolvedTheme.animationStyle}
      />

      {/* Screen-reader live announcement */}
      <div className="sr-only" aria-live="polite">
        {currentScene.announcement}
      </div>

      {/* Top Navigation & Progress Header (Compact single-row bar) */}
      <header className="relative z-30 shrink-0 border-b border-[#c8a26b]/25 bg-[#fcf8f3]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="font-display whitespace-nowrap text-sm font-semibold tracking-[0.16em] text-[#2d1f24]">
              EVERLETTER
            </span>
            <span className="hidden text-xs text-[#856f76] sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden truncate text-xs font-medium text-[#5e4b51] tabular-nums sm:inline">
              {sceneIndex === 0
                ? copy.interactivePreview
                : copy.sceneOfTotal(sceneIndex, totalStepCount, currentScene.label)}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[#c8a26b]/40 bg-white/85 px-3.5 py-2 text-xs font-semibold text-[#5e4b51] transition-colors hover:border-[#9b3b54]/45 hover:text-[#2d1f24] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{copy.replay}</span>
            </button>

            <button
              type="button"
              onClick={onBackToEdit}
              className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[#c8a26b]/40 bg-white/85 px-3.5 py-2 text-xs font-semibold text-[#7c2b41] transition-colors hover:border-[#9b3b54]/50 hover:bg-[#fdf3f4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.backToEdit}</span>
            </button>

            <button
              type="button"
              onClick={onExitPreview}
              aria-label={copy.exitPreview}
              className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-3.5 py-2 text-xs font-semibold text-[#2d1f24] transition-colors hover:border-[#9b3b54]/50 hover:bg-[#f7dfe3]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{copy.exitPreview}</span>
            </button>
          </div>
        </div>

        {/* Hairline Progress Indicator */}
        <div
          role="progressbar"
          aria-label={copy.progressAria}
          aria-valuenow={sceneIndex}
          aria-valuemin={0}
          aria-valuemax={totalStepCount}
          className="h-1 w-full bg-[#e8d9cb]/50"
        >
          <div
            className="h-full bg-gradient-to-r from-[#b8536b] via-[#9b3b54] to-[#c8a26b] transition-all duration-300 motion-reduce:transition-none"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Main Theater Viewport */}
      <main
        onTouchStart={() => setMusicGestureSignal((prev) => prev + 1)}
        onPointerDown={() => setMusicGestureSignal((prev) => prev + 1)}
        className={`relative z-20 flex-1 min-h-0 px-4 py-6 sm:px-6 ${
          lockStageScroll
            ? "flex flex-col items-center justify-center overflow-hidden touch-none overscroll-none"
            : "overflow-y-auto overscroll-contain"
        }`}
      >
        {/* SCENE 0: INTRODUCTION */}
        {isIntroScene && (
          <div className="mx-auto max-w-xl text-center">
            <p
              className={`text-xs font-semibold uppercase tracking-[0.2em] ${
                isStarryIntro ? "text-[#dec49a]" : "text-[#6f836a]"
              }`}
            >
              {copy.simNotice}
            </p>
            <h1
              className={`font-display mt-4 text-4xl font-semibold leading-tight text-balance sm:text-5xl ${
                isStarryIntro ? "text-[#fcf8f3]" : "text-[#2d1f24]"
              }`}
            >
              {displayIntroTitle}
            </h1>
            <p
              className={`mt-3 text-sm leading-relaxed sm:text-base ${
                isStarryIntro ? "text-[#e5d8eb]" : "text-[#5e4b51]"
              }`}
            >
              {copy.introSubtitle(occasionDisplayName.toLowerCase())}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={goNext}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#9b3b54] px-7 py-3 text-sm font-semibold text-[#fcf8f3] shadow-lg transition-colors hover:bg-[#7c2b41] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#dec49a]"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{copy.beginPreview}</span>
              </button>
            </div>
          </div>
        )}

        {/* PRE-OPENING: INTERACTIVE ELEMENTS TESTING (BEFORE ENVELOPE & LETTER OPENING) */}
        {isInteractiveScene && (
          <div className="mx-auto max-w-3xl pb-6">
            <section
              aria-label={copy.simElementsTitle}
              className="rounded-[2rem] border p-6 shadow-2xl sm:p-9"
              style={{
                backgroundColor: paperStyle.bg,
                borderColor: paperStyle.border,
                color: paperStyle.body,
              }}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#c8a26b]/25 pb-4">
                <div>
                  <p
                    className="text-xs font-semibold uppercase tracking-[0.18em]"
                    style={{ color: paperStyle.muted }}
                  >
                    {copy.simElementsEyebrow}
                  </p>
                  <h2
                    className={`${typographyStyle.headingClass} mt-1 text-2xl font-semibold sm:text-3xl`}
                    style={{ color: paperStyle.heading }}
                  >
                    {copy.simElementsTitle}
                  </h2>
                </div>

                {beforeLetterElements.length > 0 && (
                  <span
                    className="text-xs font-medium tabular-nums"
                    style={{ color: paperStyle.muted }}
                  >
                    {copy.testedCount(testedIds.length, interactiveElements.length)}
                  </span>
                )}
              </div>

              {beforeLetterElements.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-[#c8a26b]/40 p-6 text-center">
                  <p className="font-display text-xl font-semibold">
                    {copy.noElementsTitle}
                  </p>
                  <p
                    className="mt-2 text-sm leading-relaxed"
                    style={{ color: paperStyle.muted }}
                  >
                    {copy.noElementsDesc}
                  </p>
                  <button
                    type="button"
                    onClick={onBackToEdit}
                    className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#c8a26b]/45 px-5 py-2 text-xs font-semibold hover:opacity-85"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.addElementsInEditor}</span>
                  </button>
                </div>
              ) : (
                <InteractiveElementsRenderer
                  key={`preview-elements-${replayCounter}`}
                  elements={beforeLetterElements}
                  theme={resolvedTheme}
                  reducedMotion={reducedMotion}
                  isPreviewMode
                  onInteract={handleSimulatedInteract}
                />
              )}
            </section>
          </div>
        )}

        {/* ENVELOPE & EMERGENCE SEQUENCE */}
        {isEnvelopeScene && envelopePhase && (
          <div className="w-full max-w-md text-center">
            <EnvelopeOpeningAnimation
              phase={envelopePhase}
              theme={resolvedTheme}
              occasionLabel={occasionDisplayName}
              recipient={letter.recipient}
              body={letter.body}
              reducedMotion={reducedMotion}
              sealAriaLabel={copy.tapEnvelopeAria}
              onSealClick={() => {
                setMusicGestureSignal((prev) => prev + 1);
                if (envelopePhase === "arrival" || envelopePhase === "seal-prompt") {
                  goNext();
                }
              }}
              statusLine={
                envelopePhase === "arrival"
                  ? copy.envelopeAddressed(recipientClean)
                  : envelopePhase === "seal-prompt"
                    ? copy.tapSealOrContinue
                    : envelopePhase === "flap-open"
                      ? copy.sealDissolved
                      : copy.letterRising
              }
            />
          </div>
        )}

        {/* FULL LETTER CONTENT */}
        {isContentScene && (
          <div className="mx-auto max-w-3xl pb-6">
            <LetterPaper
              theme={resolvedTheme}
              ariaLabel="Letter content preview"
              unfoldReveal
            >
              <LetterContent
                theme={resolvedTheme}
                occasionLabel={occasionDisplayName}
                sentAtLabel={letter.sentAtLabel}
                salutation={letter.recipient}
                body={letter.body}
                asHeading="h2"
              />
              {insideLetterElements.length > 0 && (
                <InteractiveElementsRenderer
                  key={`preview-inside-elements-${replayCounter}`}
                  elements={insideLetterElements}
                  theme={resolvedTheme}
                  compact
                  hideHeading
                  reducedMotion={reducedMotion}
                  isPreviewMode
                  onInteract={handleSimulatedInteract}
                />
              )}
              <LetterSignature
                theme={resolvedTheme}
                closing={letter.closing}
                sender={letter.sender}
              />
            </LetterPaper>
          </div>
        )}

        {/* MEDIA & SOUNDTRACK TESTING */}
        {isMediaScene && (
          <div className="mx-auto max-w-3xl pb-6">
            <section
              aria-label={copy.simMediaTitle}
              className="rounded-[2rem] border p-6 shadow-2xl sm:p-9 space-y-6"
              style={{
                backgroundColor: paperStyle.bg,
                borderColor: paperStyle.border,
                color: paperStyle.body,
              }}
            >
              <div className="border-b border-[#c8a26b]/25 pb-4">
                <p
                  className="text-xs font-semibold uppercase tracking-[0.18em]"
                  style={{ color: paperStyle.muted }}
                >
                  {copy.simMediaEyebrow}
                </p>
                <h2
                  className={`${typographyStyle.headingClass} mt-1 text-2xl font-semibold sm:text-3xl`}
                  style={{ color: paperStyle.heading }}
                >
                  {copy.simMediaTitle}
                </h2>
              </div>

              {photos.length === 0 &&
              videos.length === 0 &&
              audios.length === 0 &&
              !letter.music ? (
                <div className="rounded-2xl border border-dashed border-[#c8a26b]/40 p-6 text-center">
                  <p className="font-display text-xl font-semibold">
                    {copy.noMediaTitle}
                  </p>
                  <p
                    className="mt-2 text-sm leading-relaxed"
                    style={{ color: paperStyle.muted }}
                  >
                    {copy.noMediaDesc}
                  </p>
                  <button
                    type="button"
                    onClick={onBackToEdit}
                    className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#c8a26b]/45 px-5 py-2 text-xs font-semibold hover:opacity-85"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.returnToEditor}</span>
                  </button>
                </div>
              ) : (
                <>
                  {photos.length > 0 && (
                    <div>
                      <p
                        className="mb-3 text-xs font-semibold uppercase tracking-[0.16em]"
                        style={{ color: paperStyle.muted }}
                      >
                        {copy.photoGallery(photos.length)}
                      </p>
                      <div className="grid gap-4 sm:grid-cols-2">
                        {photos.map((photo) => (
                          <PreviewPhotoCard
                            key={photo.id}
                            url={photo.url}
                            caption={photo.caption}
                            isDark={paperStyle.isDark}
                            mutedColor={paperStyle.muted}
                            loadFailedLabel={copy.photoLoadFailed}
                            viewPhotoAria={copy.viewPhotoAria(photo.caption)}
                            allowDownloads={allowDownloads}
                            onInspect={() =>
                              setInspectedPhoto({
                                url: photo.url,
                                caption: photo.caption,
                              })
                            }
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {videos.length > 0 && (
                    <div className="space-y-4">
                      {videos.map((videoItem) => (
                        <figure
                          key={videoItem.id}
                          className={`overflow-hidden rounded-2xl border p-3 ${
                            paperStyle.isDark
                              ? "border-[#dec49a]/30 bg-[#252a40]"
                              : "border-[#c8a26b]/35 bg-[#fcf8f3]"
                          }`}
                        >
                          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] opacity-80">
                            <Video className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{videoItem.caption || recCopy.videoMemory}</span>
                          </div>
                          <video
                            controls
                            controlsList={allowDownloads ? undefined : "nodownload"}
                            playsInline
                            preload="metadata"
                            src={videoItem.url}
                            onContextMenu={
                              allowDownloads ? undefined : (e) => e.preventDefault()
                            }
                            className="max-h-80 w-full rounded-xl bg-black/80"
                          />
                        </figure>
                      ))}
                    </div>
                  )}

                  {audios.length > 0 && (
                    <div className="space-y-3">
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
                            <span>{audioItem.caption || recCopy.voiceRecording}</span>
                          </div>
                          <audio
                            controls
                            controlsList={allowDownloads ? undefined : "nodownload"}
                            preload="metadata"
                            src={audioItem.url}
                            onContextMenu={
                              allowDownloads ? undefined : (e) => e.preventDefault()
                            }
                            className="w-full"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}

        {/* CLOSING SCENE */}
        {isClosingScene && (
          <div className="mx-auto max-w-2xl pb-6 pt-4">
            <section
              aria-label={copy.endOfPreview}
              className="rounded-[2rem] border p-7 text-center shadow-2xl sm:p-12"
              style={{
                backgroundColor: paperStyle.bg,
                borderColor: paperStyle.border,
                color: paperStyle.body,
              }}
            >
              <span
                aria-hidden="true"
                className="wax-seal-gradient mx-auto flex h-14 w-14 items-center justify-center rounded-full text-[#fcf8f3]"
              >
                <Heart className="h-6 w-6" fill="currentColor" />
              </span>

              <p
                className="mt-5 text-xs font-semibold uppercase tracking-[0.2em]"
                style={{ color: paperStyle.muted }}
              >
                {copy.endOfPreview}
              </p>

              <h2
                className={`${typographyStyle.headingClass} mt-3 text-3xl font-semibold text-balance sm:text-4xl`}
                style={{ color: paperStyle.heading }}
              >
                {letter.closing} {letter.sender}
              </h2>

              <p
                className="mx-auto mt-3 max-w-md text-sm leading-relaxed"
                style={{ color: paperStyle.muted }}
              >
                {copy.closingSummary(
                  recipientClean,
                  interactiveElements.length,
                  combinedMedia.length + (letter.music ? 1 : 0)
                )}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleReplay}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#c8a26b]/45 px-5 py-2.5 text-xs font-semibold transition-opacity hover:opacity-85"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.replayBeginning}</span>
                </button>

                <button
                  type="button"
                  onClick={onBackToEdit}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#c8a26b]/45 px-5 py-2.5 text-xs font-semibold transition-opacity hover:opacity-85"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.backToEdit}</span>
                </button>

                <button
                  type="button"
                  onClick={onExitPreview}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#9b3b54] px-6 py-2.5 text-xs font-semibold text-[#fcf8f3] transition-colors hover:bg-[#7c2b41]"
                >
                  <span>{copy.exitPreview}</span>
                </button>
              </div>
            </section>
          </div>
        )}

        {/* Persistent Background Soundtrack across all preview scenes (before & after opening) */}
        {letter.music && (
          <div
            className={
              isMediaScene
                ? "mx-auto mt-5 max-w-3xl pb-6"
                : isIntroScene
                  ? "mt-6 flex justify-center"
                  : "mx-auto mt-4 flex max-w-3xl justify-center pb-2"
            }
          >
            <LetterMusicPlayer
              key={`preview-music-${replayCounter}`}
              music={letter.music}
              variant={isMediaScene ? "card" : "envelope-button"}
              allowAutoplayOnMount
              userGestureSignal={musicGestureSignal}
              onUserInteract={() => setMusicGestureSignal((prev) => prev + 1)}
            />
          </div>
        )}
      </main>

      {/* Photo Lightbox Overlay inside Preview */}
      {inspectedPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.inspectPhotoAria}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div className="relative max-h-[90dvh] w-full max-w-2xl overflow-hidden rounded-3xl bg-[#fcf8f3] p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="truncate font-display text-lg font-semibold text-[#2d1f24]">
                {inspectedPhoto.caption || copy.photoPreviewTitle}
              </p>
              <button
                type="button"
                onClick={() => setInspectedPhoto(null)}
                aria-label={copy.closePhotoAria}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#c8a26b]/40 text-[#2d1f24] hover:bg-[#f7dfe3]/50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <img
              src={inspectedPhoto.url}
              alt={inspectedPhoto.caption || copy.photoPreviewTitle}
              referrerPolicy="no-referrer"
              draggable={allowDownloads}
              onContextMenu={
                allowDownloads ? undefined : (e) => e.preventDefault()
              }
              className="max-h-[70dvh] w-full rounded-2xl object-contain"
            />
          </div>
        </div>
      )}

      {/* Compact Unobtrusive Thumb-Zone Scene Controls (Scenes 1–8) */}
      {sceneIndex >= 1 && (
        <footer className="relative z-30 shrink-0 border-t border-[#c8a26b]/25 bg-[#fcf8f3]/90 px-4 py-2.5 backdrop-blur-md sm:px-6">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <button
              type="button"
              onClick={goBack}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#c8a26b]/45 bg-white px-4 py-2 text-xs font-semibold text-[#2d1f24] transition-colors hover:border-[#9b3b54]/50"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{copy.previousScene}</span>
            </button>

            <p className="hidden text-xs font-medium text-[#5e4b51] tabular-nums sm:block">
              {copy.sceneFootLabel(currentScene.label, sceneIndex, totalStepCount)}
            </p>

            {sceneIndex < totalStepCount ? (
              <button
                type="button"
                onClick={goNext}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#9b3b54] px-5 py-2 text-xs font-semibold text-[#fcf8f3] transition-colors hover:bg-[#7c2b41] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
              >
                <span>{primaryCtaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onExitPreview}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#9b3b54] px-5 py-2 text-xs font-semibold text-[#fcf8f3] transition-colors hover:bg-[#7c2b41] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
              >
                <span>{primaryCtaLabel}</span>
              </button>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}
