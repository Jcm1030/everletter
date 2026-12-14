import Link from "next/link";
import { Flower2 } from "lucide-react";
import { BotanicalCornerSpray } from "@/components/landing/botanical-accents";
import { EverletterGardenTrigger } from "@/components/support/everletter-garden-trigger";
import type { GardenSupporterEntry } from "@/lib/support/validation";

interface EverletterGardenProps {
  entries: GardenSupporterEntry[];
}

export function EverletterGarden({ entries }: EverletterGardenProps) {
  return (
    <section
      id="everletter-garden"
      className="relative overflow-hidden border-b border-[#c8a26b]/20 bg-[#fcf8f3]"
    >
      <BotanicalCornerSpray className="absolute -top-8 -left-10 h-52 w-52 opacity-40" />

      <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#6f836a]">
              <span className="h-px w-8 bg-[#8fa189]" aria-hidden="true" />
              <span>Appreciation Wall</span>
            </p>
            <h2 className="font-display mt-3 text-balance text-3xl font-semibold text-[#2d1f24] sm:text-4xl">
              EVERLETTER Garden
            </h2>
            <p className="mt-2.5 text-base leading-relaxed text-[#5e4b51]">
              A quiet botanical tribute honoring verified supporters who chose to share their name. Private contributions stay quietly between you and the developer.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Link
              href="/appreciation"
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#9b3b54] px-6 py-2.5 text-sm font-semibold text-[#fcf8f3] shadow-xs transition-colors hover:bg-[#7c2b41] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b]"
            >
              <Flower2 className="h-4 w-4" aria-hidden="true" />
              <span>Enter 3D Garden</span>
            </Link>
            <EverletterGardenTrigger />
          </div>
        </div>

        {entries.length === 0 ? (
          <div className="mt-10 rounded-[1.75rem] border border-[#c8a26b]/30 bg-[#f6efe6]/55 p-8 text-center">
            <Flower2
              className="mx-auto h-7 w-7 text-[#8fa189]"
              aria-hidden="true"
            />
            <p className="font-display mt-3 text-xl italic text-[#5e4b51]">
              The garden awaits its first verified blooms—or rests quietly with those who choose to give privately.
            </p>
          </div>
        ) : (
          <ul
            aria-label="Verified EVERLETTER Garden supporters"
            className="mt-10 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
          >
            {entries.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center gap-3 rounded-2xl border border-[#c8a26b]/30 bg-[#f6efe6]/55 px-5 py-4"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eef3ec] text-[#6f836a]"
                >
                  <Flower2 className="h-4 w-4" />
                </span>
                <span className="font-display truncate text-xl font-semibold text-[#2d1f24]">
                  {entry.displayName}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
