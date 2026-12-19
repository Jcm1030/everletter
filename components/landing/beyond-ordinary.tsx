"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarClock,
  Camera,
  Flower2,
  Mic,
  Music2,
  Type,
} from "lucide-react";
import { BotanicalCornerSpray } from "@/components/landing/botanical-accents";
import { EditorialImage } from "@/components/landing/editorial-image";
import { dictionaries, type Locale } from "@/lib/i18n";

interface BeyondOrdinaryProps {
  locale?: Locale;
}

const STATIONERY_SAMPLES = [
  {
    id: "ivory",
    name: "Warm Ivory",
    paperBg: "bg-[#fcf8f3]",
    border: "border-[#c8a26b]/45",
    ink: "text-[#2d1f24]",
    swatch: "#fcf8f3",
    note: "I kept the pressed rose tucked beside this letter.",
  },
  {
    id: "blush",
    name: "Blush Rose",
    paperBg: "bg-[#fdf3f4]",
    border: "border-[#cf7286]/45",
    ink: "text-[#2d1f24]",
    swatch: "#f7dfe3",
    note: "Press play on our song before you turn the page.",
  },
  {
    id: "sage",
    name: "Botanical Sage",
    paperBg: "bg-[#eef3ec]",
    border: "border-[#8fa189]/55",
    ink: "text-[#243022]",
    swatch: "#dbe6d8",
    note: "Thank you for making quiet Sundays unforgettable.",
  },
  {
    id: "cream",
    name: "Champagne Parchment",
    paperBg: "bg-[#f6efe6]",
    border: "border-[#9a743d]/45",
    ink: "text-[#2d1f24]",
    swatch: "#ede1d2",
    note: "Sealed for the morning you need it most.",
  },
];

