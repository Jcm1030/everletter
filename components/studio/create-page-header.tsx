"use client";

import { useLocale } from "@/components/i18n/locale-provider";
import { getStudioCopy } from "@/lib/i18n-copy";

export function CreatePageHeader() {
  const { locale } = useLocale();
  const copy = getStudioCopy(locale);

  return (
    <header className="mb-6 max-w-2xl sm:mb-8">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
        {copy.pageEyebrow}
      </p>
      <h1 className="font-display mt-2 text-3xl font-semibold text-[#2d1f24] sm:text-5xl text-balance">
        {copy.pageTitle}
      </h1>
      <p className="mt-2.5 text-base leading-relaxed text-[#5e4b51]">
        {copy.pageSubtitle}
      </p>
    </header>
  );
}
