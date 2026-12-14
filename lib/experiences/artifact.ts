import type {
  ExperienceAccentColor,
  ExperiencePaperTone,
  ExperienceTheme,
} from "@/lib/experiences/types";

export type EnvelopeBodyColor =
  | "ivory"
  | "blush"
  | "champagne"
  | "parchment"
  | "sage"
  | "midnight";

export type EnvelopeTexture =
  | "smooth-vellum"
  | "linen-cotton"
  | "deckled-paper"
  | "silk-shimmer";

export type EnvelopeBorderStyle =
  | "none"
  | "gold-hairline"
  | "double-filigree"
  | "pressed-frame";

export type EnvelopeBotanicalAccent =
  | "watercolor-roses"
  | "pressed-leaves"
  | "constellation-sprig"
  | "none";

export type WaxSealShape =
  | "classic-round"
  | "scalloped-petal"
  | "square-signet"
  | "heart-medallion";

export type WaxSealColor =
  | "blush"
  | "crimson"
  | "champagne"
  | "sage"
  | "plum"
  | "obsidian";

export type WaxSealEmblem =
  | "heart"
  | "flower"
  | "monogram"
  | "custom"
  | "none";

export interface WaxSealCustomization {
  shape: WaxSealShape;
  color: WaxSealColor;
  emblem: WaxSealEmblem;
  emblemText?: string;
}

export interface EnvelopeCustomization {
  bodyColor: EnvelopeBodyColor;
  texture: EnvelopeTexture;
  borderStyle: EnvelopeBorderStyle;
  botanicalAccent: EnvelopeBotanicalAccent;
  waxSeal: WaxSealCustomization;
}

export type LetterSheetColor =
  | "ivory"
  | "blush"
  | "cream-rose"
  | "parchment"
  | "sage"
  | "midnight";

export type LetterSheetTexture =
  | "smooth-vellum"
  | "cotton-rag"
  | "ruled-stationery"
  | "handmade-grain";

export type LetterFontSize = "sm" | "md" | "lg";
export type LetterFontWeight = "normal" | "medium" | "semibold";
export type LetterTextColor = "auto" | "espresso" | "rosewood" | "slate" | "ivory";
export type LetterTextAlign = "left" | "center";
export type LetterLineSpacing = "compact" | "relaxed" | "airy";
export type LetterMarginSize = "cozy" | "balanced" | "generous";

export type LetterBorderStyle =
  | "none"
  | "hairline-gold"
  | "double-atelier"
  | "botanical-rule";

export type LetterCornerIllustration =
  | "none"
  | "roses"
  | "leaves"
  | "stars"
  | "hearts";

export type LetterSmallDecoration =
  | "none"
  | "botanical-sprig"
  | "tiny-hearts"
  | "gold-flourish";

export type LetterSignatureAlign = "left" | "center" | "right";
export type LetterDateStyle = "minimal" | "italic-serif" | "gold-accent";

export interface LetterSheetCustomization {
  paperColor: LetterSheetColor;
  texture: LetterSheetTexture;
  fontSize: LetterFontSize;
  fontWeight: LetterFontWeight;
  textColor: LetterTextColor;
  textAlign: LetterTextAlign;
  lineSpacing: LetterLineSpacing;
  marginSize: LetterMarginSize;
  borderStyle: LetterBorderStyle;
  cornerIllustration: LetterCornerIllustration;
  smallDecoration: LetterSmallDecoration;
  signatureAlign: LetterSignatureAlign;
  dateStyle: LetterDateStyle;
}

export const ENVELOPE_BODY_COLOR_IDS: EnvelopeBodyColor[] = [
  "ivory",
  "blush",
  "champagne",
  "parchment",
  "sage",
  "midnight",
];

export const ENVELOPE_TEXTURE_IDS: EnvelopeTexture[] = [
  "linen-cotton",
  "smooth-vellum",
  "deckled-paper",
  "silk-shimmer",
];

export const ENVELOPE_BORDER_STYLE_IDS: EnvelopeBorderStyle[] = [
  "gold-hairline",
  "double-filigree",
  "pressed-frame",
  "none",
];

export const ENVELOPE_BOTANICAL_IDS: EnvelopeBotanicalAccent[] = [
  "watercolor-roses",
  "pressed-leaves",
  "constellation-sprig",
  "none",
];

