"use client";

import { useState } from "react";
import { Heart, Sparkles } from "lucide-react";

interface EnvelopePreviewProps {
  sealPrompt: string;
  sealOpened: string;
  sealClose: string;
  sampleGreeting: string;
  sampleBody: string;
  sampleClosing: string;
  sampleSender: string;
}

export function EnvelopePreview({
  sealPrompt,
  sealOpened,
  sealClose,
  sampleGreeting,
  sampleBody,
  sampleClosing,
  sampleSender,
}: EnvelopePreviewProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative mx-auto w-full max-w-md">
      {/* Soft ambient aura behind envelope */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-[#f7dfe3]/60 via-[#fcf8f3] to-[#dec49a]/35 blur-2xl"
      />

      <div className="relative overflow-hidden rounded-3xl border border-[#c8a26b]/35 bg-[#f6efe6] p-5 sm:p-7 letter-card-shadow">
        <div className="mb-4 flex items-center justify-between text-xs uppercase tracking-[0.2em] text-[#856f76]">
          <span>{isOpen ? sealOpened : "Vellum No. 04"}</span>
          <span className="inline-flex items-center gap-1 text-[#9b3b54]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Keepsake</span>
          </span>
        </div>

        {/* Illustrated Envelope */}
        <div className="relative mx-auto">
          {/* Letter sheet sliding into view when unsealed */}
          <div
            className={`relative rounded-2xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-5 sm:p-6 transition-all duration-500 ${
              isOpen
                ? "translate-y-0 opacity-100 shadow-md"
                : "pointer-events-none max-h-40 overflow-hidden translate-y-2 opacity-80"
            }`}
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#c8a26b]/25 pb-2.5">
              <span className="font-display text-lg italic text-[#9b3b54]">
                {sampleGreeting}
              </span>
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#a8824c]">
                Private Note
              </span>
            </div>

            <p className="font-display text-lg leading-relaxed text-[#2d1f24] sm:text-xl">
              {sampleBody}
            </p>

            <div className="mt-5 flex items-end justify-between">
              <div>
                <p className="font-display text-base italic text-[#5e4b51]">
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
          </div>

          {/* Envelope Flap & Interactive Wax Seal */}
          <div
            className={`relative mt-4 rounded-2xl border border-[#c8a26b]/40 bg-gradient-to-b from-[#f3e5d6] to-[#ead7c3] px-5 py-6 text-center transition-all duration-500 ${
              isOpen ? "bg-[#f3e5d6]/70 py-4" : ""
            }`}
          >
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-px w-24 bg-gradient-to-r from-transparent via-[#c8a26b] to-transparent"
            />

            <button
              type="button"
              onClick={() => setIsOpen((prev) => !prev)}
              aria-expanded={isOpen}
              className="group inline-flex flex-col items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f3e5d6] rounded-2xl px-3 py-1.5"
            >
              <span
                className={`wax-seal-gradient flex h-14 w-14 items-center justify-center rounded-full text-[#fcf8f3] transition-transform duration-300 ${
                  isOpen
                    ? "scale-90 opacity-90"
                    : "group-hover:scale-105 group-active:scale-95"
                }`}
              >
                <Heart className="h-6 w-6" fill="currentColor" aria-hidden="true" />
              </span>
              <span className="text-xs font-medium tracking-[0.14em] uppercase text-[#7c2b41]">
                {isOpen ? sealClose : sealPrompt}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
