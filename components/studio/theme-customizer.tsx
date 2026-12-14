"use client";

import { useState } from "react";
import { Mail, Palette, RotateCcw, ScrollText } from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
import {
  DEFAULT_ENVELOPE_STYLE,
  DEFAULT_LETTER_SHEET_STYLE,
  ENVELOPE_BODY_COLOR_IDS,
  ENVELOPE_BORDER_STYLE_IDS,
  ENVELOPE_BOTANICAL_IDS,
  ENVELOPE_PALETTES,
  ENVELOPE_TEXTURE_IDS,
  LETTER_BORDER_STYLE_IDS,
  LETTER_CORNER_ILLUSTRATION_IDS,
  LETTER_DATE_STYLE_IDS,
  LETTER_FONT_SIZE_IDS,
  LETTER_FONT_WEIGHT_IDS,
  LETTER_LINE_SPACING_IDS,
  LETTER_MARGIN_SIZE_IDS,
  LETTER_PAPER_PALETTES,
  LETTER_SHEET_COLOR_IDS,
  LETTER_SHEET_TEXTURE_IDS,
  LETTER_SIGNATURE_ALIGN_IDS,
  LETTER_SMALL_DECORATION_IDS,
  LETTER_TEXT_ALIGN_IDS,
  LETTER_TEXT_COLOR_IDS,
  mapLetterColorToPaperTone,
  resolveEnvelopeStyle,
  resolveLetterSheetStyle,
  WAX_SEAL_COLOR_IDS,
  WAX_SEAL_EMBLEM_IDS,
  WAX_SEAL_PALETTES,
  WAX_SEAL_SHAPE_IDS,
  type EnvelopeCustomization,
  type LetterSheetColor,
  type LetterSheetCustomization,
} from "@/lib/experiences/artifact";
import {
  DEFAULT_EXPERIENCE_THEME,
  type ExperienceAccentColor,
  type ExperienceAnimationStyle,
  type ExperienceBackgroundStyle,
  type ExperienceIllustration,
  type ExperiencePaperTone,
  type ExperienceTheme,
} from "@/lib/experiences/types";
import { getTypographySpec, TYPOGRAPHY_IDS } from "@/lib/experiences/typography";
import { getStudioCopy } from "@/lib/i18n-copy";

export type CustomizerFocusTab = "all" | "envelope" | "letter";

interface ThemeCustomizerProps {
  theme: ExperienceTheme;
  onChange: (next: ExperienceTheme) => void;
  activeTab?: CustomizerFocusTab;
  onChangeTab?: (tab: CustomizerFocusTab) => void;
}

const PAPER_SWATCHES: Array<{ id: ExperiencePaperTone; swatch: string }> = [
  { id: "ivory", swatch: "#fcf8f3" },
  { id: "blush", swatch: "#fdf3f4" },
  { id: "parchment", swatch: "#f6efe6" },
  { id: "sage", swatch: "#eef3ec" },
  { id: "midnight", swatch: "#191d30" },
];

const ACCENT_SWATCHES: Array<{ id: ExperienceAccentColor; swatch: string }> = [
  { id: "rose", swatch: "#9b3b54" },
  { id: "champagne", swatch: "#a8824c" },
  { id: "sage", swatch: "#5d7258" },
  { id: "plum", swatch: "#6b3e5b" },
];

const BACKGROUND_IDS: ExperienceBackgroundStyle[] = [
  "watercolor-garden",
  "starry-dusk",
  "warm-parchment",
  "botanical-mist",
];
const ILLUSTRATION_IDS: ExperienceIllustration[] = [
  "roses",
  "constellations",
  "pressed-botanicals",
  "wax-seal-minimal",
];
const ANIMATION_IDS: ExperienceAnimationStyle[] = [
  "cinematic-bloom",
  "gentle-fade",
  "starlight-drift",
  "none",
];