export const WAX_SEAL_SHAPE_IDS: WaxSealShape[] = [
  "classic-round",
  "scalloped-petal",
  "square-signet",
  "heart-medallion",
];

export const WAX_SEAL_COLOR_IDS: WaxSealColor[] = [
  "blush",
  "crimson",
  "champagne",
  "sage",
  "plum",
  "obsidian",
];

export const WAX_SEAL_EMBLEM_IDS: WaxSealEmblem[] = [
  "heart",
  "flower",
  "monogram",
  "custom",
  "none",
];

export const LETTER_SHEET_COLOR_IDS: LetterSheetColor[] = [
  "ivory",
  "blush",
  "cream-rose",
  "parchment",
  "sage",
  "midnight",
];

export const LETTER_SHEET_TEXTURE_IDS: LetterSheetTexture[] = [
  "cotton-rag",
  "smooth-vellum",
  "ruled-stationery",
  "handmade-grain",
];

export const LETTER_FONT_SIZE_IDS: LetterFontSize[] = ["sm", "md", "lg"];
export const LETTER_FONT_WEIGHT_IDS: LetterFontWeight[] = [
  "normal",
  "medium",
  "semibold",
];
export const LETTER_TEXT_COLOR_IDS: LetterTextColor[] = [
  "auto",
  "espresso",
  "rosewood",
  "slate",
  "ivory",
];
export const LETTER_TEXT_ALIGN_IDS: LetterTextAlign[] = ["left", "center"];
export const LETTER_LINE_SPACING_IDS: LetterLineSpacing[] = [
  "compact",
  "relaxed",
  "airy",
];
export const LETTER_MARGIN_SIZE_IDS: LetterMarginSize[] = [
  "cozy",
  "balanced",
  "generous",
];
export const LETTER_BORDER_STYLE_IDS: LetterBorderStyle[] = [
  "hairline-gold",
  "double-atelier",
  "botanical-rule",
  "none",
];
export const LETTER_CORNER_ILLUSTRATION_IDS: LetterCornerIllustration[] = [
  "roses",
  "leaves",
  "stars",
  "hearts",
  "none",
];
export const LETTER_SMALL_DECORATION_IDS: LetterSmallDecoration[] = [
  "botanical-sprig",
  "tiny-hearts",
  "gold-flourish",
  "none",
];
export const LETTER_SIGNATURE_ALIGN_IDS: LetterSignatureAlign[] = [
  "left",
  "center",
  "right",
];
export const LETTER_DATE_STYLE_IDS: LetterDateStyle[] = [
  "minimal",
  "italic-serif",
  "gold-accent",
];

export const DEFAULT_WAX_SEAL_STYLE: WaxSealCustomization = {
  shape: "classic-round",
  color: "blush",
  emblem: "heart",
  emblemText: "",
};

export const DEFAULT_ENVELOPE_STYLE: EnvelopeCustomization = {
  bodyColor: "ivory",
  texture: "linen-cotton",
  borderStyle: "gold-hairline",
  botanicalAccent: "watercolor-roses",
  waxSeal: { ...DEFAULT_WAX_SEAL_STYLE },
};

export const DEFAULT_LETTER_SHEET_STYLE: LetterSheetCustomization = {
  paperColor: "ivory",
  texture: "cotton-rag",
  fontSize: "md",
  fontWeight: "normal",
  textColor: "auto",
  textAlign: "left",
  lineSpacing: "relaxed",
  marginSize: "balanced",
  borderStyle: "hairline-gold",
  cornerIllustration: "roses",
  smallDecoration: "botanical-sprig",
  signatureAlign: "left",
  dateStyle: "minimal",
};

export interface EnvelopePaletteSpec {
  gradient: string;
  flapFill: string;
  linerFill: string;
  pocketBorder: string;
  ink: string;
  muted: string;
  goldAccent: string;
  swatch: string;
  isDark: boolean;
}

