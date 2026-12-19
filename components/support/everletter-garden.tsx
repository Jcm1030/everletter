import Link from "next/link";
import { ArrowRight, Flower2 } from "lucide-react";
import { PortraitMedallion } from "@/components/appreciation/portrait-medallion";
import { BotanicalCornerSpray } from "@/components/landing/botanical-accents";
import { EverletterGardenTrigger } from "@/components/support/everletter-garden-trigger";
import type { AppreciationPublicPortrait } from "@/lib/support/appreciation-types";
import type { GardenSupporterEntry } from "@/lib/support/validation";

interface EverletterGardenProps {
  entries?: GardenSupporterEntry[];
  portraits?: AppreciationPublicPortrait[];
}

function convertEntryToPortrait(
  entry: GardenSupporterEntry
): AppreciationPublicPortrait {
  return {
    id: entry.id,
    displayName: entry.displayName,
    isAnonymous: false,
    avatarType: "symbolic",
    avatarPreset: null,
    avatarSymbol: "flower",
    monogramText: null,
    avatarImageUrl: null,
    frameStyle: "champagne-gold",
    verifiedAt: entry.verifiedAt,
  };
}

export function EverletterGarden({
  entries = [],
  portraits,
}: EverletterGardenProps) {
  const displayPortraits: AppreciationPublicPortrait[] =
    portraits && portraits.length > 0
      ? portraits.slice(0, 8)
      : entries.slice(0, 8).map(convertEntryToPortrait);

  return (
    <section
      id="everletter-garden"
      aria-labelledby="everletter-garden-heading"
      className="surface-ivory relative scroll-mt-20 overflow-hidden border-b border-[#c8a26b]/20"
    >
      <BotanicalCornerSpray className="absolute -top-8 -left-10 h-52 w-52 opacity-40" />

      <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#53674f]">
              <span className="h-px w-8 bg-[#8fa189]" aria-hidden="true" />
              <span>Garden of Appreciation</span>
            </p>
            <h2
              id="everletter-garden-heading"
              className="font-display mt-3 text-balance text-3xl font-semibold text-[#2d1f24] sm:text-4xl"
            >
              EVERLETTER Garden
            </h2>
            <p className="mt-2.5 text-base leading-relaxed text-[#57444a]">
              A quiet botanical tribute honoring verified supporters who explicitly chose to share a blossom here. Private support remains quietly between you and the developer.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Link
              href="/appreciation"
              className="el-btn-primary px-6 py-2.5 text-sm shadow-xs"
            >
              <Flower2 className="h-4 w-4" aria-hidden="true" />
              <span>Visit the Garden</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <EverletterGardenTrigger />
          </div>
        </div>

        {displayPortraits.length === 0 ? (
          <div className="el-card surface-warm mt-10 p-8 text-center">
            <Flower2
              className="mx-auto h-7 w-7 text-[#53674f]"
              aria-hidden="true"
            />
            <p className="font-display mt-3 text-xl italic text-[#57444a]">
              The garden awaits its first verified blooms—or rests quietly with those who choose to give privately.
            </p>
          </div>
        ) : (
          <ul
            aria-label="Verified EVERLETTER Garden supporters"
            className="mt-10 flex flex-wrap items-stretch justify-center gap-5 sm:justify-start"
          >
            {displayPortraits.map((portrait) => (
              <li key={portrait.id} className="flex">
                <PortraitMedallion
                  displayName={portrait.displayName}
                  isAnonymous={portrait.isAnonymous}
                  avatarType={portrait.avatarType}
                  avatarPreset={portrait.avatarPreset}
                  avatarSymbol={portrait.avatarSymbol}
                  monogramText={portrait.monogramText}
                  avatarImageUrl={portrait.avatarImageUrl}
                  frameStyle={portrait.frameStyle}
                  size="sm"
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
