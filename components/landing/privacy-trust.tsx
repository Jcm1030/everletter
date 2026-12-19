import {
  CalendarClock,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { dictionaries, type Locale } from "@/lib/i18n";

interface PrivacyTrustProps {
  locale?: Locale;
}

const ITEM_ICONS = [
  Lock,
  KeyRound,
  CalendarClock,
  ShieldCheck,
  UserCheck,
];

export function PrivacyTrust({ locale = "en" }: PrivacyTrustProps) {
  const t = dictionaries[locale].privacyTrust;

  return (
    <section
      id="privacy-trust"
      aria-labelledby="privacy-trust-heading"
      className="surface-warm border-b border-[#c8a26b]/22"
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#53674f]">
            <span className="h-px w-8 bg-[#8fa189]" aria-hidden="true" />
            <span>{t.eyebrow}</span>
          </p>
          <h2
            id="privacy-trust-heading"
            className="font-display mt-3 text-balance text-3xl font-semibold text-[#2d1f24] sm:text-4xl"
          >
            {t.title}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#57444a]">
            {t.subtitle}
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {t.items.map((item, index) => {
            const Icon = ITEM_ICONS[index] ?? ShieldCheck;
            return (
              <div
                key={item.id}
                className="el-card flex flex-col gap-3 p-6"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#8fa189]/40 bg-[#eef3ec] text-[#53674f]"
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <h3 className="font-display text-2xl font-semibold text-[#2d1f24]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#57444a]">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
