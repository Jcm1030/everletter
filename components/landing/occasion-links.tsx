import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { OccasionIcon } from "@/components/ui/occasion-icon";
import {
  OCCASION_CATEGORIES,
  getOccasionDisplayName,
  getOccasionTagline,
} from "@/lib/occasions";
import { dictionaries, type Locale } from "@/lib/i18n";

interface OccasionLinksProps {
  locale?: Locale;
}

const FEATURED_OCCASIONS = OCCASION_CATEGORIES.slice(0, 7);

export function OccasionLinks({ locale = "en" }: OccasionLinksProps) {
  const t = dictionaries[locale].occasions;

  return (
    <section className="border-b border-[#c8a26b]/20 bg-[#f6efe6]/50">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
              <span className="h-px w-8 bg-[#c8a26b]" aria-hidden="true" />
              <span>{t.eyebrow}</span>
            </p>
            <h2 className="font-display mt-3 text-balance text-3xl font-semibold text-[#2d1f24] sm:text-4xl">
              {t.title}
            </h2>
            <p className="mt-2.5 max-w-2xl text-base leading-relaxed text-[#5e4b51]">
              {t.subtitle}
            </p>
          </div>

          <Link
            href="/templates"
            className="inline-flex min-h-[44px] items-center gap-1.5 self-start border-b border-[#c8a26b]/60 pb-1 text-sm font-semibold text-[#9b3b54] transition-colors hover:border-[#9b3b54] hover:text-[#7c2b41] sm:self-auto"
          >
            <span>{t.exploreLabel}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Curated 7-occasion editorial gallery: 1 signature double-width opener + 6 matching stationery plates */}
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_OCCASIONS.map((occasion, index) => {
            const isHeroOccasion = index === 0;
            return (
              <Link
                key={occasion.slug}
                href={`/templates?occasion=${occasion.slug}`}
                className={`group flex flex-col justify-between rounded-[1.5rem] border border-[#c8a26b]/35 bg-[#fcf8f3] p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#9b3b54]/45 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b] ${
                  isHeroOccasion ? "sm:col-span-2" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#c8a26b]/35"
                      style={{
                        backgroundColor: occasion.paperBg,
                        color: occasion.accentColor,
                      }}
                    >
                      <OccasionIcon
                        slugOrName={occasion.slug}
                        className="h-4.5 w-4.5"
                      />
                    </span>
                    <ArrowUpRight
                      className="h-4 w-4 text-[#856f76] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#9b3b54]"
                      aria-hidden="true"
                    />
                  </div>

                  <h3 className="font-display mt-5 text-2xl font-semibold text-[#2d1f24]">
                    {getOccasionDisplayName(occasion, locale)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5e4b51]">
                    {getOccasionTagline(occasion, locale)}
                  </p>
                </div>

                <div
                  className="mt-6 rounded-xl border border-[#c8a26b]/25 px-4 py-3 font-display text-base italic text-[#5e4b51]"
                  style={{ backgroundColor: occasion.paperBg }}
                >
                  “{occasion.sampleTitle}”
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
