"use client";

import type { ReactNode } from "react";
import {
  getLetterTextureClass,
  LETTER_PAPER_PALETTES,
  resolveLetterSheetStyle,
  type LetterCornerIllustration,
} from "@/lib/experiences/artifact";
import type { ExperienceTheme } from "@/lib/experiences/types";

export interface LetterPaperProps {
  theme?: Partial<ExperienceTheme> | null;
  ariaLabel?: string;
  compact?: boolean;
  unfoldReveal?: boolean;
  children: ReactNode;
  className?: string;
}

function CornerIllustrations({
  corner,
  goldColor,
  isDark,
}: {
  corner: LetterCornerIllustration;
  goldColor: string;
  isDark: boolean;
}) {
  if (corner === "none") return null;

  if (corner === "stars") {
    return (
      <>
        <svg
          viewBox="0 0 64 64"
          className="pointer-events-none absolute right-5 top-5 h-10 w-10 opacity-55"
          aria-hidden="true"
        >
          <path
            d="M32 10 L35 27 L52 30 L35 33 L32 50 L29 33 L12 30 L29 27 Z"
            fill={goldColor}
          />
          <circle cx="48" cy="14" r="2.2" fill={goldColor} />
        </svg>
        <svg
          viewBox="0 0 48 48"
          className="pointer-events-none absolute bottom-5 left-5 h-8 w-8 opacity-40"
          aria-hidden="true"
        >
          <path
            d="M24 8 L26 21 L39 23 L26 25 L24 38 L22 25 L9 23 L22 21 Z"
            fill={goldColor}
          />
        </svg>
      </>
    );
  }

  if (corner === "hearts") {
    const heartColor = isDark ? "#dec49a" : "#c96a7e";
    return (
      <>
        <svg
          viewBox="0 0 48 48"
          className="pointer-events-none absolute right-5 top-5 h-8 w-8 opacity-45"
          aria-hidden="true"
        >
          <path
            d="M24 38 C13 30 8 23 8 16.5 C8 12.2 11.4 9 15.6 9 C18.4 9 21 10.6 24 13.5 C27 10.6 29.6 9 32.4 9 C36.6 9 40 12.2 40 16.5 C40 23 35 30 24 38 Z"
            fill="none"
            stroke={heartColor}
            strokeWidth="1.6"
          />
        </svg>
      </>
    );
  }

  if (corner === "leaves") {
    const leafStroke = isDark ? "#a7c0a0" : "#6f836a";
    return (
      <>
        <svg
          viewBox="0 0 80 80"
          className="pointer-events-none absolute right-4 top-4 h-12 w-12 opacity-50"
          aria-hidden="true"
        >
          <path
            d="M68 12 Q46 28 18 52"
            stroke={leafStroke}
            strokeWidth="1.3"
            fill="none"
          />
          <ellipse
            cx="48"
            cy="24"
            rx="8"
            ry="3.4"
            transform="rotate(-28 48 24)"
            fill={leafStroke}
            fillOpacity="0.28"
          />
          <ellipse
            cx="32"
            cy="38"
            rx="7"
            ry="3.2"
            transform="rotate(25 32 38)"
            fill={leafStroke}
            fillOpacity="0.28"
          />
        </svg>
        <svg
          viewBox="0 0 80 80"
          className="pointer-events-none absolute bottom-4 left-4 h-11 w-11 opacity-40"
          aria-hidden="true"
        >
          <path
            d="M12 68 Q34 52 60 28"
            stroke={leafStroke}
            strokeWidth="1.2"
            fill="none"
          />
          <ellipse
            cx="32"
            cy="50"
            rx="7"
            ry="3.2"
            transform="rotate(-32 32 50)"
            fill={leafStroke}
            fillOpacity="0.24"
          />
        </svg>
      </>
    );
  }

  // Default: soft corner watercolor roses
  const roseColor = isDark ? "#e5a6b5" : "#cf7286";
  const leafColor = isDark ? "#a3ba9c" : "#7e9678";
  return (
    <>
      <svg
        viewBox="0 0 80 80"
        className="pointer-events-none absolute right-3.5 top-3.5 h-12 w-12 opacity-60"
        aria-hidden="true"
      >
        <ellipse
          cx="42"
          cy="22"
          rx="9"
          ry="3.6"
          transform="rotate(-18 42 22)"
          fill={leafColor}
          fillOpacity="0.34"
        />
        <circle cx="58" cy="22" r="10" fill={roseColor} fillOpacity="0.26" />
        <circle cx="58" cy="22" r="5.5" fill={roseColor} fillOpacity="0.34" />
      </svg>
      <svg
        viewBox="0 0 80 80"
        className="pointer-events-none absolute bottom-3.5 left-3.5 h-11 w-11 opacity-50"
        aria-hidden="true"
      >
        <ellipse
          cx="34"
          cy="58"
          rx="8"
          ry="3.4"
          transform="rotate(24 34 58)"
          fill={leafColor}
          fillOpacity="0.32"
        />
        <circle cx="22" cy="58" r="9" fill={roseColor} fillOpacity="0.24" />
      </svg>
    </>
  );
}

