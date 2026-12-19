"use client";

import { useEffect, useId, useState } from "react";
import { HelpCircle, Lightbulb, RotateCcw, Sparkles, X } from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
import { getStudioCopy } from "@/lib/i18n-copy";
import type { GuidedStageDefinition } from "@/lib/letters/drafts";

interface WizardLiveHintCardProps {
  stage: GuidedStageDefinition;
  dismissed: boolean;
  onDismiss: (step: number) => void;
}

export function WizardLiveHintCard({
  stage,
  dismissed,
  onDismiss,
}: WizardLiveHintCardProps) {
  const { locale } = useLocale();
  const copy = getStudioCopy(locale);

  if (dismissed) {
    return null;
  }

  return (
    <aside
      aria-label={`${copy.guidanceLabel(stage.step, stage.optional)}: ${stage.shortTitle}`}
      className="rounded-2xl border border-[#c8a26b]/35 bg-[#fffcf8] px-4 py-3 text-sm text-[#2d1f24] transition-opacity duration-200 motion-reduce:transition-none"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#fdf3f4] text-[#9b3b54]">
            <Lightbulb className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9b3b54]">
              {copy.guidanceLabel(stage.step, stage.optional)}
            </p>
            <p className="mt-0.5 text-sm font-medium leading-snug text-[#2d1f24]">
              {stage.hint}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onDismiss(stage.step)}
          aria-label={copy.dismissAria(stage.step)}
          className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-[#c8a26b]/30 bg-white px-2.5 text-xs font-medium text-[#5e4b51] transition-colors hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
        >
          <X className="h-3.5 w-3.5 sm:mr-1" aria-hidden="true" />
          <span className="hidden sm:inline">{copy.dismissLabel}</span>
        </button>
      </div>
    </aside>
  );
}

interface FeatureHintTooltipProps {
  label: string;
  explanation: string;
  example?: string;
}

export function FeatureHintTooltip({
  label,
  explanation,
  example,
}: FeatureHintTooltipProps) {
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={panelId}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#c8a26b]/35 bg-[#fffcf8] px-3 py-1 text-xs font-medium text-[#7c2b41] transition-colors hover:border-[#9b3b54]/45 hover:bg-[#f7dfe3]/40"
      >
        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{label}</span>
      </button>

      {open && (
        <div
          id={panelId}
          className="mt-2 rounded-xl border border-[#c8a26b]/35 bg-[#fffcf8] p-3 text-xs leading-relaxed text-[#5e4b51]"
        >
          <p>{explanation}</p>
          {example && (
            <p className="mt-1 italic text-[#856f76]">
              {locale === "fil" ? "Halimbawa" : "Example"}: {example}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

interface WizardFloatingHelpProps {
  stage: GuidedStageDefinition;
  dismissedCount: number;
  onRestoreHints: () => void;
}

export function WizardFloatingHelp({
  stage,
  dismissedCount,
  onRestoreHints,
}: WizardFloatingHelpProps) {
  const { locale } = useLocale();
  const copy = getStudioCopy(locale);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-4 z-20 flex flex-col items-start gap-2 lg:bottom-5 lg:z-30">
      {open && (
        <div
          role="dialog"
          aria-label={
            copy.writingHelpBtn === "Writing Help"
              ? "Letter studio help"
              : copy.studioGuideTitle
          }
          className="w-[min(calc(100vw-2rem),20rem)] rounded-2xl border border-[#c8a26b]/45 bg-[#fffcf8] p-4 shadow-xl"
        >
          <div className="flex items-start justify-between gap-2 border-b border-[#c8a26b]/20 pb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#9b3b54]" aria-hidden="true" />
              <p className="font-display text-lg font-semibold text-[#2d1f24]">
                {copy.studioGuideTitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={copy.closeGuideAria}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#c8a26b]/30 text-[#5e4b51] hover:bg-[#f7dfe3]/50"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#5e4b51]">
            <p className="font-semibold text-[#7c2b41]">
              {copy.stepOf(stage.step, 7)}: {stage.title}
            </p>
            <p>{stage.hint}</p>
            <ul className="space-y-1 border-t border-[#c8a26b]/20 pt-2 text-[11px] text-[#5e4b51]">
              {copy.helpBullets.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>

          {dismissedCount > 0 && (
            <button
              type="button"
              onClick={onRestoreHints}
              className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#c8a26b]/45 bg-[#f6efe6] px-3 py-1.5 text-xs font-semibold text-[#7c2b41] hover:bg-[#f7dfe3]/60"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.restoreHints}</span>
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={copy.writingHelpAria}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#c8a26b]/55 bg-[#fffcf8]/95 px-4 py-2 text-xs font-semibold text-[#2d1f24] shadow-md backdrop-blur-sm transition-colors hover:border-[#9b3b54]/55 hover:bg-[#fdf3f4]"
      >
        <HelpCircle className="h-4 w-4 text-[#9b3b54]" aria-hidden="true" />
        <span>{copy.writingHelpBtn}</span>
      </button>
    </div>
  );
}
