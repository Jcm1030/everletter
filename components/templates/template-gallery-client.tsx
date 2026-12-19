"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { StationeryThumbnail } from "@/components/landing/stationery-thumbnail";
import { OccasionIcon } from "@/components/ui/occasion-icon";
import type { ExperiencePreset, ExperienceTheme } from "@/lib/experiences/types";
import type { Locale } from "@/lib/i18n";
import {
  getOccasionDisplayName,
  getOccasionNameBySlugOrName,
  getOccasionTagline,
  type OccasionCategory,
} from "@/lib/occasions";

type GalleryScope = "all" | "experiences" | "occasions";

interface TemplateGalleryClientProps {
  locale: Locale;
  occasions: OccasionCategory[];
  presets: ExperiencePreset[];
  initialOccasionSlug?: string;
  invalidOccasionSlug?: string | null;
  initialQuery?: string;
}

function getOccasionPreviewTheme(slug: string): ExperienceTheme {
  switch (slug) {
    case "romantic-love":
      return {
        paperTone: "blush",
        accentColor: "rose",
        typography: "serif",
        backgroundStyle: "watercolor-garden",
        illustration: "roses",
        animationStyle: "cinematic-bloom",
      };
    case "anniversary-monthsary":
      return {
        paperTone: "midnight",
        accentColor: "champagne",
        typography: "editorial",
        backgroundStyle: "starry-dusk",
        illustration: "constellations",
        animationStyle: "starlight-drift",
      };
    case "birthday-greetings":
      return {
        paperTone: "ivory",
        accentColor: "champagne",
        typography: "serif",
        backgroundStyle: "watercolor-garden",
        illustration: "roses",
        animationStyle: "cinematic-bloom",
      };
    case "friendship-family":
    case "best-friends":
      return {
        paperTone: "sage",
        accentColor: "sage",
        typography: "editorial",
        backgroundStyle: "botanical-mist",
        illustration: "pressed-botanicals",
        animationStyle: "gentle-fade",
      };
    default:
      return {
        paperTone: "parchment",
        accentColor: "plum",
        typography: "literary",
        backgroundStyle: "warm-parchment",
        illustration: "wax-seal-minimal",
        animationStyle: "gentle-fade",
      };
  }
}

