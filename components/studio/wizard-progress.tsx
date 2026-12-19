"use client";

import { useState } from "react";
import { Box, Check, Cloud, CloudOff, Loader2, RotateCcw } from "lucide-react";
import { LanguageToggle, useLocale } from "@/components/i18n/locale-provider";
import { getStudioCopy } from "@/lib/i18n-copy";
import { getGuidedWizardStages } from "@/lib/letters/drafts";

export type DraftSyncState = "local" | "saving" | "saved" | "error";

interface WizardProgressProps {
  currentStep: number;
  maxCompletedStep: number;
  syncState: DraftSyncState;
  onSelectStep: (step: number) => void;
  onStartFresh?: () => void;
  onEnter3DRoom?: () => void;
}

export function WizardProgress({
  currentStep,
  maxCompletedStep,
  syncState,
  onSelectStep,
  onStartFresh,
  onEnter3DRoom,
}: WizardProgressProps) {
  const { locale } = useLocale();
  const copy = getStudioCopy(locale);
  const stages = getGuidedWizardStages(locale);
  const activeStage = stages.find((s) => s.step === currentStep) ?? stages[0];
  const progressPercent = Math.round((currentStep / stages.length) * 100);
  const [confirmingReset, setConfirmingReset] = useState(false);

  return (
    <div className="rounded-3xl border border-[#c8a26b]/35 bg-[#fffcf8] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9b3b54]">
              {copy.stepOf(currentStep, stages.length)}
            </span>
            {activeStage.optional && (
              <>
                <span aria-hidden="true" className="text-[#c8a26b]">
                  ·
                </span>
                <span className="text-xs font-medium text-[#8d5836]">
                  {copy.optionalBadge}
                </span>
              </>
            )}
          </div>
          <h2 className="font-display mt-1 text-2xl font-semibold text-[#2d1f24] sm:text-3xl">
            {activeStage.title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            aria-live="polite"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#c8a26b]/30 bg-[#f6efe6]/80 px-3 py-1 text-xs font-medium text-[#5e4b51]"
          >
            {syncState === "saving" && (
              <>
                <Loader2
                  className="h-3.5 w-3.5 animate-spin text-[#9b3b54] motion-reduce:animate-none"
                  aria-hidden="true"
                />
                <span>{copy.syncSaving}</span>
              </>
            )}
            {syncState === "saved" && (
              <>
                <Cloud className="h-3.5 w-3.5 text-[#6f836a]" aria-hidden="true" />
                <span>{copy.syncSaved}</span>
              </>
            )}
            {syncState === "local" && (
              <>
                <Check className="h-3.5 w-3.5 text-[#6f836a]" aria-hidden="true" />
                <span>{copy.syncLocal}</span>
              </>
            )}
            {syncState === "error" && (
              <>
                <CloudOff className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
                <span>{copy.syncError}</span>
              </>
            )}
          </div>

          {onStartFresh &&
            (confirmingReset ? (
              <div className="inline-flex items-center gap-1 rounded-xl border border-[#9b3b54]/45 bg-[#fdf3f4] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingReset(false);
                    onStartFresh();
                  }}
                  className="min-h-[40px] rounded-lg bg-[#9b3b54] px-3 py-1 text-xs font-semibold text-[#fcf8f3] hover:bg-[#7c2b41]"
                >
                  {copy.startFreshConfirm}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="min-h-[40px] rounded-lg px-2.5 py-1 text-xs font-medium text-[#5e4b51] hover:text-[#2d1f24]"
                >
                  {copy.startFreshCancel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#c8a26b]/35 bg-white px-3.5 py-1.5 text-xs font-medium text-[#5e4b51] transition-colors hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.startFreshBtn}</span>
              </button>
            ))}

          {onEnter3DRoom && (
            <button
              type="button"
              onClick={onEnter3DRoom}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#9b3b54]/35 bg-[#fdf3f4] px-3.5 py-1.5 text-xs font-semibold text-[#7c2b41] transition-colors hover:bg-[#f7dfe3]/60"
            >
              <Box className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.writingRoom.enter3DRoom}</span>
            </button>
          )}

          <LanguageToggle compact />
        </div>
      </div>

      {/* Progress Bar */}
      <div
        role="progressbar"
        aria-label={copy.progressAria}
        aria-valuenow={currentStep}
        aria-valuemin={1}
        aria-valuemax={stages.length}
        className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#f3e5d6]"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#b8536b] via-[#9b3b54] to-[#c8a26b] transition-all duration-300 motion-reduce:transition-none"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Stage Navigation Steps */}
      <nav aria-label={copy.stepsAria} className="mt-4">
        <ol className="flex gap-2 overflow-x-auto pb-1">
          {stages.map((stage) => {
            const isCurrent = stage.step === currentStep;
            const isVisited = stage.step <= maxCompletedStep;
            const isCompleted = stage.step < currentStep;

            return (
              <li key={stage.id} className="shrink-0">
                <button
                  type="button"
                  disabled={!isVisited && !isCurrent}
                  onClick={() => onSelectStep(stage.step)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    isCurrent
                      ? "bg-[#9b3b54] text-[#fcf8f3]"
                      : isVisited
                        ? "border border-[#c8a26b]/45 bg-[#fdf6ef] text-[#2d1f24] hover:border-[#9b3b54]/50 hover:bg-[#f7dfe3]/50"
                        : "cursor-not-allowed border border-[#c8a26b]/20 bg-[#f6efe6]/50 text-[#856f76]/75"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-md text-[11px] font-bold tabular-nums ${
                      isCurrent
                        ? "bg-[#fcf8f3]/20 text-[#fcf8f3]"
                        : isCompleted
                          ? "bg-[#6f836a] text-[#fcf8f3]"
                          : "bg-[#ead7c3]/70 text-[#5e4b51]"
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      stage.step
                    )}
                  </span>
                  <span>{stage.shortTitle}</span>
                  {stage.optional && !isCurrent && (
                    <span className="hidden text-[10px] font-normal opacity-80 sm:inline">
                      ({copy.optionalShort})
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}
