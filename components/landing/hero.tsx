import Link from "next/link";
import { ArrowRight, Lock, Sparkles } from "lucide-react";
import {
  BotanicalCornerSpray,
  FloatingPetalsOverlay,
} from "@/components/landing/botanical-accents";
import { EditorialImage } from "@/components/landing/editorial-image";
import { dictionaries, type Locale } from "@/lib/i18n";

interface HeroProps {
  locale?: Locale;
}

export function Hero({ locale = "en" }: HeroProps) {
  const t = dictionaries[locale].hero;

  return (
    <section className="paper-grain relative overflow-hidden border-b border-[#c8a26b]/25">
      <BotanicalCornerSpray className="absolute -top-6 -left-8 h-48 w-48 opacity-65 sm:h-68 sm:w-68" />
      <BotanicalCornerSpray
        flip
        className="absolute -right-8 -bottom-10 h-52 w-52 opacity-55 sm:h-76 sm:w-76"
      />
      <FloatingPetalsOverlay />

      <div className="relative mx-auto grid max-w-6xl items-stretch gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20">
        {/* Left editorial copy & primary action */}
        <div className="flex flex-col justify-center lg:col-span-6">
          <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
            <span className="h-px w-8 bg-[#c8a26b]" aria-hidden="true" />
            <span>{t.eyebrow}</span>
          </p>

          <h1 className="font-display mt-4 text-balance text-[2.35rem] font-semibold leading-[1.06] tracking-tight text-[#2d1f24] sm:text-5xl lg:text-[3.5rem]">
            {t.headline}
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#57444a] sm:mt-5 sm:text-lg">
            {t.subheadline}
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/create"
              className="el-btn-primary px-7 py-3.5 text-sm shadow-sm"
            >
              <span>{t.primaryCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              href="/#experiences"
              className="el-btn-secondary px-7 py-3.5 text-sm"
            >
              <Sparkles className="h-4 w-4 text-[#9a743d]" aria-hidden="true" />
              <span>{t.secondaryCta}</span>
            </Link>
          </div>

          <p className="mt-5 inline-flex items-center gap-2 text-xs leading-relaxed text-[#57444a]">
            <Lock
              className="h-3.5 w-3.5 shrink-0 text-[#53674f]"
              aria-hidden="true"
            />
            <span>{t.privacyNote}</span>
          </p>
        </div>

        {/* Right unobstructed editorial stationery photography */}
        <div className="lg:col-span-6">
          <figure className="relative h-full overflow-hidden rounded-[2rem] border border-[#c8a26b]/35 bg-[#f6efe6] p-2.5 sm:p-3 letter-card-shadow">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[1.4rem] bg-[#f6efe6] lg:h-full lg:min-h-[380px]">
              <EditorialImage
                src="/images/editorial/hero-envelope.jpg"
                alt="Warm ivory cotton envelope sealed with a blush rose wax seal beside dried garden roses"
                className="h-full w-full object-cover"
                fallbackLabel="Hand-sealed ivory envelope"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2d1f24]/60 via-[#2d1f24]/10 to-transparent"
              />
              <figcaption className="font-display absolute right-4 bottom-3.5 left-4 text-sm italic text-[#fcf8f3] sm:right-6 sm:bottom-4 sm:left-6 sm:text-base">
                {t.editorialCaption}
              </figcaption>
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}