export function BeyondOrdinary({ locale = "en" }: BeyondOrdinaryProps) {
  const t = dictionaries[locale].beyondOrdinary;
  const [selectedSampleId, setSelectedSampleId] = useState(
    STATIONERY_SAMPLES[0].id
  );
  const activeSample =
    STATIONERY_SAMPLES.find((s) => s.id === selectedSampleId) ??
    STATIONERY_SAMPLES[0];

  const itemsById = new Map(t.items.map((item) => [item.id, item]));
  const designItem = itemsById.get("letter-designs-typography") ?? t.items[0];
  const envelopeItem = itemsById.get("envelopes-wax-seals") ?? t.items[1];
  const mediaItem = itemsById.get("photos-videos-voice") ?? t.items[2];
  const keepsakeItem = itemsById.get("interactive-keepsakes") ?? t.items[3];
  const musicItem = itemsById.get("music-atmosphere") ?? t.items[4];
  const scheduleItem = itemsById.get("scheduled-delivery") ?? t.items[5];

  return (
    <section
      id="experiences"
      aria-labelledby="beyond-ordinary-heading"
      className="surface-ivory relative scroll-mt-20 overflow-hidden border-b border-[#c8a26b]/20"
    >
      <BotanicalCornerSpray
        flip
        className="absolute -top-8 -right-10 h-52 w-52 opacity-40"
      />

      <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
              <span className="h-px w-8 bg-[#c8a26b]" aria-hidden="true" />
              <span>{t.eyebrow}</span>
            </p>
            <h2
              id="beyond-ordinary-heading"
              className="font-display mt-3 text-balance text-3xl font-semibold leading-[1.12] text-[#2d1f24] sm:text-4xl lg:text-[2.65rem]"
            >
              {t.title}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#57444a]">
              {t.subtitle}
            </p>
          </div>

          <Link
            href="/templates"
            className="el-focus-ring inline-flex min-h-[44px] items-center gap-2 self-start border-b border-[#c8a26b]/60 pb-1 text-sm font-semibold text-[#7c2b41] transition-colors hover:border-[#9b3b54] hover:text-[#9b3b54] lg:self-auto"
          >
            <span>{t.previewLink}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Balanced 12-column editorial bento grid */}
        <div className="mt-10 grid gap-5 lg:grid-cols-12">
          {/* Card 1: Letter Designs & Live Paper Finish Switcher (span 7) */}
          <article className="el-card flex flex-col justify-between p-6 sm:p-7 lg:col-span-7">
            <div>
              <div className="flex items-center justify-between gap-3 text-xs uppercase tracking-[0.16em] text-[#6b585f]">
                <span className="inline-flex items-center gap-2 font-semibold text-[#9b3b54]">
                  <Type className="h-4 w-4" aria-hidden="true" />
                  <span>{designItem.detail}</span>
                </span>
                <span className="font-display text-base font-semibold text-[#9a743d]">
                  {designItem.roman}
                </span>
              </div>

              <h3 className="font-display mt-3 text-2xl font-semibold text-[#2d1f24] sm:text-[1.7rem]">
                {designItem.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#57444a]">
                {designItem.description}
              </p>

              {/* Interactive paper finish specimen */}
              <div
                className={`mt-5 rounded-2xl border ${activeSample.border} ${activeSample.paperBg} p-4 transition-colors duration-200 sm:p-5`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6b585f]">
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
                          className={`el-focus-ring flex h-11 w-11 items-center justify-center rounded-full border transition-transform ${
                            isActive
                              ? "border-[#9b3b54] bg-[#fffcf8] ring-2 ring-[#9b3b54]/25"
                              : "border-transparent hover:scale-105"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="h-6 w-6 rounded-full border border-[#2d1f24]/25"
                            style={{ backgroundColor: sample.swatch }}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p
                  className={`font-display mt-3 text-lg italic leading-relaxed sm:text-xl ${activeSample.ink}`}
                >
                  “{activeSample.note}”
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end border-t border-[#c8a26b]/20 pt-4">
              <Link
                href={designItem.href}
                className="el-focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-[#9b3b54] hover:text-[#7c2b41]"
              >
                <span>{designItem.ctaLabel}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* Card 2: Envelopes, Wax Seals & Stationery (span 5) */}
          <article className="el-card flex flex-col justify-between overflow-hidden p-6 sm:p-7 lg:col-span-5">
            <div>
              <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-[#c8a26b]/30 bg-[#f6efe6]">
                <EditorialImage
                  src="/images/editorial/story-desk.jpg"
                  alt="Cotton stationery envelope, brass wax seal stamp, and garden flowers on linen desk"
                  className="h-full w-full object-cover"
                  fallbackLabel="Envelopes & wax seals"
                />
              </div>

              <div className="mt-5 flex items-center justify-between text-xs uppercase tracking-[0.16em] text-[#6b585f]">
                <span>{envelopeItem.detail}</span>
                <span className="font-display text-base font-semibold text-[#9a743d]">
                  {envelopeItem.roman}
                </span>
              </div>
              <h3 className="font-display mt-2 text-2xl font-semibold text-[#2d1f24]">
                {envelopeItem.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#57444a]">
                {envelopeItem.description}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-end border-t border-[#c8a26b]/20 pt-4">
              <Link
                href={envelopeItem.href}
                className="el-focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-[#9b3b54] hover:text-[#7c2b41]"
              >
                <span>{envelopeItem.ctaLabel}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* Card 3: Photos, Videos & Voice Messages (span 5) */}
          <article className="el-card flex flex-col justify-between p-6 sm:p-7 lg:col-span-5">
            <div>
              <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-[#c8a26b]/30 bg-[#f6efe6]">
                <EditorialImage
                  src="/images/editorial/personalize-keepsakes.jpg"
                  alt="Curated printed photos, pressed botanicals, and cream letter keepsakes"
                  className="h-full w-full object-cover"
                  fallbackLabel="Photos, videos & voice"
                />
              </div>

              <div className="mt-5 flex items-center justify-between text-xs uppercase tracking-[0.16em] text-[#6b585f]">
                <span className="inline-flex items-center gap-2">
                  <Camera className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
                  <Mic className="h-3.5 w-3.5 text-[#53674f]" aria-hidden="true" />
                  <span>{mediaItem.detail}</span>
                </span>
                <span className="font-display text-base font-semibold text-[#9a743d]">
                  {mediaItem.roman}
                </span>
              </div>
              <h3 className="font-display mt-2 text-2xl font-semibold text-[#2d1f24]">
                {mediaItem.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#57444a]">
                {mediaItem.description}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-end border-t border-[#c8a26b]/20 pt-4">
              <Link
                href={mediaItem.href}
                className="el-focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-[#9b3b54] hover:text-[#7c2b41]"
              >
                <span>{mediaItem.ctaLabel}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* Cards 4, 5, 6 stacked in clean right-hand Bento cluster (span 7) */}
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            {/* Card 4: Interactive Keepsakes */}
            <article className="el-card surface-blush flex flex-col justify-between p-6 sm:col-span-2">
              <div>
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.16em] text-[#6b585f]">
                  <span className="inline-flex items-center gap-2 font-semibold text-[#9b3b54]">
                    <Flower2 className="h-4 w-4" aria-hidden="true" />
                    <span>{keepsakeItem.detail}</span>
                  </span>
                  <span className="font-display text-base font-semibold text-[#9a743d]">
                    {keepsakeItem.roman}
                  </span>
                </div>
                <h3 className="font-display mt-2.5 text-2xl font-semibold text-[#2d1f24]">
                  {keepsakeItem.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#57444a]">
                  {keepsakeItem.description}
                </p>
                <p className="mt-4 text-xs font-medium text-[#7c2b41]">
                  Blooming roses · Foil scratch cards · Flip cards · Clue trails · Gifts · Questions
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[#c8a26b]/20 pt-3.5">
                <Link
                  href="/letter/blooming-love?from=/"
                  className="el-focus-ring inline-flex min-h-[44px] items-center gap-1 rounded-full px-2 text-sm font-medium text-[#57444a] hover:text-[#2d1f24]"
                >
                  <span>Preview Blooming Love</span>
                </Link>
                <Link
                  href={keepsakeItem.href}
                  className="el-focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-[#9b3b54] hover:text-[#7c2b41]"
                >
                  <span>{keepsakeItem.ctaLabel}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </article>

            {/* Card 5: Music Atmosphere */}
            <article className="el-card flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.16em] text-[#6b585f]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#53674f]">
                    <Music2 className="h-4 w-4" aria-hidden="true" />
                    <span>{musicItem.detail}</span>
                  </span>
                  <span className="font-display text-base font-semibold text-[#9a743d]">
                    {musicItem.roman}
                  </span>
                </div>
                <h3 className="font-display mt-2.5 text-2xl font-semibold text-[#2d1f24]">
                  {musicItem.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#57444a]">
                  {musicItem.description}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-end border-t border-[#c8a26b]/20 pt-3.5">
                <Link
                  href={musicItem.href}
                  className="el-focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-[#9b3b54] hover:text-[#7c2b41]"
                >
                  <span>{musicItem.ctaLabel}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </article>

            {/* Card 6: Scheduled Future Delivery */}
            <article className="el-card surface-sage flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.16em] text-[#6b585f]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#53674f]">
                    <CalendarClock className="h-4 w-4" aria-hidden="true" />
                    <span>{scheduleItem.detail}</span>
                  </span>
                  <span className="font-display text-base font-semibold text-[#9a743d]">
                    {scheduleItem.roman}
                  </span>
                </div>
                <h3 className="font-display mt-2.5 text-2xl font-semibold text-[#2d1f24]">
                  {scheduleItem.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#57444a]">
                  {scheduleItem.description}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-end border-t border-[#c8a26b]/20 pt-3.5">
                <Link
                  href={scheduleItem.href}
                  className="el-focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-[#9b3b54] hover:text-[#7c2b41]"
                >
                  <span>{scheduleItem.ctaLabel}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
