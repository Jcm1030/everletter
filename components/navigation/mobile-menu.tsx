"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

interface MobileMenuProps {
  openLabel: string;
  closeLabel: string;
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

export function MobileMenu({ openLabel, closeLabel, links }: MobileMenuProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="mobile-nav-drawer"
        aria-label={open ? closeLabel : openLabel}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#c8a26b]/35 bg-[#fcf8f3] text-[#2d1f24] transition-colors hover:border-[#9b3b54]/45 hover:bg-[#f7dfe3]/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b]"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {open && (
        <div
          id="mobile-nav-drawer"
          className="absolute inset-x-0 top-full z-40 border-b border-[#c8a26b]/25 bg-[#fcf8f3]/98 px-5 py-6 shadow-xl backdrop-blur-md"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center rounded-xl px-3 py-2.5 text-base font-medium text-[#2d1f24] transition-colors hover:bg-[#f7dfe3]/35"
            >
              {links.home}
            </Link>
            <Link
              href="/#experiences"
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center rounded-xl px-3 py-2.5 text-base font-medium text-[#2d1f24] transition-colors hover:bg-[#f7dfe3]/35"
            >
              {links.experiences}
            </Link>
            <Link
              href="/templates"
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center rounded-xl px-3 py-2.5 text-base font-medium text-[#2d1f24] transition-colors hover:bg-[#f7dfe3]/35"
            >
              {links.templates}
            </Link>
            <Link
              href="/#story"
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center rounded-xl px-3 py-2.5 text-base font-medium text-[#2d1f24] transition-colors hover:bg-[#f7dfe3]/35"
            >
              {links.about}
            </Link>
            <Link
              href="/appreciation"
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center rounded-xl px-3 py-2.5 text-base font-medium text-[#2d1f24] transition-colors hover:bg-[#f7dfe3]/35"
            >
              {links.garden ?? "Appreciation"}
            </Link>

            <div className="my-2 h-px bg-[#c8a26b]/20" />

            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/sign-in"
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-4 py-2.5 text-sm font-medium text-[#2d1f24] transition-colors hover:bg-[#f6efe6]"
              >
                {links.signIn}
              </Link>
              <Link
                href="/sign-up"
                onClick={() => setOpen(false)}
                className="flex min-h-[44px] items-center justify-center rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-4 py-2.5 text-sm font-medium text-[#2d1f24] transition-colors hover:bg-[#f6efe6]"
              >
                {links.signUp}
              </Link>
            </div>

            <Link
              href="/create"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex min-h-[46px] items-center justify-center rounded-full bg-[#9b3b54] px-5 py-3 text-sm font-semibold text-[#fcf8f3] shadow-sm transition-colors hover:bg-[#7c2b41]"
            >
              {links.createLetter}
            </Link>
          </nav>
        </div>
      )}
    </div>
  );
}
