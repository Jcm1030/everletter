"use client";

import { WaxSeal } from "@/components/artifact/wax-seal";
import {
  LETTER_PAPER_PALETTES,
  resolveAccentHex,
  resolveEnvelopeStyle,
  resolveLetterSheetStyle,
} from "@/lib/experiences/artifact";
import type { ExperienceTheme } from "@/lib/experiences/types";
import { getTypographySpec } from "@/lib/experiences/typography";

export interface LetterSignatureProps {
  theme?: Partial<ExperienceTheme> | null;
  closing: string;
  sender: string;
  compact?: boolean;
  showSealStamp?: boolean;
}

export function LetterSignature({
  theme,
  closing,
  sender,
  compact = false,
  showSealStamp = true,
}: LetterSignatureProps) {
  const sheet = resolveLetterSheetStyle(theme);
  const envelope = resolveEnvelopeStyle(theme);
  const palette =
    LETTER_PAPER_PALETTES[sheet.paperColor] ?? LETTER_PAPER_PALETTES.ivory;
  const typography = getTypographySpec(theme?.typography);
  const headingColor = resolveAccentHex(theme?.accentColor, palette.isDark);

  const alignBlock =
    sheet.signatureAlign === "center"
      ? "items-center text-center"
      : sheet.signatureAlign === "right"
        ? "items-end text-right"
        : "items-start text-left";

  const footerLayout =
    sheet.signatureAlign === "center"
      ? "flex-col items-center text-center"
      : sheet.signatureAlign === "right"
        ? "flex-col sm:flex-row-reverse sm:items-end justify-between"
        : "flex-col sm:flex-row sm:items-end justify-between";

  return (
    <footer
      data-signature-align={sheet.signatureAlign}
      className={`border-t flex ${
        compact ? "mt-5 gap-3 pt-3.5" : "mt-10 gap-5 pt-7"
      } ${footerLayout}`}
      style={{ borderColor: palette.border }}
    >
      <div className={`flex flex-col ${alignBlock}`}>
        <p
          className={`${typography.signatureClass} italic ${
            compact ? "text-sm" : "text-xl"
          }`}
          style={{ color: palette.muted }}
        >
          {closing}
        </p>
        <p
          className={`${typography.signatureClass} mt-1 font-semibold ${
            compact ? "text-lg" : "text-3xl"
          }`}
          style={{ color: headingColor }}
        >
          {sender}
        </p>
      </div>

      {showSealStamp && (
        <div
          aria-hidden="true"
          className={
            sheet.signatureAlign === "center"
              ? "mt-1"
              : "self-end sm:self-auto"
          }
        >
          <WaxSeal config={envelope.waxSeal} size={compact ? "xs" : "sm"} />
        </div>
      )}
    </footer>
  );
}
