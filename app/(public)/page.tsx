import { LocaleUrlSync } from "@/components/i18n/locale-provider";
import { BrandStory } from "@/components/landing/brand-story";
import { BeyondOrdinary } from "@/components/landing/beyond-ordinary";
import { ExperiencesShowcase } from "@/components/landing/experiences-showcase";
import { FaqSection } from "@/components/landing/faq-section";
import { FinalCta } from "@/components/landing/final-cta";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { InteractiveLetterSpotlight } from "@/components/landing/interactive-letter-spotlight";
import { OccasionLinks } from "@/components/landing/occasion-links";
import { PrivacyTrust } from "@/components/landing/privacy-trust";
import { WritingRoomShowcase } from "@/components/landing/writing-room-showcase";
import { EverletterGarden } from "@/components/support/everletter-garden";
import { getServerLocale } from "@/lib/i18n-server";
import { getPublicAppreciationPortraits } from "@/lib/support/appreciation-server";
import { getPublicGardenSupporters } from "@/lib/support/garden";

interface HomePageProps {
  searchParams: Promise<{ lang?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const locale = await getServerLocale(params.lang);
  const [gardenEntries, appreciationPortraits] = await Promise.all([
    getPublicGardenSupporters(),
    getPublicAppreciationPortraits(),
  ]);

  return (
    <>
      {params.lang && <LocaleUrlSync explicitLang={params.lang} />}
      <Hero locale={locale} />
      <InteractiveLetterSpotlight locale={locale} />
      <BrandStory locale={locale} />
      <BeyondOrdinary locale={locale} />
      <ExperiencesShowcase locale={locale} />
      <OccasionLinks locale={locale} />
      <WritingRoomShowcase locale={locale} />
      <HowItWorks locale={locale} />
      <PrivacyTrust locale={locale} />
      <EverletterGarden
        entries={gardenEntries}
        portraits={appreciationPortraits}
      />
      <FaqSection locale={locale} />
      <FinalCta locale={locale} />
    </>
  );
}
