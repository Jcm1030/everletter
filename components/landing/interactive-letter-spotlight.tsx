"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import { EnvelopePreview } from "@/components/landing/envelope-preview";
import { TapToBloomRose } from "@/components/letter/tap-to-bloom-rose";
import { dictionaries, type Locale } from "@/lib/i18n";
import { getRecipientCopy } from "@/lib/i18n-copy";

interface InteractiveLetterSpotlightProps {
  locale?: Locale;
}

export function InteractiveLetterSpotlight({
  locale = "en",
}: InteractiveLetterSpotlightProps) {
  const heroCopy = dictionaries[locale].hero;
  const t = dictionaries[locale].spotlight;
  const recipientCopy = getRecipientCopy(locale);
  const [isOpen, setIsOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  return (
    <section
      id="spotlight"
      aria-labelledby="spotlight-heading"
      className="surface-warm border-b border-[#c8a26b]/22"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-14 lg:px-8">
        <div className="lg:col-span-5">
          <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
            <span className="h-px w-8 bg-[#c8a26b]" aria-hidden="true" />
            <span>{t.eyebrow}</span>
          </p>

          <h2
            id="spotlight-heading"
            className="font-display mt-3 text-balance text-3xl font-semibold leading-[1.12] text-[#2d1f24] sm:text-4xl"
          >
            {t.title}
          </h2>

          <p className="mt-3.5 text-base leading-relaxed text-[#57444a]">
            {t.subtitle}
          </p>

          <p className="mt-4 text-xs font-medium text-[#6b585f]">
            {isOpen ? t.stepOpened : t.stepSealed}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              className="el-btn-secondary px-5 py-2.5 text-sm"
            >
              {isOpen ? (
                <>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>{t.resetLabel}</span>
                </>
              ) : (
                <span>{t.skipLabel}</span>
              )}
            </button>

            <Link
              href="/create?preset=blooming-love"
              className="el-btn-primary px-6 py-2.5 text-sm"
            >
              <span>{t.createSimilarCta}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7">
          <EnvelopePreview
            sealPrompt={heroCopy.sealPrompt}
            sealOpened={heroCopy.sealOpened}
            sealClose={heroCopy.sealClose}
            sampleGreeting={heroCopy.sampleGreeting}
            sampleBody={heroCopy.sampleBody}
            sampleClosing={heroCopy.sampleClosing}
            sampleSender={heroCopy.sampleSender}
            isOpen={isOpen}
            onToggleOpen={setIsOpen}
            reducedMotion={reducedMotion}
          >
            <div className="rounded-2xl border border-[#c8a26b]/25 bg-[#fdf3f4]/75 p-4 text-center">
              <TapToBloomRose
                compact
                isDark={false}
                accentColor="#9b3b54"
                reducedMotion={reducedMotion}
                copy={recipientCopy}
                element={{
                  id: "spotlight-sample-rose",
                  type: "blooming_flower",
                  title: "Spotlight Rose",
                  flowerLabel: t.keepsakePrompt,
                  petalNote: t.keepsakeNote,
                  roseColor: "blush-pink",
                  interactionMode: "tap",
                  soundEffect: "none",
                }}
              />
            </div>
          </EnvelopePreview>
        </div>
      </div>
    </section>
  );
}
