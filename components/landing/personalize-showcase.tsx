"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Mic,
  Music2,
  Palette,
  Sparkles,
} from "lucide-react";
import { EditorialImage } from "@/components/landing/editorial-image";
import { dictionaries, type Locale } from "@/lib/i18n";

interface PersonalizeShowcaseProps {
  locale?: Locale;
}

const FEATURE_ICONS = [Camera, Mic, Music2, Palette, Sparkles];

const STATIONERY_SAMPLES = [
  {
    id: "ivory",
    name: "Warm Ivory",
    paperBg: "bg-[#fcf8f3]",
    border: "border-[#c8a26b]/45",
    accent: "text-[#9b3b54]",
    ink: "text-[#2d1f24]",
    swatch: "#fcf8f3",
    note: "I kept the pressed rose from that afternoon tucked right beside this letter.",
  },
  {
    id: "blush",
    name: "Blush Rose",
    paperBg: "bg-[#fdf3f4]",
    border: "border-[#cf7286]/45",
    accent: "text-[#7c2b41]",
    ink: "text-[#2d1f24]",
    swatch: "#f7dfe3",
    note: "Press play on our song before you turn the page—every chorus still sounds like you.",
  },
  {
    id: "sage",
    name: "Botanical Sage",
    paperBg: "bg-[#eef3ec]",
    border: "border-[#8fa189]/55",
    accent: "text-[#3f503c]",
    ink: "text-[#243022]",
    swatch: "#dbe6d8",
    note: "Thank you for making quiet ordinary Sundays feel worth remembering forever.",
  },
  {
    id: "cream",
    name: "Champagne Parchment",
    paperBg: "bg-[#f6efe6]",
    border: "border-[#a8824c]/45",
    accent: "text-[#7c2b41]",
    ink: "text-[#2d1f24]",
    swatch: "#ede1d2",
    note: "A quiet keepsake written slowly, sealed for the morning you need it most.",
  },
];

export function PersonalizeShowcase({
  locale = "en",
}: PersonalizeShowcaseProps) {
  const t = dictionaries[locale].personalize;
  const [selectedSampleId, setSelectedSampleId] = useState(
    STATIONERY_SAMPLES[0].id
  );

  const activeSample =
    STATIONERY_SAMPLES.find((s) => s.id === selectedSampleId) ??
    STATIONERY_SAMPLES[0];

  return (
    <section className="border-b border-[#c8a26b]/20 bg-[#fcf8f3]">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:gap-14 lg:px-8">
        {/* Left column: copy & tactile list of personalization mediums */}
        <div className="lg:col-span-6">
          <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
            <span className="h-px w-8 bg-[#c8a26b]" aria-hidden="true" />
            <span>{t.eyebrow}</span>
          </p>

          <h2 className="font-display mt-3 text-balance text-3xl font-semibold leading-[1.12] text-[#2d1f24] sm:text-4xl">
            {t.title}
          </h2>

          <p className="mt-3.5 text-base leading-relaxed text-[#5e4b51]">
            {t.subtitle}
          </p>

          <ul className="mt-8 divide-y divide-[#c8a26b]/20 border-y border-[#c8a26b]/20">
            {t.features.map((feature, index) => {
              const Icon = FEATURE_ICONS[index] ?? Sparkles;
              return (
                <li
                  key={feature.id}
                  className="flex items-start gap-4 py-4 first:pt-4 last:pb-4"
                >
                  <span
                    aria-hidden="true"
                    className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#c8a26b]/30 bg-[#f6efe6] text-[#9b3b54]"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#2d1f24]">
                      {feature.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#5e4b51]">
                      {feature.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-8">
            <Link
              href="/create"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[#9b3b54] px-7 py-3.5 text-sm font-semibold text-[#fcf8f3] shadow-xs transition-colors hover:bg-[#7c2b41] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fcf8f3]"
            >
              <span>{t.ctaLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Right column: editorial photography + interactive stationery swatch preview */}
        <div className="lg:col-span-6">
          <div className="relative rounded-[2rem] border border-[#c8a26b]/30 bg-[#f6efe6]/75 p-4 sm:p-6 letter-card-shadow">
            <div className="aspect-[4/3] overflow-hidden rounded-[1.4rem] border border-[#c8a26b]/30 bg-[#fcf8f3]">
              <EditorialImage
                src="/images/editorial/personalize-keepsakes.jpg"
                alt="Curated keepsakes flat-lay with pressed garden flowers, polaroid prints, and cream stationery"
                className="h-full w-full object-cover"
                fallbackLabel="Heirloom memories & keepsakes"
              />
            </div>

            {/* Interactive stationery tone switcher */}
            <div
              className={`mt-5 rounded-2xl border ${activeSample.border} ${activeSample.paperBg} p-5 transition-colors duration-300`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#856f76]">
                  Paper Finish · {activeSample.name}
                </span>
                <div
                  role="group"
                  aria-label="Preview paper finishes"
                  className="flex items-center gap-2"
                >
                  {STATIONERY_SAMPLES.map((sample) => {
                    const isActive = sample.id === activeSample.id;
                    return (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => setSelectedSampleId(sample.id)}
                        aria-label={`Preview ${sample.name} stationery`}
                        aria-pressed={isActive}
                        className={`h-7 w-7 rounded-full border transition-transform ${
                          isActive
                            ? "scale-110 border-[#9b3b54] ring-2 ring-[#9b3b54]/30"
                            : "border-[#2d1f24]/20 hover:scale-105"
                        }`}
                        style={{ backgroundColor: sample.swatch }}
                      />
                    );
                  })}
                </div>
              </div>

              <p
                className={`font-display mt-3.5 text-xl italic leading-relaxed ${activeSample.ink}`}
              >
                “{activeSample.note}”
              </p>

              <p
                className={`mt-3 text-xs font-medium tracking-[0.14em] uppercase ${activeSample.accent}`}
              >
                Includes melody & voice accompaniment
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
