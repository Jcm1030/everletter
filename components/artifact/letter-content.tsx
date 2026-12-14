"use client";

import { Heart } from "lucide-react";
import {
  LETTER_PAPER_PALETTES,
  resolveAccentHex,
  resolveLetterInkColor,
  resolveLetterSheetStyle,
} from "@/lib/experiences/artifact";
import type { ExperienceTheme } from "@/lib/experiences/types";
import { getTypographySpec } from "@/lib/experiences/typography";

export interface LetterContentProps {
  theme?: Partial<ExperienceTheme> | null;
  occasionLabel?: string;
  sentAtLabel?: string;
  salutation: string;
  body: string;
  placeholderBody?: string;
  compact?: boolean;
  asHeading?: "h1" | "h2" | "p";
}

const FONT_SIZE_CLASSES = {
  sm: {
    salutation: "text-xl sm:text-2xl",
    compactSalutation: "text-base sm:text-lg",
    body: "text-sm sm:text-[15px]",
    compactBody: "text-xs sm:text-sm",
  },
  md: {
    salutation: "text-2xl sm:text-4xl",
    compactSalutation: "text-lg sm:text-xl",
    body: "text-base sm:text-[1.1rem]",
    compactBody: "text-sm sm:text-[15px]",
  },
  lg: {
    salutation: "text-3xl sm:text-[2.5rem]",
    compactSalutation: "text-xl sm:text-2xl",
    body: "text-lg sm:text-[1.25rem]",
    compactBody: "text-base sm:text-[1.05rem]",
  },
} as const;

const WEIGHT_CLASSES = {
  normal: "font-normal",
  medium: "font-medium",
  semibold: "font-semibold",
} as const;

const LINE_SPACING_CLASSES = {
  compact: "leading-[1.52]",
  relaxed: "leading-[1.78]",
  airy: "leading-[2.04]",
} as const;

export function LetterContent({
  theme,
  occasionLabel,
  sentAtLabel,
  salutation,
  body,
  placeholderBody,
  compact = false,
  asHeading = "h1",
}: LetterContentProps) {
  const sheet = resolveLetterSheetStyle(theme);
  const palette =
    LETTER_PAPER_PALETTES[sheet.paperColor] ?? LETTER_PAPER_PALETTES.ivory;
  const typography = getTypographySpec(theme?.typography);
  const headingColor = resolveAccentHex(theme?.accentColor, palette.isDark);
  const bodyInk = resolveLetterInkColor(sheet.textColor, palette);

  const sizes = FONT_SIZE_CLASSES[sheet.fontSize];
  const weightClass = WEIGHT_CLASSES[sheet.fontWeight];
  const spacingClass = LINE_SPACING_CLASSES[sheet.lineSpacing];
  const alignClass =
    sheet.textAlign === "center" ? "text-center mx-auto" : "text-left";

  const trimmedBody = body.trim();
  const displayBody = trimmedBody ? body : placeholderBody ?? "";

  const HeadingTag = asHeading;

  const dateClasses =
    sheet.dateStyle === "italic-serif"
      ? "font-display text-sm italic normal-case tracking-normal"
      : sheet.dateStyle === "gold-accent"
        ? "text-[11px] font-semibold uppercase tracking-[0.18em]"
        : "text-xs uppercase tracking-[0.2em]";

  return (
    <div
      data-letter-align={sheet.textAlign}
      data-letter-size={sheet.fontSize}
      data-letter-spacing={sheet.lineSpacing}
    >
      {/* Letter Meta Header: Occasion & Date */}
      {(occasionLabel || sentAtLabel) && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-xs uppercase tracking-[0.2em] ${
            compact ? "pb-2.5 text-[10px]" : "pb-4"
          }`}
          style={{
            borderColor: palette.border,
            color:
              sheet.dateStyle === "gold-accent"
                ? palette.accentGold
                : palette.muted,
          }}
        >
          <span>{occasionLabel}</span>
          {sentAtLabel && <time className={dateClasses}>{sentAtLabel}</time>}
        </div>
      )}

      {/* Salutation */}
      <HeadingTag
        className={`${typography.headingClass} font-semibold ${
          compact ? `mt-3 ${sizes.compactSalutation}` : `mt-7 ${sizes.salutation}`
        } ${sheet.textAlign === "center" ? "text-center" : "text-left"}`}
        style={{ color: headingColor }}
      >
        {salutation}
      </HeadingTag>

      {/* Optional delicate top ornament divider */}
      {sheet.smallDecoration !== "none" && (
        <div
          aria-hidden="true"
          className={`mt-2 flex items-center gap-2 ${
            sheet.textAlign === "center" ? "justify-center" : "justify-start"
          }`}
          style={{ color: palette.accentGold }}
        >
          <span
            className="h-px w-8 opacity-45"
            style={{ backgroundColor: palette.accentGold }}
          />
          {sheet.smallDecoration === "tiny-hearts" ? (
            <Heart
              className="h-3 w-3 opacity-75"
              fill="currentColor"
              style={{ color: headingColor }}
            />
          ) : sheet.smallDecoration === "gold-flourish" ? (
            <span className="text-xs leading-none opacity-80">✦</span>
          ) : (
            <svg viewBox="0 0 24 12" className="h-3 w-5 opacity-75" fill="none">
              <path
                d="M2 10 Q12 2 22 10"
                stroke={palette.accentGold}
                strokeWidth="1.2"
              />
              <ellipse
                cx="12"
                cy="5"
                rx="3.2"
                ry="1.8"
                fill={palette.accentGold}
                fillOpacity="0.55"
              />
            </svg>
          )}
          <span
            className="h-px w-8 opacity-45"
            style={{ backgroundColor: palette.accentGold }}
          />
        </div>
      )}

      {/* Saved Letter Body */}
      <div
        className={`max-w-2xl whitespace-pre-line ${compact ? "mt-3" : "mt-6"} ${
          typography.bodyClass
        } ${compact ? sizes.compactBody : sizes.body} ${weightClass} ${spacingClass} ${alignClass} ${
          !trimmedBody ? "opacity-70" : ""
        }`}
        style={{ color: bodyInk }}
      >
        {displayBody}
      </div>
    </div>
  );
}
