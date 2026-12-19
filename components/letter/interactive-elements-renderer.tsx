"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Compass,
  ExternalLink,
  Gift,
  HelpCircle,
  LockOpen,
  MailOpen,
  RotateCw,
  Sparkles,
} from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
import { TapToBloomRose } from "@/components/letter/tap-to-bloom-rose";
import type {
  ExperienceAccentColor,
  ExperienceTheme,
  InteractiveElement,
  InteractiveElementType,
  TreasureHuntElement,
} from "@/lib/experiences/types";
import { getRecipientCopy, type RecipientCopy } from "@/lib/i18n-copy";
import { isSafeMediaUrl } from "@/lib/letters/types";

export interface ElementInteractionPayload {
  elementId: string;
  elementType: InteractiveElementType;
  interactionKind: string;
  responseText?: string;
}

interface InteractiveElementsRendererProps {
  elements: InteractiveElement[];
  theme: ExperienceTheme;
  onInteract?: (event: ElementInteractionPayload) => void;
  compact?: boolean;
  isPreviewMode?: boolean;
  reducedMotion?: boolean;
  hideHeading?: boolean;
}

const ACCENT_TOKENS: Record<
  ExperienceAccentColor,
  {
    primaryBg: string;
    primaryHover: string;
    primaryText: string;
    borderSoft: string;
    badgeBg: string;
    badgeText: string;
    accentText: string;
  }
> = {
  rose: {
    primaryBg: "#9b3b54",
    primaryHover: "#7c2b41",
    primaryText: "#fcf8f3",
    borderSoft: "rgba(184, 83, 107, 0.35)",
    badgeBg: "rgba(247, 223, 227, 0.68)",
    badgeText: "#7c2b41",
    accentText: "#9b3b54",
  },
  champagne: {
    primaryBg: "#a8824c",
    primaryHover: "#8d6a38",
    primaryText: "#fcf8f3",
    borderSoft: "rgba(200, 162, 107, 0.48)",
    badgeBg: "rgba(222, 196, 154, 0.3)",
    badgeText: "#7c5c2e",
    accentText: "#a8824c",
  },
  sage: {
    primaryBg: "#5d7258",
    primaryHover: "#485a44",
    primaryText: "#fcf8f3",
    borderSoft: "rgba(111, 131, 106, 0.42)",
    badgeBg: "rgba(188, 200, 181, 0.36)",
    badgeText: "#3f503c",
    accentText: "#5d7258",
  },
  plum: {
    primaryBg: "#6b3e5b",
    primaryHover: "#522d45",
    primaryText: "#fcf8f3",
    borderSoft: "rgba(107, 62, 91, 0.38)",
    badgeBg: "rgba(232, 214, 226, 0.52)",
    badgeText: "#522d45",
    accentText: "#6b3e5b",
  },
};

