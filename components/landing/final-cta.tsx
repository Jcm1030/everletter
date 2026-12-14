import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EditorialImage } from "@/components/landing/editorial-image";
import { BotanicalCornerSpray } from "@/components/landing/botanical-accents";
import { dictionaries, type Locale } from "@/lib/i18n";

interface FinalCtaProps {
  locale?: Locale;
}

export function FinalCta({ locale = "en" }: FinalCtaProps) {
  const t = dictionaries[locale].finalCta;

  return (
    <section className="paper-grain relative overflow-hidden bg-[#f6efe6]/70">
      <BotanicalCornerSpray className="absolute -bottom-8 -left-10 h-56 w-56 opacity-45" />

      <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="relative overflow-hidden rounded-[2.25rem] border border-[#c8a26b]/40 bg-[#2d1f24] letter-card-shadow">
          {/* Candlelit envelope editorial photograph with contrast veil */}
          <div className="absolute inset-0">
            <EditorialImage
              src="/images/editorial/closing-letter.jpg"
              alt="Sealed ivory envelope nestled among blush garden roses beside warm candlelight"
              className="h-full w-full object-cover opacity-55"
              fallbackLabel="Sealed with quiet warmth"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#2d1f24]/92 via-[#2d1f24]/78 to-[#2d1f24]/55"
            />
          </div>

          <div className="relative z-10 max-w-2xl px-6 py-14 sm:px-12 sm:py-20 lg:px-16">
            <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#dec49a]">
              <span className="h-px w-8 bg-[#c8a26b]" aria-hidden="true" />
              <span>{t.eyebrow}</span>
            </p>

            <h2 className="font-display mt-4 text-balance text-3xl font-semibold leading-[1.08] text-[#fcf8f3] sm:text-5xl">
              {t.headline}
            </h2>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#f6efe6]/90 sm:text-lg">
              {t.description}
            </p>

            <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
              <Link
                href="/create"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#fcf8f3] px-7 py-3.5 text-sm font-semibold text-[#7c2b41] shadow-sm transition-colors hover:bg-[#f7dfe3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#dec49a]"
              >
                <span>{t.primaryCta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <Link
                href="/templates"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-[#dec49a]/50 bg-[#2d1f24]/45 px-7 py-3.5 text-sm font-semibold text-[#fcf8f3] backdrop-blur-xs transition-colors hover:border-[#dec49a] hover:bg-[#2d1f24]/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#dec49a]"
              >
                {t.secondaryCta}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
