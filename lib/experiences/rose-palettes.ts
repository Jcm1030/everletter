import type { RoseColorTheme } from "@/lib/experiences/types";

export interface BotanicalRosePalette {
  id: RoseColorTheme;
  swatch: string;
  deepShadow: string;
  outerDark: string;
  outerMid: string;
  outerLight: string;
  innerDark: string;
  innerMid: string;
  innerLight: string;
  edgeHighlight: string;
  veinStroke: string;
  glowRgba: string;
  coreStamen: string;
}

const PRESET_PALETTES: Record<Exclude<RoseColorTheme, "custom">, BotanicalRosePalette> = {
  "blush-pink": {
    id: "blush-pink",
    swatch: "#e598aa",
    deepShadow: "#6d2438",
    outerDark: "#a6455d",
    outerMid: "#d97b91",
    outerLight: "#f4bbc7",
    innerDark: "#b5526c",
    innerMid: "#e79aae",
    innerLight: "#fbdce2",
    edgeHighlight: "#fff4f6",
    veinStroke: "#8f334a",
    glowRgba: "rgba(231, 154, 174, 0.42)",
    coreStamen: "#eab354",
  },
  ivory: {
    id: "ivory",
    swatch: "#efe2cf",
    deepShadow: "#8d745a",
    outerDark: "#bca489",
    outerMid: "#dfd0bb",
    outerLight: "#f5ede1",
    innerDark: "#c9b398",
    innerMid: "#ece1d2",
    innerLight: "#fcf8f2",
    edgeHighlight: "#ffffff",
    veinStroke: "#a48a6f",
    glowRgba: "rgba(232, 214, 186, 0.45)",
    coreStamen: "#d9a248",
  },
  "deep-red": {
    id: "deep-red",
    swatch: "#9c2237",
    deepShadow: "#3d0713",
    outerDark: "#680f21",
    outerMid: "#9c1e34",
    outerLight: "#c84357",
    innerDark: "#7b1225",
    innerMid: "#b3293f",
    innerLight: "#de6879",
    edgeHighlight: "#f6b2bc",
    veinStroke: "#4d0a17",
    glowRgba: "rgba(180, 44, 67, 0.38)",
    coreStamen: "#ecc064",
  },
  champagne: {
    id: "champagne",
    swatch: "#dfbc95",
    deepShadow: "#7b5333",
    outerDark: "#b18257",
    outerMid: "#d4ab82",
    outerLight: "#efd5b9",
    innerDark: "#bf8f64",
    innerMid: "#e2be99",
    innerLight: "#f9ead8",
    edgeHighlight: "#fffaf2",
    veinStroke: "#966941",
    glowRgba: "rgba(223, 188, 149, 0.42)",
    coreStamen: "#d69438",
  },
  "plum-rose": {
    id: "plum-rose",
    swatch: "#8f4f6b",
    deepShadow: "#381526",
    outerDark: "#5e2540",
    outerMid: "#894262",
    outerLight: "#ba7895",
    innerDark: "#6e2e4c",
    innerMid: "#9e5777",
    innerLight: "#d6a5bb",
    edgeHighlight: "#f4dce7",
    veinStroke: "#47192f",
    glowRgba: "rgba(158, 87, 119, 0.38)",
    coreStamen: "#e6b85c",
  },
};

function clampChannel(val: number): number {
  return Math.max(0, Math.min(255, Math.round(val)));
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function mixHex(
  rgb: [number, number, number],
  target: [number, number, number],
  amount: number
): string {
  const r = clampChannel(rgb[0] + (target[0] - rgb[0]) * amount);
  const g = clampChannel(rgb[1] + (target[1] - rgb[1]) * amount);
  const b = clampChannel(rgb[2] + (target[2] - rgb[2]) * amount);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

export function resolveRosePalette(
  roseColor: RoseColorTheme = "blush-pink",
  customRoseHex?: string
): BotanicalRosePalette {
  if (
    roseColor === "custom" &&
    typeof customRoseHex === "string" &&
    /^#[0-9a-fA-F]{6}$/.test(customRoseHex.trim())
  ) {
    const clean = customRoseHex.trim().toLowerCase();
    const base = parseHex(clean);
    const black: [number, number, number] = [28, 10, 18];
    const white: [number, number, number] = [255, 250, 248];
    return {
      id: "custom",
      swatch: clean,
      deepShadow: mixHex(base, black, 0.62),
      outerDark: mixHex(base, black, 0.34),
      outerMid: clean,
      outerLight: mixHex(base, white, 0.35),
      innerDark: mixHex(base, black, 0.22),
      innerMid: mixHex(base, white, 0.16),
      innerLight: mixHex(base, white, 0.56),
      edgeHighlight: mixHex(base, white, 0.82),
      veinStroke: mixHex(base, black, 0.44),
      glowRgba: `rgba(${base[0]}, ${base[1]}, ${base[2]}, 0.38)`,
      coreStamen: "#e8b658",
    };
  }

  return (
    PRESET_PALETTES[roseColor === "custom" ? "blush-pink" : roseColor] ??
    PRESET_PALETTES["blush-pink"]
  );
}

export const ROSE_COLOR_OPTIONS: Array<{
  id: Exclude<RoseColorTheme, "custom">;
  swatch: string;
}> = [
  { id: "blush-pink", swatch: PRESET_PALETTES["blush-pink"].swatch },
  { id: "ivory", swatch: PRESET_PALETTES.ivory.swatch },
  { id: "deep-red", swatch: PRESET_PALETTES["deep-red"].swatch },
  { id: "champagne", swatch: PRESET_PALETTES.champagne.swatch },
  { id: "plum-rose", swatch: PRESET_PALETTES["plum-rose"].swatch },
];
