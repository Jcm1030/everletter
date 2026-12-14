"use client";

import { Envelope } from "@/components/artifact/envelope";
import {
  LETTER_PAPER_PALETTES,
  resolveAccentHex,
  resolveLetterInkColor,
  resolveLetterSheetStyle,
} from "@/lib/experiences/artifact";
import type { ExperienceTheme } from "@/lib/experiences/types";
import { getTypographySpec } from "@/lib/experiences/typography";

export type EnvelopeAnimationPhase =
  | "arrival"
  | "seal-prompt"
  | "flap-open"
  | "emerge"
  | "unfold";

export interface EnvelopeOpeningAnimationProps {
  phase: EnvelopeAnimationPhase;
  theme?: Partial<ExperienceTheme> | null;
  occasionLabel?: string;
  recipient: string;
  body: string;
  reducedMotion?: boolean;
  statusLine?: string;
  sealAriaLabel?: string;
  onSealClick?: () => void;
  className?: string;
}

export function EnvelopeOpeningAnimation({
  phase,
  theme,
  occasionLabel,
  recipient,
  body,
  reducedMotion = false,
  statusLine,
  sealAriaLabel,
  onSealClick,
  className = "",
}: EnvelopeOpeningAnimationProps) {
  const sheet = resolveLetterSheetStyle(theme);
  const paperPalette =
    LETTER_PAPER_PALETTES[sheet.paperColor] ?? LETTER_PAPER_PALETTES.ivory;
  const typography = getTypographySpec(theme?.typography);
  const headingColor = resolveAccentHex(
    theme?.accentColor,
    paperPalette.isDark
  );
  const inkColor = resolveLetterInkColor(sheet.textColor, paperPalette);

  const isFlapOpen =
    phase === "flap-open" || phase === "emerge" || phase === "unfold";
  const isSealBroken = isFlapOpen;
  const isRising = phase === "emerge" || phase === "unfold";
  const isInteractiveSeal =
    Boolean(onSealClick) &&
    (phase === "arrival" || phase === "seal-prompt");

  const risingSheet = (
    <div
      aria-hidden={!isRising}
      data-letter-emerging={isRising ? "true" : "false"}
      className={`absolute inset-x-5 bottom-6 z-10 rounded-2xl border p-5 text-left shadow-xl transition-all duration-700 motion-reduce:transition-none ${
        phase === "unfold"
          ? "h-60 -translate-y-16 scale-y-100 opacity-100 sm:h-64"
          : phase === "emerge"
            ? "letter-rise-paper h-56 -translate-y-12 opacity-100 sm:h-60"
            : phase === "flap-open"
              ? "h-48 -translate-y-3 opacity-95"
              : "h-44 translate-y-4 opacity-0"
      }`}
      style={{
        backgroundColor: paperPalette.bg,
        borderColor: paperPalette.border,
        color: inkColor,
      }}
    >
      {/* Subtle Horizontal Unfolding Fold Crease */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-4 top-1/2 h-px transition-opacity duration-500 ${
          phase === "unfold" ? "opacity-35" : "opacity-15"
        }`}
        style={{ backgroundColor: paperPalette.accentGold }}
      />

      <div
        className="border-b pb-2"
        style={{ borderColor: paperPalette.border }}
      >
        <span
          className={`${typography.headingClass} text-base font-semibold`}
          style={{ color: headingColor }}
        >
          {recipient}
        </span>
      </div>
      <p
        className={`mt-2.5 line-clamp-4 text-xs leading-relaxed sm:text-sm ${typography.bodyClass}`}
        style={{ color: inkColor }}
      >
        {body}
      </p>
    </div>
  );

  return (
    <div
      data-animation-phase={phase}
      className={`mx-auto w-full max-w-sm sm:max-w-md ${
        phase === "arrival" && !reducedMotion ? "envelope-arrive" : ""
      } ${className}`}
    >
      <Envelope
        styleConfig={theme?.envelopeStyle}
        side="back"
        occasionLabel={occasionLabel}
        recipientLabel={recipient}
        isFlapOpen={isFlapOpen}
        isSealBroken={isSealBroken}
        interactiveSeal={isInteractiveSeal}
        pulseSeal={phase === "seal-prompt"}
        reducedMotion={reducedMotion}
        sealAriaLabel={sealAriaLabel}
        onSealClick={onSealClick}
        statusLine={statusLine}
        risingSheet={risingSheet}
        className="h-64 sm:h-72"
      />
    </div>
  );
}
