"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { dictionaries, type Locale } from "@/lib/i18n";

interface FaqSectionProps {
  locale?: Locale;
}

export function FaqSection({ locale = "en" }: FaqSectionProps) {
  const t = dictionaries[locale].faq;
  const [openId, setOpenId] = useState<string | null>(t.items[0]?.id ?? null);

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="surface-ivory scroll-mt-20 border-b border-[#c8a26b]/20"
    >
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
            <span className="h-px w-8 bg-[#c8a26b]" aria-hidden="true" />
            <span>{t.eyebrow}</span>
          </p>
          <h2
            id="faq-heading"
            className="font-display mt-3 text-balance text-3xl font-semibold text-[#2d1f24] sm:text-4xl"
          >
            {t.title}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#57444a]">
            {t.subtitle}
          </p>
        </div>

        <div className="mt-10 divide-y divide-[#c8a26b]/25 rounded-[1.75rem] border border-[#c8a26b]/35 bg-[#fffcf8] px-5 sm:px-8">
          {t.items.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `${item.id}-panel`;
            const buttonId = `${item.id}-trigger`;

            return (
              <div key={item.id} className="py-2">
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    className="el-focus-ring flex min-h-[56px] w-full items-center justify-between gap-4 py-3 text-left font-display text-xl font-semibold text-[#2d1f24] transition-colors hover:text-[#9b3b54] sm:text-[1.45rem]"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#9a743d] transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[#9b3b54]" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  hidden={!isOpen}
                  className="pb-5 pr-8 text-sm leading-relaxed text-[#57444a] sm:text-base"
                >
                  {item.answer}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
