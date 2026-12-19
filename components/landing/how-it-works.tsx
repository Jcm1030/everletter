import { dictionaries, type Locale } from "@/lib/i18n";

interface HowItWorksProps {
  locale?: Locale;
}

export function HowItWorks({ locale = "en" }: HowItWorksProps) {
  const t = dictionaries[locale].howItWorks;

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="surface-ivory scroll-mt-20 border-b border-[#c8a26b]/20"
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#53674f]">
            <span className="h-px w-8 bg-[#8fa189]" aria-hidden="true" />
            <span>{t.eyebrow}</span>
          </p>
          <h2
            id="how-it-works-heading"
            className="font-display mt-3 text-balance text-3xl font-semibold text-[#2d1f24] sm:text-4xl"
          >
            {t.title}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#57444a]">
            {t.subtitle}
          </p>
        </div>

        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {t.steps.map((step) => (
            <li
              key={step.number}
              className="el-card surface-warm flex flex-col justify-between p-7"
            >
              <div>
                <div className="flex items-center gap-3">
                  <span className="font-display text-4xl font-semibold text-[#9a743d]">
                    {step.number}
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-px flex-1 bg-gradient-to-r from-[#c8a26b]/55 to-transparent"
                  />
                </div>
                <h3 className="font-display mt-5 text-2xl font-semibold text-[#2d1f24]">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#57444a]">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
