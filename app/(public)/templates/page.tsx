import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { OccasionIcon } from "@/components/ui/occasion-icon";
import { getExperiencePresets } from "@/lib/experiences/presets";
import { getServerLocale } from "@/lib/i18n-server";
import {
  OCCASION_CATEGORIES,
  getOccasionDisplayName,
  getOccasionNameBySlugOrName,
  getOccasionTagline,
} from "@/lib/occasions";

interface TemplatesPageProps {
  searchParams: Promise<{ occasion?: string }>;
}

export const metadata = {
  title: "Templates",
  description:
    "Explore EVERLETTER templates and interactive experiences for every occasion.",
};

export default async function TemplatesPage({ searchParams }: TemplatesPageProps) {
  const params = await searchParams;
  const locale = await getServerLocale();
  const isFil = locale === "fil";
  const presets = getExperiencePresets(locale);
  const activeSlug = params.occasion ?? "all";
  const filtered =
    activeSlug === "all"
      ? OCCASION_CATEGORIES
      : OCCASION_CATEGORIES.filter((item) => item.slug === activeSlug);

  const displayList = filtered.length > 0 ? filtered : OCCASION_CATEGORIES;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-2xl">
        <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
          <Sparkles className="h-3.5 w-3.5 text-[#c8a26b]" aria-hidden="true" />
          <span>{isFil ? "Galeriya ng mga Template" : "Template Gallery"}</span>
        </p>
        <h1 className="font-display mt-3 text-4xl font-semibold text-[#2d1f24] sm:text-5xl">
          {isFil
            ? "Mga template para sa bawat damdamin"
            : "Heirloom templates for every feeling"}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#5e4b51]">
          {isFil
            ? "Pumili ng okasyon o handang karanasan upang i-preview o buksan sa studio."
            : "Pick an occasion or interactive experience to preview—or customize every detail in the studio."}
        </p>
      </div>

      {/* Category Filter Pills */}
      <div className="mt-8 flex flex-wrap gap-2">
        <Link
          href="/templates"
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
            activeSlug === "all"
              ? "bg-[#9b3b54] text-[#fcf8f3]"
              : "border border-[#c8a26b]/35 bg-[#fcf8f3] text-[#5e4b51] hover:border-[#b8536b]/45 hover:text-[#2d1f24]"
          }`}
        >
          <OccasionIcon slugOrName="all" className="h-3.5 w-3.5 shrink-0" />
          <span>{isFil ? "Lahat ng okasyon" : "All occasions"}</span>
        </Link>
        {OCCASION_CATEGORIES.map((category) => (
          <Link
            key={category.slug}
            href={`/templates?occasion=${category.slug}`}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
              activeSlug === category.slug
                ? "bg-[#9b3b54] text-[#fcf8f3]"
                : "border border-[#c8a26b]/35 bg-[#fcf8f3] text-[#5e4b51] hover:border-[#b8536b]/45 hover:text-[#2d1f24]"
            }`}
          >
            <OccasionIcon
              slugOrName={category.slug}
              className="h-3.5 w-3.5 shrink-0"
            />
            <span>{getOccasionDisplayName(category, locale)}</span>
          </Link>
        ))}
      </div>

      {/* Gallery Grid */}
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {displayList.map((occasion) => (
          <article
            key={occasion.slug}
            className="flex flex-col justify-between rounded-3xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-6 letter-card-shadow"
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

              <div
                className="mt-4 rounded-2xl border border-[#c8a26b]/25 p-5"
                style={{ backgroundColor: occasion.paperBg }}
              >
                <h2 className="font-display text-2xl font-semibold text-[#2d1f24]">
                  {occasion.sampleTitle}
                </h2>
                <p className="mt-2.5 font-display text-lg leading-relaxed text-[#5e4b51]">
                  {occasion.sampleExcerpt}
                </p>
              </div>

              <p className="mt-4 text-sm text-[#5e4b51]">
                {getOccasionTagline(occasion, locale)}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#c8a26b]/20 pt-4">
              <Link
                href={`/letter/${occasion.slug}?from=/templates`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-3.5 py-1.5 text-xs font-semibold text-[#7c2b41] transition-colors hover:border-[#9b3b54]/50 hover:bg-[#f7dfe3]/40"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {isFil ? "Buong-screen na pagbubukas" : "Full-screen opening"}
                </span>
              </Link>
              <Link
                href={`/create?occasion=${occasion.slug}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#9b3b54] hover:text-[#7c2b41]"
              >
                <span>{isFil ? "I-edit sa studio" : "Preview in studio"}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </article>
        ))}
      </div>

      {/* Ready-Made Interactive Experiences */}
      <section className="mt-16 border-t border-[#c8a26b]/25 pt-12">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
            {isFil ? "Interaktibong Keepsake" : "Interactive Keepsakes"}
          </p>
          <h2 className="font-display mt-2 text-3xl font-semibold text-[#2d1f24]">
            {isFil
              ? "Mga handang interaktibong karanasan"
              : "Ready-made interactive experiences"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5e4b51]">
            {isFil
              ? "Mga kumpletong karanasan na may bulaklak, scratch card, flip card, at tanong—handang iayon sa studio."
              : "Complete starting experiences with flowers, scratch cards, flip cards, gifts, and prompts."}
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {presets.map((preset) => (
            <article
              key={preset.slug}
              className="flex flex-col justify-between rounded-3xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-5 letter-card-shadow"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6f836a]">
                  {getOccasionNameBySlugOrName(preset.occasion, locale)}
                </p>
                <h3 className="font-display mt-1.5 text-2xl font-semibold text-[#2d1f24]">
                  {preset.name}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#5e4b51]">
                  {preset.summary}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#c8a26b]/20 pt-3.5">
                <Link
                  href={`/letter/${preset.slug}?from=/templates`}
                  className="inline-flex items-center gap-1 rounded-full border border-[#c8a26b]/45 bg-white px-3 py-1.5 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
                >
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>{isFil ? "Buksan" : "Open"}</span>
                </Link>
                <Link
                  href={`/create?preset=${preset.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#9b3b54] hover:text-[#7c2b41]"
                >
                  <span>{isFil ? "I-customize" : "Customize"}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
