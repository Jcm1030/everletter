"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { LanguageToggle } from "@/components/i18n/locale-provider";

interface MobileMenuProps {
  openLabel: string;
  closeLabel: string;
  pathname?: string | null;
  isAuthenticated?: boolean;
  memoriesLabel?: string;
  links: {
    home: string;
    experiences: string;
    templates: string;
    about: string;
    garden?: string;
    signIn: string;
    signUp: string;
    createLetter: string;
  };
}

function isLinkActive(pathname: string | null | undefined, href: string) {
  if (!pathname) return false;
  if (href.startsWith("/#")) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileMenu({
  openLabel,
  closeLabel,
  pathname,
  isAuthenticated = false,
  memoriesLabel = "My Memories",
  links,
}: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);

  const closeMenu = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      closeBtnRef.current?.focus();

      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          event.preventDefault();
          closeMenu();
          return;
        }

        if (event.key === "Tab" && drawerRef.current) {
          const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          );
          if (focusables.length === 0) return;

          const first = focusables[0];
          const last = focusables[focusables.length - 1];

          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      };

      window.addEventListener("keydown", onKeyDown);
      return () => {
        document.body.style.overflow = previousOverflow;
        window.removeEventListener("keydown", onKeyDown);
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef.current?.focus();
    }
  }, [open, closeMenu]);

  const navItems = [
    { href: "/", label: links.home },
    { href: "/#experiences", label: links.experiences },
    { href: "/templates", label: links.templates },
    { href: "/#story", label: links.about },
    { href: "/appreciation", label: links.garden ?? "Appreciation" },
  ];

  return (
    <div className="lg:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="mobile-nav-drawer"
        aria-label={open ? closeLabel : openLabel}
        className="el-focus-ring inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#c8a26b]/38 bg-[#fcf8f3] text-[#2d1f24] transition-colors hover:border-[#9b3b54]/45 hover:bg-[#f7dfe3]/40"
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Menu className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      {open && (
        <>
          <div
            data-testid="mobile-menu-backdrop"
            aria-hidden="true"
            onClick={closeMenu}
            className="fixed inset-0 z-40 bg-[#2d1f24]/35 backdrop-blur-[2px]"
          />

          <div
            ref={drawerRef}
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation drawer"
            className="fixed inset-x-0 top-0 z-50 max-h-[92dvh] overflow-y-auto rounded-b-3xl border-b border-[#c8a26b]/30 bg-[#fcf8f3] px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] pt-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#c8a26b]/20 pb-3">
              <span className="font-display text-lg font-semibold tracking-[0.16em] text-[#2d1f24]">
                EVERLETTER
              </span>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeMenu}
                aria-label={closeLabel}
                className="el-focus-ring inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#c8a26b]/38 bg-[#fffcf8] text-[#2d1f24] transition-colors hover:bg-[#f7dfe3]/40"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Mobile navigation" className="mt-4 flex flex-col gap-1.5">
              {navItems.map((item) => {
                const active = isLinkActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMenu}
                    aria-current={active ? "page" : undefined}
                    className={`el-focus-ring flex min-h-[44px] items-center rounded-xl px-3.5 py-2.5 text-base font-medium transition-colors ${
                      active
                        ? "bg-[#fdf3f4] font-semibold text-[#9b3b54]"
                        : "text-[#2d1f24] hover:bg-[#f7dfe3]/35"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="my-2.5 flex items-center justify-between rounded-2xl border border-[#c8a26b]/25 bg-[#f6efe6]/70 px-3.5 py-2">
                <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#57444a]">
                  Language
                </span>
                <LanguageToggle
                  compact
                  comfortableTouch
                  buttonAriaLabelPrefix="Mobile language: "
                />
              </div>

              <div className="el-divider my-2 border-t" />

              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  onClick={closeMenu}
                  aria-current={
                    isLinkActive(pathname, "/dashboard") ? "page" : undefined
                  }
                  className="el-btn-secondary w-full px-4 py-2.5 text-sm"
                >
                  {memoriesLabel}
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/sign-in"
                    onClick={closeMenu}
                    className="el-btn-secondary px-4 py-2.5 text-sm"
                  >
                    {links.signIn}
                  </Link>
                  <Link
                    href="/sign-up"
                    onClick={closeMenu}
                    className="el-btn-secondary px-4 py-2.5 text-sm"
                  >
                    {links.signUp}
                  </Link>
                </div>
              )}

              <Link
                href="/create"
                onClick={closeMenu}
                className="el-btn-primary mt-2.5 w-full px-5 py-3 text-sm shadow-sm"
              >
                {links.createLetter}
              </Link>
            </nav>
          </div>
        </>
      )}
    </div>
  );
}
