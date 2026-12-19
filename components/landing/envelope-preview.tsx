"use client";

import { useState, type ReactNode } from "react";
import { Heart, Sparkles } from "lucide-react";

interface EnvelopePreviewProps {
  sealPrompt: string;
  sealOpened: string;
  sealClose: string;
  sampleGreeting: string;
  sampleBody: string;
  sampleClosing: string;
  sampleSender: string;
  isOpen?: boolean;
  onToggleOpen?: (nextOpen: boolean) => void;
  reducedMotion?: boolean;
  children?: ReactNode;
}

export function EnvelopePreview({
  sealPrompt,
  sealOpened,
  sealClose,
  sampleGreeting,
  sampleBody,
  sampleClosing,
  sampleSender,
  isOpen: controlledOpen,
  onToggleOpen,
  reducedMotion = false,
  children,
}: EnvelopePreviewProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen =
    typeof controlledOpen === "boolean" ? controlledOpen : internalOpen;

  function toggleOpen() {
    const next = !isOpen;
    if (onToggleOpen) {
      onToggleOpen(next);
    } else {
      setInternalOpen(next);
    }
  }

  return (
    <div className="relative mx-auto w-full max-w-xl">
      <div className="el-card relative overflow-hidden bg-[#f6efe6] p-5 sm:p-8">
        <div className="mb-4 flex items-center justify-between text-xs uppercase tracking-[0.2em] text-[#6b585f]">
          <span>{isOpen ? sealOpened : "Vellum No. 04"}</span>
          <span className="inline-flex items-center gap-1 text-[#9b3b54]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sample Keepsake</span>
          </span>
        </div>

        {/* Sealed Envelope / Emerged Letter */}
        <div className="relative mx-auto">
          <div
            id="spotlight-sample-letter"
            className={`relative rounded-2xl border border-[#c8a26b]/32 bg-[#fffcf8] p-5 sm:p-7 ${
              reducedMotion
                ? ""
                : "transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            } ${
              isOpen
                ? "translate-y-0 opacity-100 shadow-sm"
                : "max-h-36 overflow-hidden translate-y-1 opacity-75"
            }`}
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#c8a26b]/25 pb-2.5">
              <span className="font-display text-lg italic text-[#9b3b54] sm:text-xl">
                {sampleGreeting}
              </span>
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#9a743d]">
                Private Note
              </span>
            </div>

            <p className="font-display text-lg leading-relaxed text-[#2d1f24] sm:text-xl">
              {sampleBody}
            </p>

            {isOpen && children && (
              <div className="mt-6 border-t border-[#c8a26b]/25 pt-5">
                {children}
              </div>
            )}

            <div className="mt-5 flex items-end justify-between">
              <div>
                <p className="font-display text-base italic text-[#57444a]">
                  {sampleClosing}
                </p>
                <p className="font-display text-xl font-semibold text-[#7c2b41]">
                  {sampleSender}
                </p>
              </div>
              <Heart
                className="h-4 w-4 text-[#b8536b]"
                fill="currentColor"
                aria-hidden="true"
              />
            </div>

            {!isOpen && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#fffcf8] to-transparent"
              />
            )}
          </div>

          {/* Interactive Envelope Flap & Wax Seal */}
          <div
            className={`relative mt-4 rounded-2xl border border-[#c8a26b]/40 bg-gradient-to-b from-[#f3e5d6] to-[#ead7c3] px-5 text-center ${
              reducedMotion
                ? ""
                : "transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            } ${isOpen ? "py-4 bg-[#f3e5d6]/75" : "py-6"}`}
          >
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-px w-24 bg-gradient-to-r from-transparent via-[#c8a26b] to-transparent"
            />

            <button
              type="button"
              onClick={toggleOpen}
              aria-expanded={isOpen}
              aria-controls="spotlight-sample-letter"
              className="el-focus-ring group inline-flex min-h-[44px] flex-col items-center gap-2.5 rounded-2xl px-4 py-2"
            >
              <span
                className={`wax-seal-gradient flex h-14 w-14 items-center justify-center rounded-full text-[#fcf8f3] ${
                  reducedMotion ? "" : "transition-transform duration-300"
                } ${
                  isOpen
                    ? "scale-90 opacity-90"
                    : "group-hover:scale-105 group-active:scale-95"
                }`}
              >
                <Heart
                  className="h-6 w-6"
                  fill="currentColor"
                  aria-hidden="true"
                />
              </span>
              <span className="text-xs font-semibold tracking-[0.14em] uppercase text-[#7c2b41]">
                {isOpen ? sealClose : sealPrompt}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