export const ENVELOPE_PALETTES: Record<EnvelopeBodyColor, EnvelopePaletteSpec> = {
  ivory: {
    gradient: "linear-gradient(155deg, #fcf9f4 0%, #f5ece0 55%, #ecdecb 100%)",
    flapFill: "#faf5ec",
    linerFill: "#f7e8ea",
    pocketBorder: "rgba(200, 162, 107, 0.48)",
    ink: "#2d1f24",
    muted: "#705d62",
    goldAccent: "#c8a26b",
    swatch: "#f6efe6",
    isDark: false,
  },
  blush: {
    gradient: "linear-gradient(155deg, #fef6f7 0%, #f9e4e8 55%, #f0d2d9 100%)",
    flapFill: "#fdf1f3",
    linerFill: "#fcf7f1",
    pocketBorder: "rgba(201, 146, 142, 0.5)",
    ink: "#2d1f24",
    muted: "#7c5b63",
    goldAccent: "#c8a26b",
    swatch: "#f7dfe3",
    isDark: false,
  },
  champagne: {
    gradient: "linear-gradient(155deg, #fbf5ea 0%, #f3e5cf 55%, #e8d2b2 100%)",
    flapFill: "#f8efe0",
    linerFill: "#fdf8ef",
    pocketBorder: "rgba(182, 142, 82, 0.52)",
    ink: "#2d2219",
    muted: "#6d5c48",
    goldAccent: "#a8824c",
    swatch: "#efe0c6",
    isDark: false,
  },
  parchment: {
    gradient: "linear-gradient(155deg, #f7efe2 0%, #ecdec8 55%, #dfcbb0 100%)",
    flapFill: "#f4ead9",
    linerFill: "#f9f3e7",
    pocketBorder: "rgba(176, 142, 98, 0.5)",
    ink: "#2d1f24",
    muted: "#6e5e4d",
    goldAccent: "#b48a54",
    swatch: "#eadac3",
    isDark: false,
  },
  sage: {
    gradient: "linear-gradient(155deg, #f3f7f1 0%, #e4ece0 55%, #d6e1d1 100%)",
    flapFill: "#eef4eb",
    linerFill: "#f9faf6",
    pocketBorder: "rgba(111, 131, 106, 0.45)",
    ink: "#242c23",
    muted: "#586b54",
    goldAccent: "#a8986b",
    swatch: "#e4ece0",
    isDark: false,
  },
  midnight: {
    gradient: "linear-gradient(155deg, #252a44 0%, #1b1f34 55%, #131626 100%)",
    flapFill: "#282e4a",
    linerFill: "#20253b",
    pocketBorder: "rgba(222, 196, 154, 0.44)",
    ink: "#fcf8f3",
    muted: "#cbb9d0",
    goldAccent: "#dec49a",
    swatch: "#1b1f34",
    isDark: true,
  },
};

export interface WaxSealPaletteSpec {
  gradient: string;
  rimBorder: string;
  emblemColor: string;
  shadow: string;
  swatch: string;
}

export const WAX_SEAL_PALETTES: Record<WaxSealColor, WaxSealPaletteSpec> = {
  blush: {
    gradient: "radial-gradient(circle at 32% 28%, #efc0ca 0%, #d48395 54%, #a85267 100%)",
    rimBorder: "rgba(253, 243, 244, 0.72)",
    emblemColor: "#fdf4f5",
    shadow: "0 10px 22px -6px rgba(168, 82, 103, 0.46)",
    swatch: "#d48395",
  },
  crimson: {
    gradient: "radial-gradient(circle at 32% 28%, #d7798c 0%, #a53d57 54%, #752238 100%)",
    rimBorder: "rgba(247, 223, 227, 0.7)",
    emblemColor: "#fcf8f3",
    shadow: "0 10px 22px -6px rgba(124, 43, 65, 0.52)",
    swatch: "#a53d57",
  },
  champagne: {
    gradient: "radial-gradient(circle at 32% 28%, #eedab4 0%, #c8a26b 56%, #94703c 100%)",
    rimBorder: "rgba(255, 250, 238, 0.76)",
    emblemColor: "#fffaf2",
    shadow: "0 10px 22px -6px rgba(148, 112, 60, 0.48)",
    swatch: "#c8a26b",
  },
  sage: {
    gradient: "radial-gradient(circle at 32% 28%, #b3c4ad 0%, #7d9276 54%, #53664d 100%)",
    rimBorder: "rgba(242, 246, 240, 0.72)",
    emblemColor: "#f7faf6",
    shadow: "0 10px 22px -6px rgba(83, 102, 77, 0.46)",
    swatch: "#7d9276",
  },
  plum: {
    gradient: "radial-gradient(circle at 32% 28%, #b78ca7 0%, #815270 54%, #542f48 100%)",
    rimBorder: "rgba(245, 233, 240, 0.72)",
    emblemColor: "#fcf6fa",
    shadow: "0 10px 22px -6px rgba(84, 47, 72, 0.5)",
    swatch: "#815270",
  },
  obsidian: {
    gradient: "radial-gradient(circle at 32% 28%, #5b6073 0%, #313544 54%, #181b26 100%)",
    rimBorder: "rgba(222, 196, 154, 0.65)",
    emblemColor: "#dec49a",
    shadow: "0 10px 22px -6px rgba(24, 27, 38, 0.55)",
    swatch: "#313544",
  },
};

