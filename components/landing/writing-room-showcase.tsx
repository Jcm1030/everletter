"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { EditorialImage } from "@/components/landing/editorial-image";
import {
  ROOM_ENVIRONMENT_SPECS,
  type WritingRoomEnvironment,
} from "@/lib/experiences/writing-room";
import { dictionaries, type Locale } from "@/lib/i18n";

interface WritingRoomShowcaseProps {
  locale?: Locale;
}

export function WritingRoomShowcase({
  locale = "en",
}: WritingRoomShowcaseProps) {
  const t = dictionaries[locale].writingRoomShowcase;
  const [selectedId, setSelectedId] = useState<WritingRoomEnvironment>(
    t.atmospheres[0].id
  );

  const activeMeta =
    t.atmospheres.find((item) => item.id === selectedId) ?? t.atmospheres[0];
  const activeSpec = ROOM_ENVIRONMENT_SPECS[activeMeta.id];

  return (
    <section
      id="writing-room"
      aria-labelledby="writing-room-heading"
      className="surface-ivory scroll-mt-20 border-b border-[#c8a26b]/20"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:gap-12 lg:px-8">
        <div className="lg:col-span-5">
          <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#53674f]">
            <span className="h-px w-8 bg-[#8fa189]" aria-hidden="true" />
            <span>{t.eyebrow}</span>
          </p>

          <h2
            id="writing-room-heading"
            className="font-display mt-3 text-balance text-3xl font-semibold leading-[1.12] text-[#2d1f24] sm:text-4xl"
          >
            {t.title}
          </h2>

          <p className="mt-3.5 text-base leading-relaxed text-[#57444a]">
            {t.subtitle}
          </p>

          {/* Interactive 4-atmosphere selector */}
          <div
            role="group"
            aria-label="Choose a Writing Room atmosphere preview"
            className="mt-6 grid grid-cols-2 gap-2.5"
          >
            {t.atmospheres.map((atmosphere) => {
              const isSelected = atmosphere.id === activeMeta.id;
              return (
                <button
                  key={atmosphere.id}
                  type="button"
                  onClick={() => setSelectedId(atmosphere.id)}
                  aria-pressed={isSelected}
                  className={`el-focus-ring flex min-h-[52px] flex-col items-start justify-center rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                    isSelected
                      ? "border-[#9b3b54] bg-[#fdf3f4] text-[#2d1f24]"
                      : "border-[#c8a26b]/35 bg-[#fffcf8] text-[#57444a] hover:border-[#9b3b54]/45 hover:bg-[#fcf8f3]"
                  }`}
                >
                  <span className="text-xs font-semibold text-[#2d1f24]">
                    {atmosphere.name}
                  </span>
                  <span className="mt-0.5 text-[11px] text-[#6b585f]">
                    {atmosphere.mood}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-7">
            <Link
              href="/create?mode=3d"
              className="el-btn-primary px-7 py-3.5 text-sm shadow-sm"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{t.ctaLabel}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-7">
          <figure className="relative overflow-hidden rounded-[2rem] border border-[#c8a26b]/35 bg-[#f6efe6] p-2.5 sm:p-3 letter-card-shadow">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[1.45rem] bg-[#2d1f24]">
              <EditorialImage
                key={activeSpec.sceneryImage}
                src={activeSpec.sceneryImage}
                alt={`${activeMeta.name} scenery outside the EVERLETTER 3D Writing Room`}
                className="h-full w-full object-cover transition-opacity duration-500"
                fallbackLabel={activeMeta.name}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2d1f24]/75 via-[#2d1f24]/15 to-transparent"
              />
              <figcaption className="absolute right-4 bottom-4 left-4 sm:right-6 sm:bottom-5 sm:left-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#dec49a]">
                  {activeMeta.name} · {activeMeta.mood}
                </p>
                <p className="font-display mt-1 text-lg text-[#fcf8f3] sm:text-xl">
                  {activeMeta.caption}
                </p>
              </figcaption>
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}
