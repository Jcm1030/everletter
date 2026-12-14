"use client";

import Link from "next/link";
import { Wordmark } from "@/components/branding/wordmark";
import { useLocale } from "@/components/i18n/locale-provider";
import { MobileMenu } from "@/components/navigation/mobile-menu";
import { dictionaries, type Locale } from "@/lib/i18n";

interface SiteHeaderProps {
  locale?: Locale;
}

export function SiteHeader({ locale = "en" }: SiteHeaderProps) {
  const { locale: activeLocale } = useLocale(locale);
  const t = dictionaries[activeLocale];

  return (
    <header className="sticky top-0 z-30 border-b border-[#c8a26b]/22 bg-[#fcf8f3]/92 backdrop-blur-md">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="shrink-0">
          <Wordmark />
        </div>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          <Link
            href="/"
            className="whitespace-nowrap shrink-0 text-sm font-medium text-[#5e4b51] transition-colors hover:text-[#2d1f24]"
          >
            {t.nav.home}
          </Link>
          <Link
            href="/#experiences"
            className="whitespace-nowrap shrink-0 text-sm font-medium text-[#5e4b51] transition-colors hover:text-[#2d1f24]"
          >
            {t.nav.experiences}
          </Link>
          <Link
            href="/templates"
            className="whitespace-nowrap shrink-0 text-sm font-medium text-[#5e4b51] transition-colors hover:text-[#2d1f24]"
          >
            {t.nav.templates}
          </Link>
          <Link
            href="/#story"
            className="whitespace-nowrap shrink-0 text-sm font-medium text-[#5e4b51] transition-colors hover:text-[#2d1f24]"
          >
            {t.nav.about}
          </Link>
          <Link
            href="/appreciation"
            className="whitespace-nowrap shrink-0 text-sm font-medium text-[#5e4b51] transition-colors hover:text-[#2d1f24]"
          >
            {t.nav.garden}
          </Link>
        </nav>

        <div className="hidden items-center gap-4 md:flex">
          <Link
            href="/sign-in"
            className="whitespace-nowrap shrink-0 px-2 py-2 text-sm font-medium text-[#5e4b51] transition-colors hover:text-[#2d1f24]"
          >
            {t.nav.signIn}
          </Link>
          <Link
            href="/create"
            className="inline-flex min-h-[42px] whitespace-nowrap shrink-0 items-center justify-center rounded-full bg-[#9b3b54] px-5 py-2 text-sm font-medium text-[#fcf8f3] shadow-xs transition-colors hover:bg-[#7c2b41] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fcf8f3]"
          >
            {t.nav.createLetter}
          </Link>
        </div>

        <MobileMenu
          openLabel={t.nav.openMenu}
          closeLabel={t.nav.closeMenu}
          links={t.nav}
        />
      </div>
    </header>
  );
}