export function TemplateGalleryClient({
  locale,
  occasions,
  presets,
  initialOccasionSlug = "all",
  invalidOccasionSlug = null,
  initialQuery = "",
}: TemplateGalleryClientProps) {
  const isFil = locale === "fil";
  const [selectedOccasion, setSelectedOccasion] = useState<string>(
    initialOccasionSlug
  );
  const [scope, setScope] = useState<GalleryScope>("all");
  const [query, setQuery] = useState<string>(initialQuery);

  const selectedOccasionObj = useMemo(
    () => occasions.find((item) => item.slug === selectedOccasion) ?? null,
    [occasions, selectedOccasion]
  );

  const normalizedQuery = query.trim().toLowerCase();

  const filteredOccasions = useMemo(() => {
    if (scope === "experiences") return [];
    return occasions.filter((item) => {
      if (selectedOccasion !== "all" && item.slug !== selectedOccasion) {
        return false;
      }
      if (!normalizedQuery) return true;
      const haystack = [
        item.name,
        item.filName,
        item.tagline,
        item.filTagline,
        item.sampleTitle,
        item.sampleExcerpt,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [occasions, scope, selectedOccasion, normalizedQuery]);

  const filteredPresets = useMemo(() => {
    if (scope === "occasions") return [];
    return presets.filter((preset) => {
      if (selectedOccasionObj) {
        const matchesOccasion =
          preset.occasion.toLowerCase() ===
            selectedOccasionObj.name.toLowerCase() ||
          preset.occasion.toLowerCase() ===
            selectedOccasionObj.slug.toLowerCase();
        if (!matchesOccasion) {
          return false;
        }
      }
      if (!normalizedQuery) return true;
      const haystack = [
        preset.name,
        preset.occasion,
        preset.summary,
        preset.recipient,
        ...preset.interactiveElements.map((el) => `${el.title} ${el.type}`),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [presets, scope, selectedOccasionObj, normalizedQuery]);

  const totalMatches = filteredPresets.length + filteredOccasions.length;

  const resetFilters = () => {
    setSelectedOccasion("all");
    setScope("all");
    setQuery("");
  };

  return (
    <div className="mt-8">
      {invalidOccasionSlug && (
        <div
          role="status"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c8a26b]/45 bg-[#f6efe6] px-4 py-3 text-sm text-[#57444a]"
        >
          <span>
            {isFil
              ? `Walang nahanap na okasyon para sa “${invalidOccasionSlug}”. Ipinapakita ang lahat ng template.`
              : `No occasion matched “${invalidOccasionSlug}”. Showing all EVERLETTER templates instead.`}
          </span>
          <Link
            href="/templates"
            className="el-focus-ring text-xs font-semibold text-[#9b3b54] underline underline-offset-4"
          >
            {isFil ? "Ipakita lahat" : "View all templates"}
          </Link>
        </div>
      )}

      {/* Search & Scope Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6b585f]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={
              isFil
                ? "Maghanap ng template o okasyon"
                : "Search templates or occasions"
            }
            placeholder={
              isFil
                ? "Maghanap ng disenyo, rosas, time capsule, o okasyon..."
                : "Search templates, keepsakes, or occasions..."
            }
            className="el-input pl-10 pr-10"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={isFil ? "I-clear ang paghahanap" : "Clear search"}
              className="el-focus-ring absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[#6b585f] hover:bg-[#f6efe6] hover:text-[#2d1f24]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Content Scope Filter */}
        <div
          role="group"
          aria-label={isFil ? "Uri ng template" : "Filter template type"}
          className="flex flex-wrap items-center gap-2"
        >
          {(
            [
              {
                id: "all",
                label: isFil ? "Lahat" : "All Designs",
              },
              {
                id: "experiences",
                label: isFil ? "Mga Karanasan" : "Ready-Made Experiences",
              },
              {
                id: "occasions",
                label: isFil ? "Ayon sa Okasyon" : "Occasion Starters",
              },
            ] as const
          ).map((tab) => {
            const active = scope === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setScope(tab.id)}
                className={`el-focus-ring inline-flex min-h-[44px] items-center rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#2d1f24] text-[#fcf8f3]"
                    : "border border-[#c8a26b]/40 bg-[#fffcf8] text-[#57444a] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Horizontal Mobile / Wrapped Desktop Occasion Filter Bar */}
      <div
        role="group"
        aria-label={isFil ? "I-filter ayon sa okasyon" : "Filter by occasion"}
        className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
      >
        <button
          type="button"
          onClick={() => setSelectedOccasion("all")}
          aria-pressed={selectedOccasion === "all"}
          className={`el-focus-ring inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
            selectedOccasion === "all"
              ? "bg-[#9b3b54] text-[#fcf8f3]"
              : "border border-[#c8a26b]/40 bg-[#fffcf8] text-[#57444a] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
          }`}
        >
          <OccasionIcon slugOrName="all" className="h-3.5 w-3.5 shrink-0" />
          <span>{isFil ? "Lahat ng okasyon" : "All occasions"}</span>
        </button>

        {occasions.map((category) => {
          const isActive = selectedOccasion === category.slug;
          return (
            <button
              key={category.slug}
              type="button"
              onClick={() => setSelectedOccasion(category.slug)}
              aria-pressed={isActive}
              className={`el-focus-ring inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-[#9b3b54] text-[#fcf8f3]"
                  : "border border-[#c8a26b]/40 bg-[#fffcf8] text-[#57444a] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
              }`}
            >
              <OccasionIcon
                slugOrName={category.slug}
                className="h-3.5 w-3.5 shrink-0"
              />
              <span>{getOccasionDisplayName(category, locale)}</span>
            </button>
          );
        })}
      </div>

      {/* Empty State */}
      {totalMatches === 0 ? (
        <div className="el-card surface-warm mt-10 p-10 text-center">
          <Sparkles
            className="mx-auto h-7 w-7 text-[#9a743d]"
            aria-hidden="true"
          />
          <h2 className="font-display mt-3 text-2xl font-semibold text-[#2d1f24]">
            {isFil ? "Walang nahanap na template" : "No matching templates found"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#57444a]">
            {isFil
              ? "Subukang ibalik ang lahat ng okasyon o maghanap ng ibang salita."
              : "Try clearing your search or switching back to all occasions to browse every design."}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="el-btn-primary mt-6 px-6 py-2.5 text-sm"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{isFil ? "I-reset ang mga filter" : "Reset filters"}</span>
          </button>
        </div>
      ) : (
        <>
          {/* Ready-Made Interactive Experiences */}
          {filteredPresets.length > 0 && (
            <section
              aria-labelledby="gallery-experiences-heading"
              className="mt-10"
            >
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
                  {isFil ? "Interaktibong Keepsake" : "Interactive Experiences"}
                </p>
                <h2
                  id="gallery-experiences-heading"
                  className="font-display mt-1.5 text-3xl font-semibold text-[#2d1f24]"
                >
                  {isFil
                    ? "Mga handang interaktibong karanasan"
                    : "Ready-made interactive experiences"}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#57444a]">
                  {isFil
                    ? "Mga kumpletong karanasan na may bulaklak, scratch card, flip card, at tanong—handang iayon sa studio."
                    : "Complete starting experiences with flowers, scratch cards, flip cards, gifts, and prompts."}
                </p>
              </div>

              <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPresets.map((preset) => {
                  const excerpt = preset.body.split("\n\n")[0] ?? preset.body;
                  const keepsakeCount = preset.interactiveElements.length;
                  const keepsakeLabel = isFil
                    ? `${keepsakeCount} na keepsake`
                    : keepsakeCount === 1
                      ? "1 keepsake"
                      : `${keepsakeCount} keepsakes`;

                  return (
                    <article
                      key={preset.slug}
                      className="el-card flex flex-col justify-between p-5 transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <div>
                        <StationeryThumbnail
                          theme={preset.theme}
                          recipient={preset.recipient}
                          excerpt={excerpt}
                          compact
                        />

                        <div className="mt-4 flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.16em]">
                          <span className="text-[#9b3b54]">
                            {getOccasionNameBySlugOrName(preset.occasion, locale)}
                          </span>
                          <span className="text-[#53674f]">{keepsakeLabel}</span>
                        </div>

                        <h3 className="font-display mt-1.5 text-2xl font-semibold text-[#2d1f24]">
                          {preset.name}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[#57444a]">
                          {preset.summary}
                        </p>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#c8a26b]/20 pt-4">
                        <Link
                          href={`/letter/${preset.slug}?from=/templates`}
                          className="el-focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-4 py-2 text-xs font-semibold text-[#7c2b41] transition-colors hover:border-[#9b3b54]/55 hover:bg-[#fdf3f4]"
                        >
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isFil ? "I-preview" : "Preview"}</span>
                        </Link>
                        <Link
                          href={`/create?preset=${preset.slug}`}
                          className="el-focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2 text-xs font-semibold text-[#9b3b54] hover:text-[#7c2b41]"
                        >
                          <span>
                            {isFil ? "Gamitin ang Template" : "Use Template"}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Occasion Starter Designs */}
          {filteredOccasions.length > 0 && (
            <section
              aria-labelledby="gallery-occasions-heading"
              className={
                filteredPresets.length > 0
                  ? "mt-16 border-t border-[#c8a26b]/25 pt-12"
                  : "mt-10"
              }
            >
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#53674f]">
                  {isFil ? "Ayon sa Okasyon" : "Occasion Starters"}
                </p>
                <h2
                  id="gallery-occasions-heading"
                  className="font-display mt-1.5 text-3xl font-semibold text-[#2d1f24]"
                >
                  {isFil
                    ? "Mga disenyo ayon sa damdamin at okasyon"
                    : "Curated stationery for every occasion"}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#57444a]">
                  {isFil
                    ? "Mga piling tono ng papel at panimulang liham na puwede mong iayon sa iyong kuwento."
                    : "Classic stationery pairings tailored for meaningful moments, ready to customize in the studio."}
                </p>
              </div>

              <div className="mt-7 grid gap-6 md:grid-cols-2">
                {filteredOccasions.map((occasion) => {
                  const previewTheme = getOccasionPreviewTheme(occasion.slug);
                  return (
                    <article
                      key={occasion.slug}
                      className="el-card flex flex-col justify-between p-6"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9b3b54]">
                            {getOccasionDisplayName(occasion, locale)}
                          </span>
                          <span
                            aria-hidden="true"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#c8a26b]/35"
                            style={{
                              backgroundColor: occasion.paperBg,
                              color: occasion.accentColor,
                            }}
                          >
                            <OccasionIcon
                              slugOrName={occasion.slug}
                              className="h-4 w-4"
                            />
                          </span>
                        </div>

                        <div className="mt-4">
                          <StationeryThumbnail
                            theme={previewTheme}
                            recipient={occasion.sampleTitle}
                            excerpt={occasion.sampleExcerpt}
                          />
                        </div>

                        <p className="mt-4 text-sm leading-relaxed text-[#57444a]">
                          {getOccasionTagline(occasion, locale)}
                        </p>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#c8a26b]/20 pt-4">
                        <Link
                          href={`/letter/${occasion.slug}?from=/templates`}
                          className="el-focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-4 py-2 text-xs font-semibold text-[#7c2b41] transition-colors hover:border-[#9b3b54]/50 hover:bg-[#fdf3f4]"
                        >
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isFil ? "I-preview" : "Preview"}</span>
                        </Link>
                        <Link
                          href={`/create?occasion=${occasion.slug}`}
                          className="el-focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-[#9b3b54] hover:text-[#7c2b41]"
                        >
                          <span>
                            {isFil ? "Gamitin ang Template" : "Use Template"}
                          </span>
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