export function ThemeCustomizer({
  theme,
  onChange,
  activeTab: controlledTab,
  onChangeTab,
}: ThemeCustomizerProps) {
  const { locale } = useLocale();
  const copy = getStudioCopy(locale).theme;
  const [internalTab, setInternalTab] = useState<CustomizerFocusTab>("all");
  const focusTab = controlledTab ?? internalTab;

  const setFocusTab = (next: CustomizerFocusTab) => {
    setInternalTab(next);
    onChangeTab?.(next);
  };

  const envelopeStyle = resolveEnvelopeStyle(theme);
  const letterStyle = resolveLetterSheetStyle(theme);

  const updateField = <K extends keyof ExperienceTheme>(
    key: K,
    value: ExperienceTheme[K]
  ) => {
    onChange({ ...theme, [key]: value });
  };

  const updateEnvelope = (
    updater: (prev: EnvelopeCustomization) => EnvelopeCustomization
  ) => {
    onChange({
      ...theme,
      envelopeStyle: updater(resolveEnvelopeStyle(theme)),
    });
  };

  const updateLetterSheet = (
    updater: (prev: LetterSheetCustomization) => LetterSheetCustomization
  ) => {
    const nextLetter = updater(resolveLetterSheetStyle(theme));
    onChange({
      ...theme,
      paperTone: mapLetterColorToPaperTone(nextLetter.paperColor),
      letterStyle: nextLetter,
    });
  };

  const handleRestoreDefaults = () => {
    onChange({
      ...DEFAULT_EXPERIENCE_THEME,
      envelopeStyle: {
        ...DEFAULT_ENVELOPE_STYLE,
        waxSeal: { ...DEFAULT_ENVELOPE_STYLE.waxSeal },
      },
      letterStyle: { ...DEFAULT_LETTER_SHEET_STYLE },
    });
  };

  const showEnvelopeSection = focusTab === "all" || focusTab === "envelope";
  const showLetterSection = focusTab === "all" || focusTab === "letter";

  return (
    <div className="rounded-2xl border border-[#c8a26b]/30 bg-[#f6efe6]/60 p-4 space-y-4">
      {/* Header + Segmented Focus Filter + Restore Defaults */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#c8a26b]/20 pb-3">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-[#9b3b54]" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]">
            {copy.heading}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label={copy.heading}
            className="inline-flex items-center gap-1 rounded-lg bg-[#fcf8f3] p-1 border border-[#c8a26b]/25"
          >
            <button
              type="button"
              role="tab"
              aria-selected={focusTab === "all"}
              onClick={() => setFocusTab("all")}
              className={`min-h-[32px] whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                focusTab === "all"
                  ? "bg-[#9b3b54] text-[#fcf8f3]"
                  : "text-[#5e4b51] hover:text-[#2d1f24]"
              }`}
            >
              {copy.modeAll}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={focusTab === "envelope"}
              onClick={() => setFocusTab("envelope")}
              className={`inline-flex min-h-[32px] items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                focusTab === "envelope"
                  ? "bg-[#9b3b54] text-[#fcf8f3]"
                  : "text-[#5e4b51] hover:text-[#2d1f24]"
              }`}
            >
              <Mail className="h-3 w-3" aria-hidden="true" />
              <span>{copy.modeEnvelope}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={focusTab === "letter"}
              onClick={() => setFocusTab("letter")}
              className={`inline-flex min-h-[32px] items-center gap-1 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                focusTab === "letter"
                  ? "bg-[#9b3b54] text-[#fcf8f3]"
                  : "text-[#5e4b51] hover:text-[#2d1f24]"
              }`}
            >
              <ScrollText className="h-3 w-3" aria-hidden="true" />
              <span>{copy.modeLetter}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleRestoreDefaults}
            className="inline-flex min-h-[34px] items-center gap-1 whitespace-nowrap rounded-lg border border-[#c8a26b]/40 bg-[#fcf8f3] px-2.5 py-1 text-xs font-medium text-[#7c2b41] transition-colors hover:border-[#9b3b54]/50 hover:bg-[#fdf3f4]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>{copy.restoreDefaults}</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: ENVELOPE & WAX SEAL */}
      {showEnvelopeSection && (
        <section aria-label={copy.envelopeHeading} className="space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7c2b41]">
            {copy.envelopeHeading}
          </p>

          {/* Envelope Body Color */}
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]">
              {copy.envelopeColor}
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {ENVELOPE_BODY_COLOR_IDS.map((colorId) => {
                const active = envelopeStyle.bodyColor === colorId;
                return (
                  <button
                    key={colorId}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      updateEnvelope((prev) => ({
                        ...prev,
                        bodyColor: colorId,
                      }))
                    }
                    className={`inline-flex min-h-[38px] items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "border border-[#9b3b54] bg-[#f7dfe3]/70 text-[#7c2b41]"
                        : "border border-[#c8a26b]/35 bg-[#fcf8f3] text-[#5e4b51] hover:border-[#b8536b]/45"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full border border-[#2d1f24]/25"
                      style={{
                        backgroundColor: ENVELOPE_PALETTES[colorId].swatch,
                      }}
                    />
                    <span>{copy.envelopeColors[colorId]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Envelope Texture, Border & Botanical */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="envelope-texture"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.envelopeTexture}
              </label>
              <select
                id="envelope-texture"
                value={envelopeStyle.texture}
                onChange={(e) =>
                  updateEnvelope((prev) => ({
                    ...prev,
                    texture: e.target.value as EnvelopeCustomization["texture"],
                  }))
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {ENVELOPE_TEXTURE_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.envelopeTextures[id]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="envelope-border"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.envelopeBorder}
              </label>
              <select
                id="envelope-border"
                value={envelopeStyle.borderStyle}
                onChange={(e) =>
                  updateEnvelope((prev) => ({
                    ...prev,
                    borderStyle: e.target
                      .value as EnvelopeCustomization["borderStyle"],
                  }))
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {ENVELOPE_BORDER_STYLE_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.envelopeBorders[id]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="envelope-botanical"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.envelopeBotanical}
              </label>
              <select
                id="envelope-botanical"
                value={envelopeStyle.botanicalAccent}
                onChange={(e) =>
                  updateEnvelope((prev) => ({
                    ...prev,
                    botanicalAccent: e.target
                      .value as EnvelopeCustomization["botanicalAccent"],
                  }))
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {ENVELOPE_BOTANICAL_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.envelopeBotanicals[id]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Wax Seal Customization */}
          <div className="space-y-3 border-t border-[#c8a26b]/20 pt-3">
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]">
                {copy.waxSealColor}
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {WAX_SEAL_COLOR_IDS.map((sealColorId) => {
                  const active = envelopeStyle.waxSeal.color === sealColorId;
                  return (
                    <button
                      key={sealColorId}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        updateEnvelope((prev) => ({
                          ...prev,
                          waxSeal: { ...prev.waxSeal, color: sealColorId },
                        }))
                      }
                      className={`inline-flex min-h-[38px] items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "border border-[#9b3b54] bg-[#f7dfe3]/70 text-[#7c2b41]"
                          : "border border-[#c8a26b]/35 bg-[#fcf8f3] text-[#5e4b51] hover:border-[#b8536b]/45"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-3 w-3 rounded-full"
                        style={{
                          backgroundColor:
                            WAX_SEAL_PALETTES[sealColorId].swatch,
                        }}
                      />
                      <span>{copy.sealColors[sealColorId]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="wax-seal-shape"
                  className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
                >
                  {copy.waxSealShape}
                </label>
                <select
                  id="wax-seal-shape"
                  value={envelopeStyle.waxSeal.shape}
                  onChange={(e) =>
                    updateEnvelope((prev) => ({
                      ...prev,
                      waxSeal: {
                        ...prev.waxSeal,
                        shape: e.target
                          .value as EnvelopeCustomization["waxSeal"]["shape"],
                      },
                    }))
                  }
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
                >
                  {WAX_SEAL_SHAPE_IDS.map((id) => (
                    <option key={id} value={id}>
                      {copy.sealShapes[id]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="wax-seal-emblem"
                  className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
                >
                  {copy.waxSealEmblem}
                </label>
                <select
                  id="wax-seal-emblem"
                  value={envelopeStyle.waxSeal.emblem}
                  onChange={(e) =>
                    updateEnvelope((prev) => ({
                      ...prev,
                      waxSeal: {
                        ...prev.waxSeal,
                        emblem: e.target
                          .value as EnvelopeCustomization["waxSeal"]["emblem"],
                      },
                    }))
                  }
                  className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
                >
                  {WAX_SEAL_EMBLEM_IDS.map((id) => (
                    <option key={id} value={id}>
                      {copy.sealEmblems[id]}
                    </option>
                  ))}
                </select>
              </div>

              {(envelopeStyle.waxSeal.emblem === "monogram" ||
                envelopeStyle.waxSeal.emblem === "custom") && (
                <div>
                  <label
                    htmlFor="wax-seal-text"
                    className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
                  >
                    {copy.waxSealText}
                  </label>
                  <input
                    id="wax-seal-text"
                    type="text"
                    maxLength={4}
                    value={envelopeStyle.waxSeal.emblemText ?? ""}
                    onChange={(e) =>
                      updateEnvelope((prev) => ({
                        ...prev,
                        waxSeal: {
                          ...prev.waxSeal,
                          emblemText: e.target.value,
                        },
                      }))
                    }
                    placeholder={copy.waxSealTextPlaceholder}
                    className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] uppercase focus:border-[#9b3b54] focus:outline-none"
                  />
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: LETTER SHEET, TYPOGRAPHY & DECORATIONS */}
      {showLetterSection && (
        <section
          aria-label={copy.letterHeading}
          className={`space-y-4 ${
            showEnvelopeSection ? "border-t border-[#c8a26b]/25 pt-4" : ""
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7c2b41]">
            {copy.letterHeading}
          </p>

          {/* Paper Finish (Kept synced with legacy paperTone) */}
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]">
              {copy.paperFinish}
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {PAPER_SWATCHES.map((tone) => {
                const active = letterStyle.paperColor === tone.id;
                return (
                  <button
                    key={tone.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChange({
                        ...theme,
                        paperTone: tone.id,
                        letterStyle: {
                          ...resolveLetterSheetStyle(theme),
                          paperColor: tone.id,
                        },
                      })
                    }
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "border border-[#9b3b54] bg-[#f7dfe3]/70 text-[#7c2b41]"
                        : "border border-[#c8a26b]/35 bg-[#fcf8f3] text-[#5e4b51] hover:border-[#b8536b]/45"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full border border-[#2d1f24]/25"
                      style={{ backgroundColor: tone.swatch }}
                    />
                    <span>{copy.papers[tone.id]}</span>
                  </button>
                );
              })}

              {LETTER_SHEET_COLOR_IDS.filter(
                (id): id is Extract<LetterSheetColor, "cream-rose"> =>
                  id === "cream-rose"
              ).map((id) => {
                const active = letterStyle.paperColor === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      updateLetterSheet((prev) => ({
                        ...prev,
                        paperColor: id,
                      }))
                    }
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "border border-[#9b3b54] bg-[#f7dfe3]/70 text-[#7c2b41]"
                        : "border border-[#c8a26b]/35 bg-[#fcf8f3] text-[#5e4b51] hover:border-[#b8536b]/45"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full border border-[#2d1f24]/25"
                      style={{
                        backgroundColor: LETTER_PAPER_PALETTES[id].swatch,
                      }}
                    />
                    <span>{copy.papers[id]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color */}
          <div>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]">
              {copy.accentColor}
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {ACCENT_SWATCHES.map((accent) => (
                <button
                  key={accent.id}
                  type="button"
                  onClick={() => updateField("accentColor", accent.id)}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    theme.accentColor === accent.id
                      ? "border border-[#9b3b54] bg-[#f7dfe3]/70 text-[#7c2b41]"
                      : "border border-[#c8a26b]/35 bg-[#fcf8f3] text-[#5e4b51] hover:border-[#b8536b]/45"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: accent.swatch }}
                  />
                  <span>{copy.accents[accent.id]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Typography Specimen Picker */}
          <div>
            <span
              id="theme-typography-label"
              className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
            >
              {copy.typography}
            </span>
            <div
              role="group"
              aria-labelledby="theme-typography-label"
              className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {TYPOGRAPHY_IDS.map((id) => {
                const spec = getTypographySpec(id);
                const active = theme.typography === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateField("typography", id)}
                    className={`flex min-h-[54px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors ${
                      active
                        ? "border-[#9b3b54] bg-[#f7dfe3]/70 text-[#7c2b41] ring-1 ring-[#9b3b54]/25"
                        : "border-[#c8a26b]/35 bg-[#fcf8f3] text-[#2d1f24] hover:border-[#b8536b]/45"
                    }`}
                  >
                    <span className={`text-base leading-tight ${spec.specimenClass}`}>
                      Aa
                    </span>
                    <span className="mt-0.5 text-[11px] font-medium leading-tight opacity-90">
                      {copy.fonts[id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sheet Texture, Font Size, Weight, Ink Color */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="letter-texture"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.letterTexture}
              </label>
              <select
                id="letter-texture"
                value={letterStyle.texture}
                onChange={(e) =>
                  updateLetterSheet((prev) => ({
                    ...prev,
                    texture: e.target
                      .value as LetterSheetCustomization["texture"],
                  }))
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {LETTER_SHEET_TEXTURE_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.letterTextures[id]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="letter-font-size"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.fontSize}
              </label>
              <select
                id="letter-font-size"
                value={letterStyle.fontSize}
                onChange={(e) =>
                  updateLetterSheet((prev) => ({
                    ...prev,
                    fontSize: e.target
                      .value as LetterSheetCustomization["fontSize"],
                  }))
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {LETTER_FONT_SIZE_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.fontSizes[id]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="letter-font-weight"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.fontWeight}
              </label>
              <select
                id="letter-font-weight"
                value={letterStyle.fontWeight}
                onChange={(e) =>
                  updateLetterSheet((prev) => ({
                    ...prev,
                    fontWeight: e.target
                      .value as LetterSheetCustomization["fontWeight"],
                  }))
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {LETTER_FONT_WEIGHT_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.fontWeights[id]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="letter-ink-color"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.inkColor}
              </label>
              <select
                id="letter-ink-color"
                value={letterStyle.textColor}
                onChange={(e) =>
                  updateLetterSheet((prev) => ({
                    ...prev,
                    textColor: e.target
                      .value as LetterSheetCustomization["textColor"],
                  }))
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {LETTER_TEXT_COLOR_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.inkColors[id]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Alignment, Line Spacing, Margins */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="letter-text-align"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.textAlign}
              </label>
              <select
                id="letter-text-align"
                value={letterStyle.textAlign}
                onChange={(e) =>
                  updateLetterSheet((prev) => ({
                    ...prev,
                    textAlign: e.target
                      .value as LetterSheetCustomization["textAlign"],
                  }))
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {LETTER_TEXT_ALIGN_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.alignments[id]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="letter-line-spacing"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.lineSpacing}
              </label>
              <select
                id="letter-line-spacing"
                value={letterStyle.lineSpacing}
                onChange={(e) =>
                  updateLetterSheet((prev) => ({
                    ...prev,
                    lineSpacing: e.target
                      .value as LetterSheetCustomization["lineSpacing"],
                  }))
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {LETTER_LINE_SPACING_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.lineSpacings[id]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="letter-margins"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.margins}
              </label>
              <select
                id="letter-margins"
                value={letterStyle.marginSize}
                onChange={(e) =>
                  updateLetterSheet((prev) => ({
                    ...prev,
                    marginSize: e.target
                      .value as LetterSheetCustomization["marginSize"],
                  }))
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {LETTER_MARGIN_SIZE_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.marginSizes[id]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Borders, Corner Art, Flourish, Signature & Date Style */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label
                htmlFor="letter-border"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.letterBorder}
              </label>
              <select
                id="letter-border"
                value={letterStyle.borderStyle}
                onChange={(e) =>
                  updateLetterSheet((prev) => ({
                    ...prev,
                    borderStyle: e.target
                      .value as LetterSheetCustomization["borderStyle"],
                  }))
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {LETTER_BORDER_STYLE_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.letterBorders[id]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="letter-corner"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.cornerArt}
              </label>
              <select
                id="letter-corner"
                value={letterStyle.cornerIllustration}
                onChange={(e) =>
                  updateLetterSheet((prev) => ({
                    ...prev,
                    cornerIllustration: e.target
                      .value as LetterSheetCustomization["cornerIllustration"],
                  }))
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {LETTER_CORNER_ILLUSTRATION_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.cornerArts[id]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="letter-flourish"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.flourish}
              </label>
              <select
                id="letter-flourish"
                value={letterStyle.smallDecoration}
                onChange={(e) =>
                  updateLetterSheet((prev) => ({
                    ...prev,
                    smallDecoration: e.target
                      .value as LetterSheetCustomization["smallDecoration"],
                  }))
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {LETTER_SMALL_DECORATION_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.flourishes[id]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="letter-signature-align"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.signatureAlign}
              </label>
              <select
                id="letter-signature-align"
                value={letterStyle.signatureAlign}
                onChange={(e) =>
                  updateLetterSheet((prev) => ({
                    ...prev,
                    signatureAlign: e.target
                      .value as LetterSheetCustomization["signatureAlign"],
                  }))
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {LETTER_SIGNATURE_ALIGN_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.alignments[id]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="letter-date-style"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.dateStyle}
              </label>
              <select
                id="letter-date-style"
                value={letterStyle.dateStyle}
                onChange={(e) =>
                  updateLetterSheet((prev) => ({
                    ...prev,
                    dateStyle: e.target
                      .value as LetterSheetCustomization["dateStyle"],
                  }))
                }
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {LETTER_DATE_STYLE_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.dateStyles[id]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Atmosphere: Background, Ambient Illustrations, Opening Animation */}
          <div className="grid gap-3 border-t border-[#c8a26b]/20 pt-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="theme-background"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.background}
              </label>
              <select
                id="theme-background"
                value={theme.backgroundStyle}
                onChange={(e) =>
                  updateField(
                    "backgroundStyle",
                    e.target.value as ExperienceBackgroundStyle
                  )
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {BACKGROUND_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.backgrounds[id]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="theme-illustration"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.illustrations}
              </label>
              <select
                id="theme-illustration"
                value={theme.illustration}
                onChange={(e) =>
                  updateField(
                    "illustration",
                    e.target.value as ExperienceIllustration
                  )
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {ILLUSTRATION_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.illustrationLabels[id]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="theme-animation"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.animation}
              </label>
              <select
                id="theme-animation"
                value={theme.animationStyle}
                onChange={(e) =>
                  updateField(
                    "animationStyle",
                    e.target.value as ExperienceAnimationStyle
                  )
                }
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              >
                {ANIMATION_IDS.map((id) => (
                  <option key={id} value={id}>
                    {copy.animations[id]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
