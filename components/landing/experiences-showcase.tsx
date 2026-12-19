import Link from "next/link";
import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import { StationeryThumbnail } from "@/components/landing/stationery-thumbnail";
import { getExperiencePresets } from "@/lib/experiences/presets";
import { getOccasionNameBySlugOrName } from "@/lib/occasions";
import { dictionaries, type Locale } from "@/lib/i18n";

interface ExperiencesShowcaseProps {
  locale?: Locale;
}

const FEATURED_SLUGS = [
  "blooming-love",
  "our-little-universe",
  "secret-adventure",
  "time-capsule",
  "memory-scrapbook",
  "birthday-surprise",
] as const;

export function ExperiencesShowcase({
  locale = "en",
}: ExperiencesShowcaseProps) {
  const t = dictionaries[locale].experiencesShowcase;
  const presets = getExperiencePresets(locale);
  const featuredPresets = FEATURED_SLUGS.map((slug) =>
    presets.find((preset) => preset.slug === slug)
  ).filter((preset): preset is NonNullable<typeof preset> => Boolean(preset));

  return (
    <section
      id="ready-made-experiences"
      aria-labelledby="experiences-showcase-heading"
      className="surface-warm scroll-mt-20 border-b border-[#c8a26b]/22"
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
              <span className="h-px w-8 bg-[#c8a26b]" aria-hidden="true" />
              <span>{t.eyebrow}</span>
            </p>
            <h2
              id="experiences-showcase-heading"
              className="font-display mt-3 text-balance text-3xl font-semibold leading-[1.12] text-[#2d1f24] sm:text-4xl lg:text-[2.6rem]"
            >
              {t.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#57444a]">
              {t.subtitle}
            </p>
          </div>

          <Link
            href="/templates"
            className="el-btn-secondary shrink-0 self-start px-6 py-2.5 text-sm lg:self-auto"
          >
            <span>{t.exploreAll}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Horizontal swipe carousel on mobile, 3-column editorial grid on desktop */}
        <div className="no-scrollbar -mx-4 mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3">
          {featuredPresets.map((preset) => {
            const excerpt = preset.body.split("\n\n")[0] ?? preset.body;
            const occasionLabel = getOccasionNameBySlugOrName(
              preset.occasion,
              locale
            );
            const keepsakeSummary = t.keepsakesLabel(
              preset.interactiveElements.length
            );

            return (
              <article
                key={preset.slug}
                className="el-card flex w-[84vw] max-w-[340px] shrink-0 snap-start flex-col justify-between p-5 transition-transform duration-200 hover:-translate-y-0.5 md:w-auto md:max-w-none md:shrink"
              >
                <div>
                  <StationeryThumbnail
                    theme={preset.theme}
                    recipient={preset.recipient}
                    excerpt={excerpt}
                    compact
                  />

                  <div className="mt-4 flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.15em]">
                    <span className="text-[#9b3b54]">{occasionLabel}</span>
                    <span className="text-[#53674f]">{keepsakeSummary}</span>
                  </div>

                  <h3 className="font-display mt-1.5 text-2xl font-semibold text-[#2d1f24]">
                    {preset.name}
                  </h3>

                  <p className="mt-1.5 text-sm leading-relaxed text-[#57444a]">
                    {preset.summary}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#c8a26b]/20 pt-4">
                  <Link
                    href={`/letter/${preset.slug}?from=/`}
                    className="el-focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-4 py-2 text-xs font-semibold text-[#7c2b41] transition-colors hover:border-[#9b3b54]/55 hover:bg-[#fdf3f4]"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.previewLabel}</span>
                  </Link>

                  <Link
                    href={`/create?preset=${preset.slug}`}
                    className="el-focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2 text-xs font-semibold text-[#9b3b54] transition-colors hover:text-[#7c2b41]"
                  >
                    <span>{t.useExperienceLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
