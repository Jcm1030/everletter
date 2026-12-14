import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Flower2,
  Hourglass,
  Sparkles,
  Wand2,
  Image as ImageIcon,
} from "lucide-react";
import { BotanicalCornerSpray } from "@/components/landing/botanical-accents";
import { dictionaries, type Locale } from "@/lib/i18n";

interface BeyondOrdinaryProps {
  locale?: Locale;
}

const EXPERIENCE_ICONS = [
  BookOpen,
  Sparkles,
  Flower2,
  Wand2,
  Hourglass,
  ImageIcon,
];

const EXPERIENCE_ACCENTS = [
  { surface: "bg-[#fcf8f3]", iconBg: "bg-[#f7dfe3]/70 text-[#9b3b54]" },
  { surface: "bg-[#fdf6ef]", iconBg: "bg-[#eef3ec] text-[#6f836a]" },
  { surface: "bg-[#fdf3f4]/90", iconBg: "bg-[#f7dfe3]/80 text-[#7c2b41]" },
  { surface: "bg-[#fcf8f3]", iconBg: "bg-[#f6efe6] text-[#a8824c]" },
  { surface: "bg-[#f7faf6]", iconBg: "bg-[#eef3ec] text-[#6f836a]" },
  { surface: "bg-[#fcf8f3]", iconBg: "bg-[#f7dfe3]/70 text-[#9b3b54]" },
];

export function BeyondOrdinary({ locale = "en" }: BeyondOrdinaryProps) {
  const t = dictionaries[locale].beyondOrdinary;

  return (
    <section
      id="experiences"
      className="relative scroll-mt-20 overflow-hidden border-b border-[#c8a26b]/20 bg-[#f6efe6]/65"
    >
      <BotanicalCornerSpray
        flip
        className="absolute -top-8 -right-10 h-56 w-56 opacity-45"
      />

      <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
              <span className="h-px w-8 bg-[#c8a26b]" aria-hidden="true" />
              <span>{t.eyebrow}</span>
            </p>
            <h2 className="font-display mt-3 text-balance text-3xl font-semibold leading-[1.12] text-[#2d1f24] sm:text-4xl lg:text-[2.65rem]">
              {t.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#5e4b51]">
              {t.subtitle}
            </p>
          </div>

          <Link
            href="/templates"
            className="inline-flex min-h-[44px] items-center gap-2 self-start border-b border-[#c8a26b]/60 pb-1 text-sm font-semibold text-[#7c2b41] transition-colors hover:border-[#9b3b54] hover:text-[#9b3b54] lg:self-auto"
          >
            <span>{t.previewLink}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {t.items.map((item, index) => {
            const Icon = EXPERIENCE_ICONS[index] ?? Sparkles;
            const style = EXPERIENCE_ACCENTS[index] ?? EXPERIENCE_ACCENTS[0];

            return (
              <article
                key={item.id}
                className={`group flex flex-col justify-between rounded-[1.6rem] border border-[#c8a26b]/30 ${style.surface} p-6 sm:p-7 transition-transform duration-300 hover:-translate-y-0.5 hover:border-[#b8536b]/40 letter-card-shadow`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[#c8a26b]/25 ${style.iconBg}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-display text-lg font-semibold tracking-[0.18em] text-[#a8824c]">
                      {item.roman}
                    </span>
                  </div>

                  <h3 className="font-display mt-5 text-2xl font-semibold leading-snug text-[#2d1f24]">
                    {item.title}
                  </h3>

                  <p className="mt-2.5 text-sm leading-relaxed text-[#5e4b51]">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#c8a26b]/20 pt-4">
                  <span className="text-xs font-medium uppercase tracking-[0.16em] text-[#856f76]">
                    {item.detail}
                  </span>
                  <Link
                    href="/create"
                    aria-label={`Compose with ${item.title}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#9b3b54] transition-colors group-hover:text-[#7c2b41]"
                  >
                    <span>Try in studio</span>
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
