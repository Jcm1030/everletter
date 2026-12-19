"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wordmark } from "@/components/branding/wordmark";
import { LanguageToggle, useLocale } from "@/components/i18n/locale-provider";
import { MobileMenu } from "@/components/navigation/mobile-menu";
import { dictionaries, type Locale } from "@/lib/i18n";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface SiteHeaderProps {
  locale?: Locale;
  initialAuthenticated?: boolean;
}

export function isRouteActive(
  pathname: string | null | undefined,
  href: string
): boolean {
  if (!pathname) return false;
  if (href.startsWith("/#")) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader({
  locale = "en",
  initialAuthenticated,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const { locale: activeLocale } = useLocale(locale);
  const t = dictionaries[activeLocale];
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    Boolean(initialAuthenticated)
  );

  useEffect(() => {
    if (typeof initialAuthenticated === "boolean") {
      setIsAuthenticated(initialAuthenticated);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase?.auth || typeof supabase.auth.getSession !== "function") {
      return;
    }

    let cancelled = false;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!cancelled) {
          setIsAuthenticated(Boolean(data.session?.user));
        }
      })
      .catch(() => {
        // Leave default signed-out state if browser client cannot inspect session
      });

    const subscriptionResult =
      typeof supabase.auth.onAuthStateChange === "function"
        ? supabase.auth.onAuthStateChange((_event, session) => {
            if (!cancelled) {
              setIsAuthenticated(Boolean(session?.user));
            }
          })
        : null;

    return () => {
      cancelled = true;
      subscriptionResult?.data?.subscription?.unsubscribe?.();
    };
  }, [initialAuthenticated]);

  const navItems = [
    { href: "/", label: t.nav.home },
    { href: "/#experiences", label: t.nav.experiences },
    { href: "/templates", label: t.nav.templates },
    { href: "/#story", label: t.nav.about },
    { href: "/appreciation", label: t.nav.garden },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#c8a26b]/22 bg-[#fcf8f3]/94 backdrop-blur-md">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="shrink-0">
          <Wordmark />
        </div>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 lg:flex"
        >
          {navItems.map((item) => {
            const active = isRouteActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`el-focus-ring relative whitespace-nowrap shrink-0 rounded-md px-1 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "font-semibold text-[#9b3b54]"
                    : "text-[#57444a] hover:text-[#2d1f24]"
                }`}
              >
                <span>{item.label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-1 -bottom-0.5 h-0.5 rounded-full bg-[#9b3b54]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <LanguageToggle compact buttonAriaLabelPrefix="Header language: " />

          {isAuthenticated ? (
            <Link
              href="/dashboard"
              aria-current={
                isRouteActive(pathname, "/dashboard") ? "page" : undefined
              }
              className={`el-focus-ring inline-flex min-h-[42px] whitespace-nowrap shrink-0 items-center rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                isRouteActive(pathname, "/dashboard")
                  ? "border-[#9b3b54]/45 bg-[#fdf3f4] text-[#7c2b41]"
                  : "border-[#c8a26b]/40 bg-[#fffcf8] text-[#2d1f24] hover:border-[#9b3b54]/40 hover:bg-[#fdf3f4]"
              }`}
            >
              {t.footer.memoriesLabel}
            </Link>
          ) : (
            <Link
              href="/sign-in"
              aria-current={
                isRouteActive(pathname, "/sign-in") ? "page" : undefined
              }
              className="el-focus-ring inline-flex min-h-[42px] whitespace-nowrap shrink-0 items-center rounded-md px-2.5 py-2 text-sm font-medium text-[#57444a] transition-colors hover:text-[#2d1f24]"
            >
              {t.nav.signIn}
            </Link>
          )}

          <Link
            href="/create"
            className="el-btn-primary whitespace-nowrap shrink-0 px-5 py-2 text-sm shadow-xs"
          >
            {t.nav.createLetter}
          </Link>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <LanguageToggle
            compact
            comfortableTouch
            buttonAriaLabelPrefix="Header language: "
          />
          <MobileMenu
            openLabel={t.nav.openMenu}
            closeLabel={t.nav.closeMenu}
            pathname={pathname}
            isAuthenticated={isAuthenticated}
            memoriesLabel={t.footer.memoriesLabel}
            links={t.nav}
          />
        </div>
      </div>
    </header>
  );
}
