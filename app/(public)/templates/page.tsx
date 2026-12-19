import { Sparkles } from "lucide-react";
import { TemplateGalleryClient } from "@/components/templates/template-gallery-client";
import { StationeryFonts } from "@/components/typography/stationery-fonts";
import { getExperiencePresets } from "@/lib/experiences/presets";
import { getServerLocale } from "@/lib/i18n-server";
import { OCCASION_CATEGORIES } from "@/lib/occasions";

interface TemplatesPageProps {
  searchParams: Promise<{ occasion?: string; q?: string }>;
}

export const metadata = {
  title: "Templates",
  description:
    "Explore EVERLETTER templates and interactive experiences for every occasion.",
};

export default async function TemplatesPage({
  searchParams,
}: TemplatesPageProps) {
  const params = await searchParams;
  const locale = await getServerLocale();
  const isFil = locale === "fil";
  const presets = getExperiencePresets(locale);

  const requestedSlug =
    typeof params.occasion === "string" ? params.occasion.trim() : "";
  const matchedOccasion = requestedSlug
    ? OCCASION_CATEGORIES.find((item) => item.slug === requestedSlug)
    : undefined;

  const initialOccasionSlug = matchedOccasion ? matchedOccasion.slug : "all";
  const invalidOccasionSlug =
    requestedSlug && requestedSlug !== "all" && !matchedOccasion
      ? requestedSlug
      : null;

  return (
    <div className="surface-ivory">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <StationeryFonts />
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
            <span className="h-px w-8 bg-[#c8a26b]" aria-hidden="true" />
            <Sparkles className="h-3.5 w-3.5 text-[#9a743d]" aria-hidden="true" />
            <span>{isFil ? "Galeriya ng mga Template" : "Template Gallery"}</span>
          </p>
          <h1 className="font-display mt-3 text-4xl font-semibold text-[#2d1f24] sm:text-5xl">
            {isFil
              ? "Mga template para sa bawat damdamin"
              : "Heirloom templates for every feeling"}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#57444a]">
            {isFil
              ? "Pumili ng okasyon o handang karanasan upang i-preview o buksan agad sa studio."
              : "Pick an occasion or interactive experience to preview as your recipient will see it—or customize every detail in the studio."}
          </p>
        </div>

        <TemplateGalleryClient
          locale={locale}
          occasions={OCCASION_CATEGORIES}
          presets={presets}
          initialOccasionSlug={initialOccasionSlug}
          invalidOccasionSlug={invalidOccasionSlug}
          initialQuery={typeof params.q === "string" ? params.q : ""}
        />
      </div>
    </div>
  );
}
