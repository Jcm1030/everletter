import { LocaleUrlSync } from "@/components/i18n/locale-provider";
import { BrandStory } from "@/components/landing/brand-story";
import { BeyondOrdinary } from "@/components/landing/beyond-ordinary";
import { FinalCta } from "@/components/landing/final-cta";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { OccasionLinks } from "@/components/landing/occasion-links";
import { PersonalizeShowcase } from "@/components/landing/personalize-showcase";
import { EverletterGarden } from "@/components/support/everletter-garden";
import { getServerLocale } from "@/lib/i18n-server";
import { getPublicGardenSupporters } from "@/lib/support/garden";

interface HomePageProps {
  searchParams: Promise<{ lang?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const locale = await getServerLocale(params.lang);
  const gardenEntries = await getPublicGardenSupporters();

  return (
    <>
      {params.lang && <LocaleUrlSync explicitLang={params.lang} />}
      <Hero locale={locale} />
      <BrandStory locale={locale} />
      <BeyondOrdinary locale={locale} />
      <PersonalizeShowcase locale={locale} />
      <OccasionLinks locale={locale} />
      <HowItWorks locale={locale} />
      <EverletterGarden entries={gardenEntries} />
      <FinalCta locale={locale} />
    </>
  );
}