export function LetterPaper({
  theme,
  ariaLabel,
  compact = false,
  unfoldReveal = false,
  children,
  className = "",
}: LetterPaperProps) {
  const sheet = resolveLetterSheetStyle(theme);
  const palette =
    LETTER_PAPER_PALETTES[sheet.paperColor] ?? LETTER_PAPER_PALETTES.ivory;
  const textureClass = getLetterTextureClass(sheet.texture);

  const paddingClass = compact
    ? sheet.marginSize === "cozy"
      ? "p-4 sm:p-5"
      : sheet.marginSize === "generous"
        ? "p-6 sm:p-8"
        : "p-5 sm:p-6"
    : sheet.marginSize === "cozy"
      ? "p-5 sm:p-7 md:p-9"
      : sheet.marginSize === "generous"
        ? "p-8 sm:p-12 md:p-16"
        : "p-6 sm:p-10 md:p-14";

  const showBorder = sheet.borderStyle !== "none";

  return (
    <article
      aria-label={ariaLabel}
      data-letter-paper-color={sheet.paperColor}
      data-letter-texture={sheet.texture}
      data-letter-margin={sheet.marginSize}
      className={`relative overflow-hidden border shadow-2xl transition-colors duration-200 ${
        compact ? "rounded-2xl" : "rounded-[2rem]"
      } ${textureClass} ${paddingClass} ${
        unfoldReveal ? "letter-unfold-reveal motion-reduce:animate-none" : ""
      } ${className}`}
      style={{
        backgroundColor: palette.bg,
        borderColor: palette.border,
        color: palette.body,
        boxShadow: compact
          ? "0 14px 36px -18px rgba(45, 31, 36, 0.2), 0 2px 10px -2px rgba(200, 162, 107, 0.16)"
          : "0 28px 70px -22px rgba(45, 31, 36, 0.22), 0 4px 18px -4px rgba(200, 162, 107, 0.2)",
      }}
    >
      {/* Decorative Inner Border Frame */}
      {showBorder && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute ${
            compact
              ? "inset-2 rounded-[1.05rem]"
              : "inset-3 rounded-[1.5rem] sm:inset-4"
          }`}
          style={{
            border:
              sheet.borderStyle === "botanical-rule"
                ? `1px dashed ${palette.accentGold}`
                : `1px solid ${palette.accentGold}`,
            opacity: sheet.borderStyle === "double-atelier" ? 0.45 : 0.28,
          }}
        />
      )}
      {sheet.borderStyle === "double-atelier" && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute border ${
            compact
              ? "inset-3 rounded-[0.85rem]"
              : "inset-5 rounded-[1.2rem] sm:inset-6"
          }`}
          style={{
            borderColor: palette.accentGold,
            opacity: 0.24,
          }}
        />
      )}

      {/* Subtle Corner Botanical / Accent Art */}
      <CornerIllustrations
        corner={sheet.cornerIllustration}
        goldColor={palette.accentGold}
        isDark={palette.isDark}
      />

      <div className="relative z-10">{children}</div>
    </article>
  );
}
