"use client";

import { useState } from "react";
import { Check, Eye, FileEdit, Sparkles } from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
import { OccasionIcon } from "@/components/ui/occasion-icon";
import { getExperiencePresets } from "@/lib/experiences/presets";
import type { CreationMode, ExperiencePreset } from "@/lib/experiences/types";
import { getStudioCopy } from "@/lib/i18n-copy";
import { getOccasionNameBySlugOrName } from "@/lib/occasions";

interface PresetGalleryProps {
  creationMode: CreationMode;
  selectedPresetSlug: string | null;
  onSelectBlank: () => void;
  onSelectPreset: (preset: ExperiencePreset) => void;
  onPreviewPreset?: (preset: ExperiencePreset) => void;
}

const OCCASION_FILTERS = [
  "All",
  "Romantic & Love",
  "Anniversary & Monthsary",
  "Just Because",
  "Friendship & Family",
  "Birthday & Greetings",
  "Apology & Appreciation",
  "Best Friends",
];

export function PresetGallery({
  creationMode,
  selectedPresetSlug,
  onSelectBlank,
  onSelectPreset,
  onPreviewPreset,
}: PresetGalleryProps) {
  const { locale } = useLocale();
  const copy = getStudioCopy(locale).presets;
  const presets = getExperiencePresets(locale);
  const [occasionFilter, setOccasionFilter] = useState("All");

  const visiblePresets =
    occasionFilter === "All"
      ? presets
      : presets.filter((preset) => preset.occasion === occasionFilter);

  return (
    <section
      aria-label={copy.ariaLabel}
      className="rounded-3xl border border-[#c8a26b]/30 bg-[#fffcf8] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9b3b54]">
            {copy.eyebrow}
          </p>
          <h2 className="font-display mt-1 text-2xl font-semibold text-[#2d1f24] sm:text-3xl">
            {copy.title}
          </h2>
        </div>

        {/* Two Creation Path Buttons */}
        <div
          role="group"
          aria-label={copy.pathsAria}
          className="grid grid-cols-1 gap-2 sm:flex sm:items-center"
        >
          <button
            type="button"
            onClick={() => {
              const fallbackPreset =
                presets.find((preset) => preset.slug === selectedPresetSlug) ??
                presets[0];
              onSelectPreset(fallbackPreset);
            }}
            aria-pressed={creationMode === "preset"}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              creationMode === "preset"
                ? "bg-[#9b3b54] text-[#fcf8f3]"
                : "border border-[#c8a26b]/40 bg-[#fcf8f3] text-[#5e4b51] hover:border-[#9b3b54]/50 hover:text-[#2d1f24]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.readyMadeBtn}</span>
          </button>

          <button
            type="button"
            onClick={onSelectBlank}
            aria-pressed={creationMode === "custom"}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              creationMode === "custom"
                ? "bg-[#9b3b54] text-[#fcf8f3]"
                : "border border-[#c8a26b]/40 bg-[#fcf8f3] text-[#5e4b51] hover:border-[#9b3b54]/50 hover:text-[#2d1f24]"
            }`}
          >
            <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.blankBtn}</span>
          </button>
        </div>
      </div>

      {creationMode === "preset" ? (
        <div className="mt-5">
          <div className="flex flex-wrap gap-2">
            {OCCASION_FILTERS.map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setOccasionFilter(filter)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  occasionFilter === filter
                    ? "border border-[#9b3b54]/45 bg-[#f7dfe3] text-[#7c2b41]"
                    : "border border-[#c8a26b]/30 bg-white text-[#5e4b51] hover:border-[#9b3b54]/35"
                }`}
              >
                <OccasionIcon
                  slugOrName={filter === "All" ? "all" : filter}
                  className="h-3.5 w-3.5 shrink-0"
                />
                <span>
                  {filter === "All"
                    ? copy.allFilter
                    : getOccasionNameBySlugOrName(filter, locale)}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visiblePresets.map((preset) => {
              const isSelected = selectedPresetSlug === preset.slug;
              return (
                <div
                  key={preset.slug}
                  className={`flex flex-col justify-between rounded-2xl border transition-all ${
                    isSelected
                      ? "border-[#9b3b54] bg-[#fdf3f4] ring-1 ring-[#9b3b54]/25"
                      : "border-[#c8a26b]/30 bg-[#fcf8f3] hover:border-[#9b3b54]/45"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectPreset(preset)}
                    className="flex flex-1 flex-col justify-between rounded-t-2xl p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6f836a]">
                          <OccasionIcon
                            slugOrName={preset.occasion}
                            className="h-3.5 w-3.5 shrink-0"
                          />
                          <span>
                            {getOccasionNameBySlugOrName(preset.occasion, locale)}
                          </span>
                        </span>
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#9b3b54] px-2 py-0.5 text-[10px] font-semibold text-[#fcf8f3]">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            <span>{copy.activeBadge}</span>
                          </span>
                        )}
                      </div>
                      <h3 className="font-display mt-1.5 text-xl font-semibold text-[#2d1f24]">
                        {preset.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#5e4b51]">
                        {preset.summary}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center justify-between gap-2 border-t border-[#c8a26b]/20 px-4 py-2.5">
                    <p className="text-[11px] font-medium text-[#9b3b54]">
                      {copy.keepsakesSummary(preset.interactiveElements.length)}
                    </p>
                    {onPreviewPreset && (
                      <button
                        type="button"
                        onClick={() => onPreviewPreset(preset)}
                        className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#7c2b41] transition-colors hover:border-[#9b3b54]/50 hover:bg-[#fdf3f4]"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{copy.previewExperienceBtn}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-[#c8a26b]/25 bg-[#f6efe6]/70 p-4 text-sm text-[#5e4b51]">
          <p className="font-medium text-[#2d1f24]">{copy.blankActiveTitle}</p>
          <p className="mt-1 text-xs leading-relaxed">
            {copy.blankActiveDesc}
          </p>
        </div>
      )}
    </section>
  );
}
