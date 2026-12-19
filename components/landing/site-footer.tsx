"use client";

import Link from "next/link";
import { Wordmark } from "@/components/branding/wordmark";
import { useLocale } from "@/components/i18n/locale-provider";
import { SupportTriggerButton } from "@/components/landing/support-trigger-button";
import { dictionaries, type Locale } from "@/lib/i18n";

interface SiteFooterProps {
  locale?: Locale;
}

export function SiteFooter({ locale = "en" }: SiteFooterProps) {
  const { locale: activeLocale, setLocale } = useLocale(locale);
  const t = dictionaries[activeLocale];

  return (
    <footer className="surface-warm border-t border-[#c8a26b]/28">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
        <div className="lg:col-span-5">
          <Wordmark />
          <p className="font-display mt-3 text-lg italic text-[#57444a]">
            {t.tagline}
          </p>
          <p className="mt-2 text-xs text-[#6b585f]">{t.footer.promise}</p>

          <div
            role="group"
            aria-label={t.footer.languageLabel}
            className="mt-5 inline-flex items-center gap-2 text-xs text-[#6b585f]"
          >
            <span>{t.footer.languageLabel}:</span>
            <button
              type="button"
              onClick={() => setLocale("en")}
              aria-pressed={activeLocale === "en"}
              className={`el-focus-ring min-h-[44px] rounded px-1.5 transition-colors ${
                activeLocale === "en"
                  ? "font-semibold text-[#9b3b54]"
                  : "text-[#57444a] hover:text-[#2d1f24]"
              }`}
            >
              English
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => setLocale("fil")}
              aria-pressed={activeLocale === "fil"}
              className={`el-focus-ring min-h-[44px] rounded px-1.5 transition-colors ${
                activeLocale === "fil"
                  ? "font-semibold text-[#9b3b54]"
                  : "text-[#57444a] hover:text-[#2d1f24]"
              }`}
            >
              Filipino
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6b585f]">
              {t.footer.navigationHeading}
            </p>
            <ul className="mt-3 space-y-1 text-sm text-[#57444a]">
              <li>
                <Link
                  href="/"
                  className="el-focus-ring inline-flex min-h-[44px] items-center rounded hover:text-[#2d1f24]"
                >
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link
                  href="/#experiences"
                  className="el-focus-ring inline-flex min-h-[44px] items-center rounded hover:text-[#2d1f24]"
                >
                  {t.nav.experiences}
                </Link>
              </li>
              <li>
                <Link
                  href="/templates"
                  className="el-focus-ring inline-flex min-h-[44px] items-center rounded hover:text-[#2d1f24]"
                >
                  {t.nav.templates}
                </Link>
              </li>
              <li>
                <Link
                  href="/#story"
                  className="el-focus-ring inline-flex min-h-[44px] items-center rounded hover:text-[#2d1f24]"
                >
                  {t.nav.about}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6b585f]">
              {t.footer.accountHeading}
            </p>
            <ul className="mt-3 space-y-1 text-sm text-[#57444a]">
              <li>
                <Link
                  href="/create"
                  className="el-focus-ring inline-flex min-h-[44px] items-center rounded hover:text-[#2d1f24]"
                >
                  {t.nav.createLetter}
                </Link>
              </li>
              <li>
                <Link
                  href="/sign-in"
                  className="el-focus-ring inline-flex min-h-[44px] items-center rounded hover:text-[#2d1f24]"
                >
                  {t.nav.signIn}
                </Link>
              </li>
              <li>
                <Link
                  href="/sign-up"
                  className="el-focus-ring inline-flex min-h-[44px] items-center rounded hover:text-[#2d1f24]"
                >
                  {t.nav.signUp}
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard"
                  className="el-focus-ring inline-flex min-h-[44px] items-center rounded hover:text-[#2d1f24]"
                >
                  {t.footer.memoriesLabel}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6b585f]">
              {t.footer.careHeading}
            </p>
            <ul className="mt-3 space-y-1 text-sm text-[#57444a]">
              <li>
                <Link
                  href="/privacy"
                  className="el-focus-ring inline-flex min-h-[44px] items-center rounded hover:text-[#2d1f24]"
                >
                  {t.footer.privacy}
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="el-focus-ring inline-flex min-h-[44px] items-center rounded hover:text-[#2d1f24]"
                >
                  {t.footer.terms}
                </Link>
              </li>
              <li>
                <Link
                  href="/appreciation"
                  className="el-focus-ring inline-flex min-h-[44px] items-center rounded hover:text-[#2d1f24]"
                >
                  {t.footer.garden}
                </Link>
              </li>
              <li>
                <SupportTriggerButton label={t.footer.support} />
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-[#c8a26b]/20 px-4 py-5 text-center text-xs text-[#6b585f]">
        {t.footer.rights}
      </div>
    </footer>
  );
}