export interface LetterPaperPaletteSpec {
  bg: string;
  border: string;
  heading: string;
  body: string;
  muted: string;
  accentGold: string;
  isDark: boolean;
  swatch: string;
}

export const LETTER_PAPER_PALETTES: Record<
  LetterSheetColor,
  LetterPaperPaletteSpec
> = {
  ivory: {
    bg: "#fcf8f3",
    border: "rgba(200, 162, 107, 0.42)",
    heading: "#9b3b54",
    body: "#2d1f24",
    muted: "#6f836a",
    accentGold: "#c8a26b",
    isDark: false,
    swatch: "#fcf8f3",
  },
  blush: {
    bg: "#fdf4f5",
    border: "rgba(201, 146, 142, 0.45)",
    heading: "#9b3b54",
    body: "#2d1f24",
    muted: "#7c5b63",
    accentGold: "#c8a26b",
    isDark: false,
    swatch: "#fdf4f5",
  },
  "cream-rose": {
    bg: "#fbf2ef",
    border: "rgba(196, 134, 128, 0.45)",
    heading: "#8e3a4d",
    body: "#2f2023",
    muted: "#7a5e5a",
    accentGold: "#c99f6d",
    isDark: false,
    swatch: "#fbf2ef",
  },
  parchment: {
    bg: "#f8f1e6",
    border: "rgba(200, 162, 107, 0.48)",
    heading: "#8d5836",
    body: "#2d1f24",
    muted: "#756553",
    accentGold: "#b48a54",
    isDark: false,
    swatch: "#f8f1e6",
  },
  sage: {
    bg: "#f2f6f0",
    border: "rgba(111, 131, 106, 0.42)",
    heading: "#485a44",
    body: "#242c23",
    muted: "#5d7258",
    accentGold: "#9e8f66",
    isDark: false,
    swatch: "#f2f6f0",
  },
  midnight: {
    bg: "#191d30",
    border: "rgba(222, 196, 154, 0.42)",
    heading: "#dec49a",
    body: "#fcf8f3",
    muted: "#cbb9d0",
    accentGold: "#dec49a",
    isDark: true,
    swatch: "#191d30",
  },
};

export function resolveEnvelopeStyle(
  theme?: Partial<ExperienceTheme> | null
): EnvelopeCustomization {
  const custom = theme?.envelopeStyle;
  if (!custom) {
    // Harmonize default botanical & color accent gracefully with legacy presets
    const fallbackAccent =
      theme?.backgroundStyle === "starry-dusk"
        ? "constellation-sprig"
        : theme?.illustration === "pressed-botanicals"
          ? "pressed-leaves"
          : DEFAULT_ENVELOPE_STYLE.botanicalAccent;
    return {
      ...DEFAULT_ENVELOPE_STYLE,
      botanicalAccent: fallbackAccent,
      waxSeal: { ...DEFAULT_WAX_SEAL_STYLE },
    };
  }
  return {
    bodyColor: custom.bodyColor ?? DEFAULT_ENVELOPE_STYLE.bodyColor,
    texture: custom.texture ?? DEFAULT_ENVELOPE_STYLE.texture,
    borderStyle: custom.borderStyle ?? DEFAULT_ENVELOPE_STYLE.borderStyle,
    botanicalAccent:
      custom.botanicalAccent ?? DEFAULT_ENVELOPE_STYLE.botanicalAccent,
    waxSeal: {
      shape: custom.waxSeal?.shape ?? DEFAULT_WAX_SEAL_STYLE.shape,
      color: custom.waxSeal?.color ?? DEFAULT_WAX_SEAL_STYLE.color,
      emblem: custom.waxSeal?.emblem ?? DEFAULT_WAX_SEAL_STYLE.emblem,
      emblemText: custom.waxSeal?.emblemText ?? "",
    },
  };
}

