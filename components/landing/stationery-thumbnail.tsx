import { Flower2, Sparkles } from "lucide-react";
import { WaxSeal } from "@/components/artifact/wax-seal";
import type { WaxSealColor } from "@/lib/experiences/artifact";
import { getTypographySpec } from "@/lib/experiences/typography";
import type { ExperienceTheme } from "@/lib/experiences/types";

interface StationeryThumbnailProps {
  theme: ExperienceTheme;
  recipient: string;
  excerpt: string;
  compact?: boolean;
}

const PAPER_PALETTES: Record<
  ExperienceTheme["paperTone"],
  {
    bg: string;
    sheetBg: string;
    border: string;
    text: string;
    muted: string;
    rule: string;
    sealColor: WaxSealColor;
  }
> = {
  ivory: {
    bg: "#f6efe6",
    sheetBg: "#fffcf8",
    border: "rgba(200, 162, 107, 0.42)",
    text: "#2d1f24",
    muted: "#57444a",
    rule: "rgba(200, 162, 107, 0.35)",
    sealColor: "crimson",
  },
  blush: {
    bg: "#f7dfe3",
    sheetBg: "#fdf3f4",
    border: "rgba(184, 83, 107, 0.35)",
    text: "#2d1f24",
    muted: "#57444a",
    rule: "rgba(184, 83, 107, 0.25)",
    sealColor: "blush",
  },
  parchment: {
    bg: "#ede1d2",
    sheetBg: "#faf3e8",
    border: "rgba(154, 116, 61, 0.4)",
    text: "#2d1f24",
    muted: "#57444a",
    rule: "rgba(154, 116, 61, 0.28)",
    sealColor: "champagne",
  },
  sage: {
    bg: "#e1ebe0",
    sheetBg: "#f6faf5",
    border: "rgba(83, 103, 79, 0.35)",
    text: "#233021",
    muted: "#4a5c47",
    rule: "rgba(83, 103, 79, 0.26)",
    sealColor: "sage",
  },
  midnight: {
    bg: "#1f1c2e",
    sheetBg: "#28243a",
    border: "rgba(222, 196, 154, 0.4)",
    text: "#fcf8f3",
    muted: "#dfd6e4",
    rule: "rgba(222, 196, 154, 0.28)",
    sealColor: "champagne",
  },
};

export function StationeryThumbnail({
  theme,
  recipient,
  excerpt,
  compact = false,
}: StationeryThumbnailProps) {
  const palette = PAPER_PALETTES[theme.paperTone] ?? PAPER_PALETTES.ivory;
  const typo = getTypographySpec(theme.typography);
  const sealColor =
    theme.envelopeStyle?.waxSeal?.color ?? palette.sealColor;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border ${
        compact ? "p-3.5" : "p-4 sm:p-5"
      }`}
      style={{
        backgroundColor: palette.bg,
        borderColor: palette.border,
      }}
    >
      {/* Subtle botanical or starlight motif */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 right-3 opacity-45"
        style={{ color: palette.muted }}
      >
        {theme.illustration === "constellations" ? (
          <Sparkles className="h-4 w-4" />
        ) : (
          <Flower2 className="h-4 w-4" />
        )}
      </div>

      {/* Miniature cotton paper sheet */}
      <div
        className="relative rounded-xl border px-4 py-3.5 shadow-xs"
        style={{
          backgroundColor: palette.sheetBg,
          borderColor: palette.rule,
          color: palette.text,
        }}
      >
        <p
          className={`${typo.headingClass} truncate pr-6 text-base font-semibold sm:text-lg`}
          style={{ color: palette.text }}
        >
          {recipient}
        </p>

        <div
          aria-hidden="true"
          className="my-2 h-px w-10"
          style={{ backgroundColor: palette.rule }}
        />

        <p
          className={`${typo.bodyClass} line-clamp-2 !text-sm leading-relaxed`}
          style={{ color: palette.muted }}
        >
          {excerpt}
        </p>

        <div className="mt-3 flex items-center justify-between gap-2">
          <span
            aria-hidden="true"
            className="h-px flex-1"
            style={{ backgroundColor: palette.rule }}
          />
          <WaxSeal
            size="xs"
            config={{
              color: sealColor,
              shape: "classic-round",
              emblem:
                theme.illustration === "roses"
                  ? "flower"
                  : theme.illustration === "constellations"
                    ? "monogram"
                    : "heart",
              emblemText: theme.illustration === "constellations" ? "✦" : "EL",
            }}
          />
        </div>
      </div>
    </div>
  );
}
