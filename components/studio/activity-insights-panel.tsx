"use client";

import { Activity, ShieldCheck, Trash2 } from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
import type { RecipientInteractionEvent } from "@/lib/experiences/types";
import { getStudioCopy } from "@/lib/i18n-copy";

interface ActivityInsightsPanelProps {
  trackInteractions: boolean;
  onToggleTracking: (next: boolean) => void;
  previewEvents: RecipientInteractionEvent[];
  onClearPreviewEvents: () => void;
}

export function ActivityInsightsPanel({
  trackInteractions,
  onToggleTracking,
  previewEvents,
  onClearPreviewEvents,
}: ActivityInsightsPanelProps) {
  const { locale } = useLocale();
  const copy = getStudioCopy(locale).insights;

  return (
    <div className="rounded-2xl border border-[#c8a26b]/35 bg-[#f6efe6]/55 p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#6f836a]" aria-hidden="true" />
            <span>{copy.heading}</span>
          </span>
          <p className="mt-1 text-xs leading-relaxed text-[#856f76]">
            {trackInteractions ? copy.onDesc : copy.offDesc}
          </p>
        </div>

        <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[#c8a26b]/40 bg-[#fcf8f3] px-3.5 py-1.5 text-xs font-semibold text-[#2d1f24]">
          <input
            type="checkbox"
            checked={trackInteractions}
            onChange={(e) => onToggleTracking(e.target.checked)}
            className="h-4 w-4 accent-[#9b3b54]"
          />
          <span>{copy.toggleLabel}</span>
        </label>
      </div>

      {trackInteractions && (
        <div className="rounded-xl border border-[#c8a26b]/25 bg-[#fcf8f3] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6f836a]">
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.capturedActivity(previewEvents.length)}</span>
            </span>

            {previewEvents.length > 0 && (
              <button
                type="button"
                onClick={onClearPreviewEvents}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9b3b54] hover:text-[#7c2b41]"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                <span>{copy.clearBtn}</span>
              </button>
            )}
          </div>

          {previewEvents.length === 0 ? (
            <p className="mt-2 text-xs text-[#856f76]">{copy.emptyPreview}</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {previewEvents.map((event) => (
                <li
                  key={event.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#f6efe6]/70 px-2.5 py-1.5 text-xs text-[#2d1f24]"
                >
                  <span>
                    <strong>{event.interactionKind.replace(/_/g, " ")}</strong>
                    {event.responseText ? `: “${event.responseText}”` : ""}
                  </span>
                  <span className="text-[11px] text-[#856f76]">
                    {event.elementType}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
