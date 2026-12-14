import type { ExperienceTypography } from "@/lib/experiences/types";

export interface TypographyStyleSpec {
  id: ExperienceTypography;
  headingClass: string;
  bodyClass: string;
  signatureClass: string;
  specimenClass: string;
}

export const TYPOGRAPHY_IDS: ExperienceTypography[] = [
  "serif",
  "editorial",
  "sans",
  "literary",
  "script",
  "handwritten",
  "typewriter",
  "poetic",
];

export const LETTER_TYPOGRAPHY_SPECS: Record<
  ExperienceTypography,
  TypographyStyleSpec
> = {
  serif: {
    id: "serif",
    headingClass: "font-display italic",
    bodyClass: "font-display text-xl sm:text-[1.4rem]",
    signatureClass: "font-display",
    specimenClass: "font-display italic",
  },
  editorial: {
    id: "editorial",
    headingClass: "font-display",
    bodyClass: "font-sans text-base sm:text-lg leading-relaxed",
    signatureClass: "font-display",
    specimenClass: "font-display",
  },
  sans: {
    id: "sans",
    headingClass: "font-sans tracking-tight",
    bodyClass: "font-sans text-base sm:text-lg",
    signatureClass: "font-sans tracking-tight",
    specimenClass: "font-sans",
  },
  literary: {
    id: "literary",
    headingClass: "font-letter-playfair italic",
    bodyClass: "font-letter-lora text-base sm:text-[1.125rem] leading-relaxed",
    signatureClass: "font-letter-playfair",
    specimenClass: "font-letter-playfair italic",
  },
  script: {
    id: "script",
    headingClass: "font-letter-script",
    bodyClass: "font-letter-lora italic text-base sm:text-[1.15rem] leading-relaxed",
    signatureClass: "font-letter-script",
    specimenClass: "font-letter-script",
  },
  handwritten: {
    id: "handwritten",
    headingClass: "font-letter-handwritten",
    bodyClass: "font-letter-handwritten text-xl sm:text-2xl leading-relaxed",
    signatureClass: "font-letter-handwritten",
    specimenClass: "font-letter-handwritten",
  },
  typewriter: {
    id: "typewriter",
    headingClass: "font-letter-typewriter tracking-tight",
    bodyClass: "font-letter-typewriter text-sm sm:text-base leading-relaxed",
    signatureClass: "font-letter-typewriter",
    specimenClass: "font-letter-typewriter",
  },
  poetic: {
    id: "poetic",
    headingClass: "font-letter-poetic italic",
    bodyClass: "font-letter-lora text-base sm:text-[1.125rem] leading-relaxed",
    signatureClass: "font-letter-poetic",
    specimenClass: "font-letter-poetic",
  },
};

export function getTypographySpec(
  typography: ExperienceTypography | undefined | null
): TypographyStyleSpec {
  if (typography && typography in LETTER_TYPOGRAPHY_SPECS) {
    return LETTER_TYPOGRAPHY_SPECS[typography];
  }
  return LETTER_TYPOGRAPHY_SPECS.serif;
}
