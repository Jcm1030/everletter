import Link from "next/link";
import { ArrowRight, Lock, Sparkles } from "lucide-react";
import { EnvelopePreview } from "@/components/landing/envelope-preview";
import { EditorialImage } from "@/components/landing/editorial-image";
import {
  BotanicalCornerSpray,
  FloatingPetalsOverlay,
} from "@/components/landing/botanical-accents";
import { dictionaries, type Locale } from "@/lib/i18n";

interface HeroProps {
  locale?: Locale;
}

export function Hero({ locale = "en" }: HeroProps) {
  const t = dictionaries[locale].hero;

  return (
    <section className="paper-grain relative overflow-hidden border-b border-[#c8a26b]/25">
      {/* Subtle watercolor botanical backdrop & drifting petals */}
      <BotanicalCornerSpray className="absolute -top-6 -left-8 h-56 w-56 opacity-75 sm:h-72 sm:w-72" />
      <BotanicalCornerSpray
        flip
        className="absolute -right-8 -bottom-10 h-60 w-60 opacity-65 sm:h-80 sm:w-80"
      />
      <FloatingPetalsOverlay />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-14 lg:px-8 lg:py-20">
        {/* Editorial headline & primary actions */}
        <div className="lg:col-span-6">
          <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#9b3b54]">
            <span className="h-px w-8 bg-[#c8a26b]" aria-hidden="true" />
            <span>{t.eyebrow}</span>
          </p>

          <h1 className="font-display mt-5 text-balance text-4xl font-semibold leading-[1.05] tracking-tight text-[#2d1f24] sm:text-5xl lg:text-6xl">
            {t.headline}
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5e4b51] sm:text-lg">
            {t.subheadline}
          </p>

          <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
            <Link
              href="/create"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#9b3b54] px-7 py-3.5 text-sm font-semibold text-[#fcf8f3] shadow-sm transition-colors hover:bg-[#7c2b41] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fcf8f3]"
            >
              <span>{t.primaryCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              href="/#experiences"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#c8a26b]/55 bg-[#fcf8f3]/90 px-7 py-3.5 text-sm font-semibold text-[#2d1f24] transition-colors hover:border-[#9b3b54]/45 hover:bg-[#f7dfe3]/35 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fcf8f3]"
            >
              <Sparkles className="h-4 w-4 text-[#a8824c]" aria-hidden="true" />
              <span>{t.secondaryCta}</span>
            </Link>
          </div>

          <p className="mt-6 inline-flex items-center gap-2 text-xs text-[#5e4b51]">
            <Lock className="h-3.5 w-3.5 shrink-0 text-[#6f836a]" aria-hidden="true" />
            <span>{t.privacyNote}</span>
          </p>
        </div>

        {/* Visual composition: editorial stationery photography + live interactive wax-seal envelope */}
        <div className="lg:col-span-6">
          <div className="relative mx-auto max-w-lg">
            {/* Editorial photo backdrop frame */}
            <div className="relative overflow-hidden rounded-[2rem] border border-[#c8a26b]/35 bg-[#f6efe6] p-2.5 letter-card-shadow">
              <div className="relative aspect-[16/10] overflow-hidden rounded-[1.45rem] bg-[#f6efe6]">
                <EditorialImage
                  src="/images/editorial/hero-envelope.jpg"
                  alt="Warm ivory cotton envelope sealed with a blush rose wax seal amidst dried garden roses"
                  className="h-full w-full object-cover"
                  fallbackLabel="Hand-sealed ivory envelope"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#2d1f24]/35 via-transparent to-transparent"
                />
                <p className="absolute bottom-3 left-4 right-4 font-display text-sm italic text-[#fcf8f3] drop-shadow-xs sm:text-base">
                  {t.editorialCaption}
                </p>
              </div>
            </div>

            {/* Interactive wax-seal letter preview layered cleanly beneath/overlapped */}
            <div className="relative -mt-8 px-2 sm:-mt-10 sm:px-5">
              <EnvelopePreview
                sealPrompt={t.sealPrompt}
                sealOpened={t.sealOpened}
                sealClose={t.sealClose}
                sampleGreeting={t.sampleGreeting}
                sampleBody={t.sampleBody}
                sampleClosing={t.sampleClosing}
                sampleSender={t.sampleSender}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