function TreasureHuntCard({
  element,
  isDark,
  accent,
  copy,
  onInteract,
}: {
  element: TreasureHuntElement;
  isDark: boolean;
  accent: (typeof ACCENT_TOKENS)[ExperienceAccentColor];
  copy: RecipientCopy;
  onInteract?: (event: ElementInteractionPayload) => void;
}) {
  const [unlockedCount, setUnlockedCount] = useState(0);
  const [guesses, setGuesses] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const totalClues = element.clues.length;
  const completed = unlockedCount >= totalClues;
  const activeClue = element.clues[Math.min(unlockedCount, totalClues - 1)];

  const unlockNext = (clueId: string, usedHintReveal: boolean) => {
    const nextCount = Math.min(totalClues, unlockedCount + 1);
    setUnlockedCount(nextCount);
    setFeedback(null);
    onInteract?.({
      elementId: element.id,
      elementType: "treasure_hunt",
      interactionKind:
        nextCount >= totalClues ? "treasure_completed" : "clue_unlocked",
      responseText: usedHintReveal
        ? `Revealed clue ${unlockedCount + 1}`
        : `Solved clue ${clueId}`,
    });
  };

  const handleCheckClue = () => {
    if (!activeClue || completed) {
      return;
    }
    const attempt = (guesses[activeClue.id] ?? "").trim().toLowerCase();
    const expected = activeClue.answer.trim().toLowerCase();
    if (!attempt) {
      setFeedback(copy.emptyGuessFeedback);
      return;
    }
    if (attempt === expected || expected.includes(attempt) && attempt.length >= 3) {
      unlockNext(activeClue.id, false);
    } else {
      setFeedback(copy.wrongGuessFeedback);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span
          className={`font-medium ${isDark ? "text-[#dec49a]" : "text-[#6f836a]"}`}
        >
          {copy.treasureProgress(unlockedCount, totalClues)}
        </span>
      </div>

      {element.clues.slice(0, unlockedCount).map((clue, idx) => (
        <div
          key={clue.id}
          className={`rounded-xl border p-3 text-sm ${
            isDark
              ? "border-[#dec49a]/25 bg-[#252a40] text-[#f6efe6]"
              : "border-[#8fa189]/35 bg-[#f1f5ef]/75 text-[#2d1f24]"
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.14em] opacity-80">
            {copy.clueUnlocked(idx + 1)}
          </p>
          <p className="mt-1">{clue.hint}</p>
          <p className="mt-1 font-semibold">
            {copy.clueAnswerPrefix} {clue.answer}
          </p>
        </div>
      ))}

      {!completed && activeClue && (
        <div
          className={`rounded-xl border p-3.5 ${
            isDark
              ? "border-[#dec49a]/35 bg-[#1b1f31]"
              : "border-[#c8a26b]/35 bg-[#fcf8f3]"
          }`}
        >
          <p
            className={`text-xs font-semibold uppercase tracking-[0.15em] ${
              isDark ? "text-[#dec49a]" : "text-[#856f76]"
            }`}
          >
            {copy.clueOfTotal(unlockedCount + 1, totalClues)}
          </p>
          <p
            className={`mt-1.5 text-sm leading-relaxed ${
              isDark ? "text-[#fcf8f3]" : "text-[#2d1f24]"
            }`}
          >
            {activeClue.hint}
          </p>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={guesses[activeClue.id] ?? ""}
              onChange={(e) => {
                setGuesses((prev) => ({
                  ...prev,
                  [activeClue.id]: e.target.value,
                }));
                setFeedback(null);
              }}
              placeholder={copy.yourAnswerPlaceholder}
              aria-label={copy.answerForClueAria(unlockedCount + 1)}
              className={`min-h-[44px] flex-1 rounded-xl border px-3.5 py-2 text-base sm:text-sm focus:outline-none focus:ring-2 ${
                isDark
                  ? "border-[#dec49a]/35 bg-[#141726] text-[#fcf8f3] placeholder:text-[#a89eb0]"
                  : "border-[#c8a26b]/40 bg-white text-[#2d1f24] placeholder:text-[#856f76]/70"
              }`}
            />
            <button
              type="button"
              onClick={handleCheckClue}
              style={{
                backgroundColor: accent.primaryBg,
                color: accent.primaryText,
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full px-5 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
            >
              {copy.checkAnswerBtn}
            </button>
            <button
              type="button"
              onClick={() => unlockNext(activeClue.id, true)}
              className={`inline-flex min-h-[44px] items-center justify-center rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                isDark
                  ? "border-[#dec49a]/40 text-[#dec49a] hover:bg-[#2a3049]"
                  : "border-[#c8a26b]/45 text-[#5e4b51] hover:bg-[#f6efe6]"
              }`}
            >
              {copy.revealClueBtn}
            </button>
          </div>
          {feedback && (
            <p
              className={`mt-2 text-xs ${
                isDark ? "text-[#f1cdd4]" : "text-[#9b3b54]"
              }`}
            >
              {feedback}
            </p>
          )}
        </div>
      )}

      {completed && (
        <div
          className={`rounded-xl border p-4 ${
            isDark
              ? "border-[#dec49a]/50 bg-[#2a2f46] text-[#fcf8f3]"
              : "border-[#c8a26b]/50 bg-[#fdf3f4] text-[#2d1f24]"
          }`}
        >
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#c8a26b]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.treasureUnlocked}</span>
          </p>
          <p className="mt-1.5 font-display text-lg leading-relaxed">
            {element.finalReward}
          </p>
        </div>
      )}
    </div>
  );
}

export function InteractiveElementsRenderer({
  elements,
  theme,
  onInteract,
  compact = false,
  isPreviewMode = false,
  reducedMotion: reducedMotionProp,
  hideHeading = false,
}: InteractiveElementsRendererProps) {
  const { locale } = useLocale();
  const copy = getRecipientCopy(locale);

  const [openedMessages, setOpenedMessages] = useState<Record<string, boolean>>(
    {}
  );
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>(
    {}
  );
  const [customReplies, setCustomReplies] = useState<Record<string, string>>({});
  const [submittedQuestions, setSubmittedQuestions] = useState<
    Record<string, boolean>
  >({});
  const [scratchedIds, setScratchedIds] = useState<Record<string, boolean>>({});
  const [scratchProgress, setScratchProgress] = useState<Record<string, number>>(
    {}
  );
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [unwrappedIds, setUnwrappedIds] = useState<Record<string, boolean>>({});
  const [systemReducedMotion, setSystemReducedMotion] = useState(
    theme.animationStyle === "none"
  );

  useEffect(() => {
    if (theme.animationStyle === "none") {
      setSystemReducedMotion(true);
      return;
    }
    const mq =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    if (mq?.matches) {
      setSystemReducedMotion(true);
    }
    const onChange = (event: MediaQueryListEvent) => {
      setSystemReducedMotion(event.matches);
    };
    mq?.addEventListener?.("change", onChange);
    return () => mq?.removeEventListener?.("change", onChange);
  }, [theme.animationStyle]);

  const effectiveReducedMotion = Boolean(reducedMotionProp || systemReducedMotion);

  if (elements.length === 0) {
    return null;
  }

  const isDark = theme.paperTone === "midnight";
  const accent = ACCENT_TOKENS[theme.accentColor] ?? ACCENT_TOKENS.rose;

  const cardSurfaceClass = isDark
    ? "border-[#dec49a]/30 bg-[#1c2033]/90 text-[#fcf8f3]"
    : "border-[#c8a26b]/35 bg-[#fcf8f3]/90 text-[#2d1f24]";

  const mutedTextClass = isDark ? "text-[#d5cbd8]" : "text-[#5e4b51]";

  return (
    <section
      aria-label={copy.keepsakesHeading}
      className={compact ? "mt-6 space-y-4" : "mt-8 space-y-5"}
    >
      {!hideHeading && (
        <div className="flex items-center gap-2">
          <Sparkles
            className="h-4 w-4"
            style={{ color: isDark ? "#dec49a" : accent.accentText }}
            aria-hidden="true"
          />
          <h2
            className={`text-xs font-semibold uppercase tracking-[0.2em] ${
              isDark ? "text-[#dec49a]" : "text-[#6f836a]"
            }`}
          >
            {copy.keepsakesHeading}
          </h2>
        </div>
      )}

      <div className="space-y-4">
        {elements.map((element) => {
          switch (element.type) {
            case "interactive_message": {
              const isOpen = Boolean(openedMessages[element.id]);
              return (
                <div
                  key={element.id}
                  className={`rounded-2xl border p-4 sm:p-5 ${cardSurfaceClass}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <MailOpen
                        className="h-4 w-4 shrink-0"
                        style={{ color: isDark ? "#dec49a" : accent.accentText }}
                        aria-hidden="true"
                      />
                      <h3 className="font-display text-xl font-semibold">
                        {element.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const nextOpen = !isOpen;
                        setOpenedMessages((prev) => ({
                          ...prev,
                          [element.id]: nextOpen,
                        }));
                        if (nextOpen) {
                          onInteract?.({
                            elementId: element.id,
                            elementType: "interactive_message",
                            interactionKind: "message_opened",
                          });
                        }
                      }}
                      style={{
                        backgroundColor: isOpen
                          ? "transparent"
                          : accent.primaryBg,
                        color: isOpen
                          ? isDark
                            ? "#dec49a"
                            : accent.accentText
                          : accent.primaryText,
                        borderColor: accent.borderSoft,
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                    >
                      {isOpen ? copy.foldNote : element.prompt}
                    </button>
                  </div>

                  {isOpen && (
                    <div
                      className={`mt-3 rounded-xl border p-4 font-display text-lg leading-relaxed ${
                        isDark
                          ? "border-[#dec49a]/25 bg-[#252a40] text-[#fcf8f3]"
                          : "border-[#c8a26b]/25 bg-[#f6efe6]/70 text-[#2d1f24]"
                      }`}
                    >
                      <p className="whitespace-pre-line">{element.message}</p>
                    </div>
                  )}
                </div>
              );
            }

            case "question": {
              const chosen = selectedAnswers[element.id] ?? "";
              const customValue = customReplies[element.id] ?? "";
              const isSubmitted = Boolean(submittedQuestions[element.id]);

              return (
                <div
                  key={element.id}
                  className={`rounded-2xl border p-4 sm:p-5 ${cardSurfaceClass}`}
                >
                  <div className="flex items-center gap-2.5">
                    <HelpCircle
                      className="h-4 w-4 shrink-0"
                      style={{ color: isDark ? "#dec49a" : accent.accentText }}
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-xl font-semibold">
                      {element.title}
                    </h3>
                  </div>

                  <p className={`mt-2 text-sm leading-relaxed ${mutedTextClass}`}>
                    {element.question}
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {element.options.map((option) => {
                      const active = chosen === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => {
                            setSelectedAnswers((prev) => ({
                              ...prev,
                              [element.id]: option,
                            }));
                            setSubmittedQuestions((prev) => ({
                              ...prev,
                              [element.id]: true,
                            }));
                            onInteract?.({
                              elementId: element.id,
                              elementType: "question",
                              interactionKind: "question_answered",
                              responseText: option,
                            });
                          }}
                          style={
                            active
                              ? {
                                  backgroundColor: accent.primaryBg,
                                  color: accent.primaryText,
                                  borderColor: accent.primaryBg,
                                }
                              : undefined
                          }
                          className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
                            active
                              ? ""
                              : isDark
                              ? "border-[#dec49a]/30 bg-[#252a40] text-[#fcf8f3] hover:border-[#dec49a]/60"
                              : "border-[#c8a26b]/40 bg-white text-[#2d1f24] hover:bg-[#f6efe6]"
                          }`}
                        >
                          {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                          <span>{option}</span>
                        </button>
                      );
                    })}
                  </div>

                  {element.allowCustomReply && (
                    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                      <input
                        type="text"
                        value={customValue}
                        onChange={(e) =>
                          setCustomReplies((prev) => ({
                            ...prev,
                            [element.id]: e.target.value,
                          }))
                        }
                        maxLength={240}
                        placeholder={copy.writeReplyPlaceholder}
                        aria-label={copy.yourReplyForAria(element.title)}
                        className={`min-h-[44px] flex-1 rounded-xl border px-3.5 py-2 text-base sm:text-sm focus:outline-none focus:ring-2 ${
                          isDark
                            ? "border-[#dec49a]/35 bg-[#141726] text-[#fcf8f3] placeholder:text-[#a89eb0]"
                            : "border-[#c8a26b]/40 bg-white text-[#2d1f24] placeholder:text-[#856f76]/70"
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = customValue.trim();
                          if (!trimmed) {
                            return;
                          }
                          setSelectedAnswers((prev) => ({
                            ...prev,
                            [element.id]: trimmed,
                          }));
                          setSubmittedQuestions((prev) => ({
                            ...prev,
                            [element.id]: true,
                          }));
                          onInteract?.({
                            elementId: element.id,
                            elementType: "question",
                            interactionKind: "question_answered",
                            responseText: trimmed,
                          });
                        }}
                        style={{
                          backgroundColor: accent.primaryBg,
                          color: accent.primaryText,
                        }}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-full px-5 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                      >
                        {copy.sendReply}
                      </button>
                    </div>
                  )}

                  {isSubmitted && chosen && (
                    <p
                      className={`mt-2.5 text-xs font-medium ${
                        isDark ? "text-[#dec49a]" : "text-[#6f836a]"
                      }`}
                    >
                      {isPreviewMode
                        ? copy.previewReply(chosen)
                        : copy.savedResponse(chosen)}
                    </p>
                  )}
                </div>
              );
            }

            case "scratch_card": {
              const isRevealed = Boolean(scratchedIds[element.id]);
              const progress = scratchProgress[element.id] ?? 0;

              const triggerReveal = () => {
                if (isRevealed) {
                  return;
                }
                setScratchedIds((prev) => ({ ...prev, [element.id]: true }));
                onInteract?.({
                  elementId: element.id,
                  elementType: "scratch_card",
                  interactionKind: "scratch_revealed",
                });
              };

              return (
                <div
                  key={element.id}
                  className={`rounded-2xl border p-4 sm:p-5 ${cardSurfaceClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-semibold">
                      {element.title}
                    </h3>
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${mutedTextClass}`}
                    >
                      {isRevealed ? copy.revealed : copy.scratchCard}
                    </span>
                  </div>

                  {isRevealed ? (
                    <div
                      className={`mt-3 rounded-xl border p-4 text-center font-display text-xl italic ${
                        isDark
                          ? "border-[#dec49a]/45 bg-[#262b42] text-[#fcf8f3]"
                          : "border-[#c8a26b]/45 bg-[#fdf3f4] text-[#7c2b41]"
                      }`}
                    >
                      <p>{element.hiddenReveal}</p>
                      {isPreviewMode && (
                        <button
                          type="button"
                          onClick={() => {
                            setScratchedIds((prev) => ({
                              ...prev,
                              [element.id]: false,
                            }));
                            setScratchProgress((prev) => ({
                              ...prev,
                              [element.id]: 0,
                            }));
                          }}
                          className="mt-2 inline-flex min-h-[44px] items-center rounded-full border border-[#c8a26b]/40 px-4 py-1.5 font-sans text-xs font-medium not-italic opacity-80 hover:opacity-100"
                        >
                          {copy.resetFoil}
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={triggerReveal}
                      onPointerMove={() => {
                        const next = progress + 1;
                        setScratchProgress((prev) => ({
                          ...prev,
                          [element.id]: next,
                        }));
                        if (next >= 6) {
                          triggerReveal();
                        }
                      }}
                      className="mt-3 flex min-h-[76px] w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#c8a26b]/70 bg-gradient-to-r from-[#e5cfb0] via-[#d7b685] to-[#e5cfb0] px-4 py-4 text-center text-[#2d1f24] shadow-inner transition-transform hover:scale-[1.01] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
                    >
                      <span className="text-xs font-semibold uppercase tracking-[0.18em]">
                        {element.prompt}
                      </span>
                      <span className="mt-1 text-[11px] text-[#5e4b51]">
                        {copy.tapOrRubFoil}
                      </span>
                    </button>
                  )}
                </div>
              );
            }

            case "flip_card": {
              const isFlipped = Boolean(flippedIds[element.id]);
              return (
                <div
                  key={element.id}
                  className={`rounded-2xl border p-4 sm:p-5 ${cardSurfaceClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-semibold">
                      {element.title}
                    </h3>
                    <RotateCw
                      className="h-4 w-4"
                      style={{ color: isDark ? "#dec49a" : accent.accentText }}
                      aria-hidden="true"
                    />
                  </div>

                  <button
                    type="button"
                    aria-pressed={isFlipped}
                    onClick={() => {
                      const nextFlipped = !isFlipped;
                      setFlippedIds((prev) => ({
                        ...prev,
                        [element.id]: nextFlipped,
                      }));
                      if (nextFlipped) {
                        onInteract?.({
                          elementId: element.id,
                          elementType: "flip_card",
                          interactionKind: "card_flipped",
                        });
                      }
                    }}
                    className={`mt-3 flex min-h-[96px] w-full flex-col items-center justify-center rounded-xl border p-5 text-center transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54] ${
                      isFlipped
                        ? isDark
                          ? "border-[#dec49a]/45 bg-[#262b42] text-[#fcf8f3]"
                          : "border-[#9b3b54]/35 bg-[#fdf3f4] text-[#2d1f24]"
                        : isDark
                        ? "border-[#dec49a]/35 bg-[#16192a] text-[#dec49a]"
                        : "border-[#c8a26b]/45 bg-[#f6efe6] text-[#5e4b51]"
                    }`}
                  >
                    {isFlipped ? (
                      <>
                        <span className="font-display text-lg leading-relaxed">
                          {element.backMessage}
                        </span>
                        <span className="mt-2 text-[11px] uppercase tracking-[0.16em] opacity-75">
                          {copy.tapToFlipBack}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-display text-lg font-medium">
                          {element.frontLabel}
                        </span>
                        <span className="mt-1 text-[11px] uppercase tracking-[0.16em] opacity-75">
                          {copy.tapToTurnCard}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              );
            }

            case "blooming_flower": {
              return (
                <TapToBloomRose
                  key={element.id}
                  element={element}
                  copy={copy}
                  isDark={isDark}
                  accentColor={accent.primaryBg}
                  reducedMotion={effectiveReducedMotion}
                  compact={compact}
                  onFirstBloom={() =>
                    onInteract?.({
                      elementId: element.id,
                      elementType: "blooming_flower",
                      interactionKind: "flower_bloomed",
                    })
                  }
                  onBloomCompleted={() =>
                    onInteract?.({
                      elementId: element.id,
                      elementType: "blooming_flower",
                      interactionKind: "rose_completed",
                    })
                  }
                  onSecondMessageReveal={() =>
                    onInteract?.({
                      elementId: element.id,
                      elementType: "blooming_flower",
                      interactionKind: "rose_second_message_revealed",
                    })
                  }
                />
              );
            }

            case "gift": {
              const isUnwrapped = Boolean(unwrappedIds[element.id]);
              const safeGiftLink =
                element.giftLinkUrl && isSafeMediaUrl(element.giftLinkUrl)
                  ? element.giftLinkUrl
                  : null;

              return (
                <div
                  key={element.id}
                  className={`rounded-2xl border p-4 sm:p-5 ${cardSurfaceClass}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Gift
                        className="h-4 w-4 shrink-0"
                        style={{ color: isDark ? "#dec49a" : accent.accentText }}
                        aria-hidden="true"
                      />
                      <h3 className="font-display text-xl font-semibold">
                        {element.title}
                      </h3>
                    </div>

                    {!isUnwrapped && (
                      <button
                        type="button"
                        onClick={() => {
                          setUnwrappedIds((prev) => ({
                            ...prev,
                            [element.id]: true,
                          }));
                          onInteract?.({
                            elementId: element.id,
                            elementType: "gift",
                            interactionKind: "gift_unwrapped",
                          });
                        }}
                        style={{
                          backgroundColor: accent.primaryBg,
                          color: accent.primaryText,
                        }}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                      >
                        <LockOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{element.giftTitle}</span>
                      </button>
                    )}
                  </div>

                  {isUnwrapped ? (
                    <div
                      className={`mt-3 rounded-xl border p-4 ${
                        isDark
                          ? "border-[#dec49a]/40 bg-[#252a40]"
                          : "border-[#c8a26b]/35 bg-[#fdf3f4]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#c8a26b]">
                          {copy.unwrappedGift}
                        </p>
                        {isPreviewMode && (
                          <button
                            type="button"
                            onClick={() =>
                              setUnwrappedIds((prev) => ({
                                ...prev,
                                [element.id]: false,
                              }))
                            }
                            className="text-[11px] font-medium underline opacity-75 hover:opacity-100"
                          >
                            {copy.rewrapRibbon}
                          </button>
                        )}
                      </div>
                      <p className="mt-1 font-display text-lg leading-relaxed">
                        {element.giftMessage}
                      </p>
                      {safeGiftLink && (
                        <a
                          href={safeGiftLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 px-4 py-2 text-xs font-semibold hover:opacity-85"
                        >
                          <span>{copy.openGiftLink}</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  ) : (
                    <div
                      className={`mt-3 flex items-center gap-3.5 rounded-xl border border-dashed p-3.5 ${
                        isDark
                          ? "border-[#dec49a]/35 bg-[#16192a]"
                          : "border-[#c8a26b]/45 bg-[#f6efe6]/65"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#c8a26b]/45 bg-[#f7dfe3]/75 text-[#9b3b54]"
                      >
                        <Gift className="h-5 w-5" />
                        <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#c8a26b]/60" />
                      </span>
                      <p className={`text-sm ${mutedTextClass}`}>
                        {copy.giftPendingHint}
                      </p>
                    </div>
                  )}
                </div>
              );
            }

            case "treasure_hunt": {
              return (
                <div
                  key={element.id}
                  className={`rounded-2xl border p-4 sm:p-5 ${cardSurfaceClass}`}
                >
                  <div className="mb-3 flex items-center gap-2.5">
                    <Compass
                      className="h-4 w-4 shrink-0"
                      style={{ color: isDark ? "#dec49a" : accent.accentText }}
                      aria-hidden="true"
                    />
                    <h3 className="font-display text-xl font-semibold">
                      {element.title}
                    </h3>
                  </div>

                  <TreasureHuntCard
                    element={element}
                    isDark={isDark}
                    accent={accent}
                    copy={copy}
                    onInteract={onInteract}
                  />
                </div>
              );
            }
          }
        })}
      </div>
    </section>
  );
}
