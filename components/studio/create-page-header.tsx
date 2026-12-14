"use client";

import { useLocale } from "@/components/i18n/locale-provider";
import { getStudioCopy } from "@/lib/i18n-copy";

export function CreatePageHeader() {
  const { locale } = useLocale();
  const copy = getStudioCopy(locale);

  return (
    <div className="mb-7 max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
        {copy.pageEyebrow}
      </p>
      <h1 className="font-display mt-2 text-4xl font-semibold text-[#2d1f24] sm:text-5xl">
        {copy.pageTitle}
      </h1>
      <p className="mt-3 text-base leading-relaxed text-[#5e4b51]">
        {copy.pageSubtitle}
      </p>
    </div>
  );
}
