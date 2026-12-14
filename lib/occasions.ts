import type { Locale } from "@/lib/i18n";

export interface OccasionCategory {
  slug: string;
  name: string;
  filName: string;
  tagline: string;
  filTagline: string;
  paperBg: string;
  accentColor: string;
  sampleTitle: string;
  sampleExcerpt: string;
}

export const OCCASION_CATEGORIES: OccasionCategory[] = [
  {
    slug: "romantic-love",
    name: "Romantic & Love",
    filName: "Romantiko at Pag-ibig",
    tagline: "Warm paper, a wax seal, and honest words for someone you love.",
    filTagline: "Mainit na papel, wax seal, at tapat na pagmamahal.",
    paperBg: "#fdf3f4",
    accentColor: "#9b3b54",
    sampleTitle: "For the person who makes ordinary nights feel like home",
    sampleExcerpt:
      "Even on regular Tuesdays, hearing you laugh from the kitchen reminds me why I still save every little note you leave me.",
  },
  {
    slug: "best-friends",
    name: "Best Friends",
    filName: "Matalik na Kaibigan",
    tagline: "Inside jokes, late-night talks, and friends who feel like family.",
    filTagline: "Mga biruan, kuwentuhan sa gabi, at matatag na pagkakaibigan.",
    paperBg: "#fcf8f3",
    accentColor: "#b8536b",
    sampleTitle: "For every late-night call and every mess we laughed through",
    sampleExcerpt:
      "Our lives keep getting busier, yet we still pick up right where we left off. Thank you for knowing when to joke around and when to just listen.",
  },
  {
    slug: "birthday-greetings",
    name: "Birthday & Greetings",
    filName: "Kaarawan at Pagbati",
    tagline: "Warm gold details and heartfelt birthday wishes worth saving.",
    filTagline: "Gintong detalye at masayang alaala para sa bagong taon.",
    paperBg: "#fbf5eb",
    accentColor: "#a8824c",
    sampleTitle: "A birthday wish for the year ahead of you",
    sampleExcerpt:
      "I hope this year brings you slow mornings, good surprises, and people who show up for you the way you always show up for everyone else.",
  },
  {
    slug: "anniversary-monthsary",
    name: "Anniversary & Monthsary",
    filName: "Anibersaryo at Monthsary",
    tagline: "Shared photos, favorite memories, and promises worth keeping.",
    filTagline: "Mga piling alaala, larawan, at pangakong pinagtitibay.",
    paperBg: "#f9edf0",
    accentColor: "#7c2b41",
    sampleTitle: "Another chapter of choosing each other every day",
    sampleExcerpt:
      "From our very first coffee to the little weekend routines we have now, I still look forward to every ordinary day with you.",
  },
  {
    slug: "apology-appreciation",
    name: "Apology & Appreciation",
    filName: "Paghingi ng Tawad at Pasasalamat",
    tagline: "Honest, unhurried words when being sincere matters most.",
    filTagline: "Taos-pusong salita kapag mahalaga ang katapatan at pasasalamat.",
    paperBg: "#f6efe6",
    accentColor: "#5e4b51",
    sampleTitle: "I am truly sorry, and thank you for your patience",
    sampleExcerpt:
      "I wanted to take a moment to say this properly instead of rushing a quick text. You deserved more care, and I want to do better from here.",
  },
  {
    slug: "just-because",
    name: "Just Because",
    filName: "Walang Okasyon",
    tagline: "A small surprise on an ordinary afternoon.",
    filTagline: "Isang munting sorpresa sa karaniwang araw.",
    paperBg: "#fdf6ef",
    accentColor: "#b8536b",
    sampleTitle: "No big occasion—you just crossed my mind today",
    sampleExcerpt:
      "I walked past your favorite bakery this morning and wished I could drop off something warm along with a quick note to brighten your day.",
  },
  {
    slug: "friendship-family",
    name: "Friendship & Family",
    filName: "Pamilya at Pagkakaibigan",
    tagline: "Warm notes for parents, siblings, and the people who stood by you.",
    filTagline: "Mainit na liham para sa pamilya at mga minamahal.",
    paperBg: "#faf3ea",
    accentColor: "#8f6743",
    sampleTitle: "For all the quiet ways you have always looked out for me",
    sampleExcerpt:
      "I do not say it nearly enough, but so much of what feels steady in my life comes from the patience and kindness you showed me first.",
  },
  {
    slug: "minimalist-vintage",
    name: "Minimalist & Vintage",
    filName: "Minimalist at Vintage",
    tagline: "Simple, timeless paper and classic type without the clutter.",
    filTagline: "Klasikong disenyo at simpleng liham na pangmatagalan.",
    paperBg: "#f5eee5",
    accentColor: "#2d1f24",
    sampleTitle: "A few quiet words meant to last",
    sampleExcerpt:
      "Just a short note, written honestly and sealed properly, so it still feels just as true years from now.",
  },
];

export function getOccasionDisplayName(
  occasion: Pick<OccasionCategory, "name" | "filName">,
  locale: Locale = "en"
): string {
  return locale === "fil" ? occasion.filName : occasion.name;
}

export function getOccasionTagline(
  occasion: Pick<OccasionCategory, "tagline" | "filTagline">,
  locale: Locale = "en"
): string {
  return locale === "fil" ? occasion.filTagline : occasion.tagline;
}

export function getOccasionNameBySlugOrName(
  occasionSlugOrName: string,
  locale: Locale = "en"
): string {
  if (locale !== "fil") {
    const bySlug = OCCASION_CATEGORIES.find(
      (c) => c.slug === occasionSlugOrName
    );
    return bySlug ? bySlug.name : occasionSlugOrName;
  }
  const match = OCCASION_CATEGORIES.find(
    (c) => c.slug === occasionSlugOrName || c.name === occasionSlugOrName
  );
  return match ? match.filName : occasionSlugOrName;
}

