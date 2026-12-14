"use client";

import { Check, Plus, Sparkles } from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
import type { InteractiveElement } from "@/lib/experiences/types";
import { getStudioCopy } from "@/lib/i18n-copy";
import {
  getSmartMomentSuggestions,
  type SmartMomentSuggestion,
} from "@/lib/letters/drafts";

interface SmartSuggestionsProps {
  occasionSlug: string;
  occasionName: string;
  presetSlug: string | null;
  elements: InteractiveElement[];
  onAddSuggestion: (element: InteractiveElement) => void;
}

export function SmartSuggestions({
  occasionSlug,
  occasionName,
  presetSlug,
  elements,
  onAddSuggestion,
}: SmartSuggestionsProps) {
  const { locale } = useLocale();
  const copy = getStudioCopy(locale).suggestions;
  const suggestions = getSmartMomentSuggestions(occasionSlug, presetSlug, locale);

  const handleAcceptSuggestion = (suggestion: SmartMomentSuggestion) => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const base = suggestion.element;
    const cloned: InteractiveElement =
      base.type === "treasure_hunt"
        ? {
            ...base,
            id: `${base.id}-${suffix}`,
            clues: base.clues.map((c, idx) => ({
              ...c,
              id: `${base.id}-clue-${idx}-${suffix}`,
            })),
          }
        : base.type === "question"
          ? {
              ...base,
              id: `${base.id}-${suffix}`,
              options: [...base.options],
            }
          : {
              ...base,
              id: `${base.id}-${suffix}`,
            };

    onAddSuggestion(cloned);
  };

  return (
    <section
      aria-label={copy.ariaLabel}
      className="rounded-2xl border border-[#c8a26b]/35 bg-gradient-to-br from-[#fdf6ef] via-[#fcf8f3] to-[#f9edf0]/50 p-4 space-y-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#9b3b54]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.heading(occasionName)}</span>
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#5e4b51]">
            {copy.subtitle}
          </p>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-3">
        {suggestions.map((suggestion) => {
          const alreadyAdded = elements.some(
            (item) =>
              item.id.startsWith(suggestion.element.id) ||
              item.title.toLowerCase() === suggestion.element.title.toLowerCase()
          );

          return (
            <div
              key={suggestion.id}
              className="flex flex-col justify-between rounded-xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-3"
            >
              <div>
                <p className="text-sm font-semibold text-[#2d1f24]">
                  {suggestion.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#5e4b51]">
                  {suggestion.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleAcceptSuggestion(suggestion)}
                className={`mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  alreadyAdded
                    ? "border border-[#6f836a]/45 bg-[#eef3ec] text-[#485a44] hover:bg-[#e1ebe0]"
                    : "border border-[#9b3b54]/40 bg-[#f7dfe3]/55 text-[#7c2b41] hover:bg-[#f7dfe3]"
                }`}
              >
                {alreadyAdded ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.addedAnother}</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.addToLetter}</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