export function resolveLetterSheetStyle(
  theme?: Partial<ExperienceTheme> | null
): LetterSheetCustomization {
  const fallbackPaperColor: LetterSheetColor =
    theme?.paperTone ?? DEFAULT_LETTER_SHEET_STYLE.paperColor;
  const fallbackCorner: LetterCornerIllustration =
    theme?.illustration === "constellations"
      ? "stars"
      : theme?.illustration === "pressed-botanicals"
        ? "leaves"
        : DEFAULT_LETTER_SHEET_STYLE.cornerIllustration;

  const custom = theme?.letterStyle;
  if (!custom) {
    return {
      ...DEFAULT_LETTER_SHEET_STYLE,
      paperColor: fallbackPaperColor,
      cornerIllustration: fallbackCorner,
    };
  }

  return {
    paperColor: custom.paperColor ?? fallbackPaperColor,
    texture: custom.texture ?? DEFAULT_LETTER_SHEET_STYLE.texture,
    fontSize: custom.fontSize ?? DEFAULT_LETTER_SHEET_STYLE.fontSize,
    fontWeight: custom.fontWeight ?? DEFAULT_LETTER_SHEET_STYLE.fontWeight,
    textColor: custom.textColor ?? DEFAULT_LETTER_SHEET_STYLE.textColor,
    textAlign: custom.textAlign ?? DEFAULT_LETTER_SHEET_STYLE.textAlign,
    lineSpacing: custom.lineSpacing ?? DEFAULT_LETTER_SHEET_STYLE.lineSpacing,
    marginSize: custom.marginSize ?? DEFAULT_LETTER_SHEET_STYLE.marginSize,
    borderStyle: custom.borderStyle ?? DEFAULT_LETTER_SHEET_STYLE.borderStyle,
    cornerIllustration: custom.cornerIllustration ?? fallbackCorner,
    smallDecoration:
      custom.smallDecoration ?? DEFAULT_LETTER_SHEET_STYLE.smallDecoration,
    signatureAlign:
      custom.signatureAlign ?? DEFAULT_LETTER_SHEET_STYLE.signatureAlign,
    dateStyle: custom.dateStyle ?? DEFAULT_LETTER_SHEET_STYLE.dateStyle,
  };
}

export function resolveAccentHex(
  accent: ExperienceAccentColor | undefined,
  isDarkPaper: boolean
): string {
  if (isDarkPaper) return "#dec49a";
  switch (accent) {
    case "champagne":
      return "#9b753f";
    case "sage":
      return "#485a44";
    case "plum":
      return "#6b3e5b";
    case "rose":
    default:
      return "#9b3b54";
  }
}

export function resolveLetterInkColor(
  textColor: LetterTextColor,
  palette: LetterPaperPaletteSpec
): string {
  switch (textColor) {
    case "espresso":
      return palette.isDark ? "#f2e7dc" : "#2d1f24";
    case "rosewood":
      return palette.isDark ? "#f3cdd5" : "#612737";
    case "slate":
      return palette.isDark ? "#dfe5f0" : "#2b3340";
    case "ivory":
      return palette.isDark ? "#fcf8f3" : "#4a3833";
    case "auto":
    default:
      return palette.body;
  }
}

export function getEnvelopeTextureClass(texture: EnvelopeTexture): string {
  switch (texture) {
    case "linen-cotton":
      return "artifact-texture-linen";
    case "deckled-paper":
      return "artifact-texture-deckled";
    case "silk-shimmer":
      return "artifact-texture-silk";
    case "smooth-vellum":
    default:
      return "artifact-texture-vellum";
  }
}

export function getLetterTextureClass(texture: LetterSheetTexture): string {
  switch (texture) {
    case "cotton-rag":
      return "artifact-texture-linen";
    case "ruled-stationery":
      return "artifact-texture-ruled";
    case "handmade-grain":
      return "artifact-texture-deckled";
    case "smooth-vellum":
    default:
      return "artifact-texture-vellum";
  }
}

export function mapLetterColorToPaperTone(
  color: LetterSheetColor
): ExperiencePaperTone {
  if (color === "cream-rose") return "blush";
  return color;
}
