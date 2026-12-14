"use client";

import type { ReactNode } from "react";
import { EnvelopeFlap } from "@/components/artifact/envelope-flap";
import { WaxSeal } from "@/components/artifact/wax-seal";
import {
  DEFAULT_ENVELOPE_STYLE,
  DEFAULT_WAX_SEAL_STYLE,
  ENVELOPE_PALETTES,
  getEnvelopeTextureClass,
  resolveEnvelopeStyle,
  type EnvelopeBotanicalAccent,
  type EnvelopeCustomization,
} from "@/lib/experiences/artifact";

export interface EnvelopeProps {
  styleConfig?: Partial<EnvelopeCustomization> | null;
  side?: "back" | "front";
  occasionLabel?: string;
  recipientLabel?: string;
  senderLabel?: string;
  isFlapOpen?: boolean;
  isSealBroken?: boolean;
  interactiveSeal?: boolean;
  pulseSeal?: boolean;
  reducedMotion?: boolean;
  sealAriaLabel?: string;
  onSealClick?: () => void;
  statusLine?: string;
  risingSheet?: ReactNode;
  className?: string;
}

function EnvelopeBotanicalDecoration({
  accent,
  goldAccent,
  isDark,
}: {
  accent: EnvelopeBotanicalAccent;
  goldAccent: string;
  isDark: boolean;
}) {
  if (accent === "none") {
    return null;
  }

  if (accent === "constellation-sprig") {
    return (
      <>
        <svg
          viewBox="0 0 110 90"
          className="pointer-events-none absolute left-3 top-3 h-16 w-20 opacity-65"
          aria-hidden="true"
        >
          <path
            d="M12 68 Q34 42 74 22"
            stroke={goldAccent}
            strokeWidth="1.2"
            strokeDasharray="2 3"
            fill="none"
          />
          <circle cx="18" cy="59" r="2.2" fill={goldAccent} />
          <circle cx="44" cy="38" r="2.8" fill={goldAccent} />
          <circle cx="74" cy="22" r="2" fill={goldAccent} />
          <path
            d="M44 29 L45.5 34 L50.5 35.5 L45.5 37 L44 42 L42.5 37 L37.5 35.5 L42.5 34 Z"
            fill={goldAccent}
            fillOpacity="0.85"
          />
        </svg>
        <svg
          viewBox="0 0 110 90"
          className="pointer-events-none absolute bottom-3 right-3 h-14 w-20 opacity-55"
          aria-hidden="true"
        >
          <circle cx="88" cy="64" r="2.2" fill={goldAccent} />
          <circle cx="62" cy="48" r="1.8" fill={goldAccent} />
          <path
            d="M88 64 L62 48 L36 62"
            stroke={goldAccent}
            strokeWidth="1"
            fill="none"
          />
        </svg>
      </>
    );
  }

  if (accent === "pressed-leaves") {
    const leafStroke = isDark ? "#a7c0a0" : "#6f836a";
    const leafFill = isDark
      ? "rgba(167, 192, 160, 0.25)"
      : "rgba(143, 161, 137, 0.28)";
    return (
      <>
        <svg
          viewBox="0 0 110 95"
          className="pointer-events-none absolute bottom-2 left-2 h-16 w-20 opacity-75"
          aria-hidden="true"
        >
          <path
            d="M10 82 Q36 52 72 22"
            stroke={leafStroke}
            strokeWidth="1.3"
            fill="none"
          />
          <ellipse
            cx="26"
            cy="63"
            rx="9"
            ry="4.2"
            transform="rotate(-38 26 63)"
            fill={leafFill}
            stroke={leafStroke}
            strokeWidth="0.8"
          />
          <ellipse
            cx="43"
            cy="49"
            rx="8.5"
            ry="4"
            transform="rotate(24 43 49)"
            fill={leafFill}
            stroke={leafStroke}
            strokeWidth="0.8"
          />
          <ellipse
            cx="57"
            cy="35"
            rx="7"
            ry="3.5"
            transform="rotate(-30 57 35)"
            fill={leafFill}
            stroke={leafStroke}
            strokeWidth="0.8"
          />
        </svg>
        <svg
          viewBox="0 0 90 80"
          className="pointer-events-none absolute right-2 top-3 h-14 w-16 opacity-60"
          aria-hidden="true"
        >
          <path
            d="M78 14 Q54 34 26 56"
            stroke={leafStroke}
            strokeWidth="1.2"
            fill="none"
          />
          <ellipse
            cx="54"
            cy="33"
            rx="7.5"
            ry="3.4"
            transform="rotate(-24 54 33)"
            fill={leafFill}
          />
          <ellipse
            cx="39"
            cy="46"
            rx="6.5"
            ry="3"
            transform="rotate(30 39 46)"
            fill={leafFill}
          />
        </svg>
      </>
    );
  }

  // Default: delicate watercolor roses
  const petalPrimary = isDark ? "#e3a6b4" : "#d98899";
  const petalSoft = isDark ? "#f2c6d0" : "#f4c8d1";
  const leafColor = isDark ? "#9cb596" : "#7e9678";

  return (
    <>
      <svg
        viewBox="0 0 120 100"
        className="pointer-events-none absolute bottom-1.5 left-1.5 h-20 w-24 opacity-80"
        aria-hidden="true"
      >
        <ellipse
          cx="44"
          cy="76"
          rx="12"
          ry="5"
          transform="rotate(-22 44 76)"
          fill={leafColor}
          fillOpacity="0.45"
        />
        <ellipse
          cx="22"
          cy="56"
          rx="10"
          ry="4.6"
          transform="rotate(-64 22 56)"
          fill={leafColor}
          fillOpacity="0.4"
        />
        <circle cx="28" cy="72" r="14" fill={petalSoft} fillOpacity="0.65" />
        <circle cx="26" cy="70" r="9.5" fill={petalPrimary} fillOpacity="0.58" />
        <circle cx="46" cy="64" r="8" fill={petalSoft} fillOpacity="0.55" />
        <path
          d="M23 70 Q28 65 31 71 Q26 75 23 70 Z"
          fill={isDark ? "#fcf8f3" : "#9b3b54"}
          fillOpacity="0.32"
        />
      </svg>
      <svg
        viewBox="0 0 100 88"
        className="pointer-events-none absolute right-2 top-2 h-16 w-20 opacity-70"
        aria-hidden="true"
      >
        <ellipse
          cx="62"
          cy="22"
          rx="10"
          ry="4.2"
          transform="rotate(28 62 22)"
          fill={leafColor}
          fillOpacity="0.4"
        />
        <circle cx="74" cy="24" r="11" fill={petalSoft} fillOpacity="0.6" />
        <circle cx="75" cy="24" r="6.8" fill={petalPrimary} fillOpacity="0.52" />
      </svg>
    </>
  );
}

export function Envelope({
  styleConfig,
  side = "back",
  occasionLabel,
  recipientLabel,
  senderLabel,
  isFlapOpen = false,
  isSealBroken = false,
  interactiveSeal = false,
  pulseSeal = false,
  reducedMotion = false,
  sealAriaLabel,
  onSealClick,
  statusLine,
  risingSheet,
  className = "",
}: EnvelopeProps) {
  const resolved = styleConfig
    ? resolveEnvelopeStyle({
        envelopeStyle: {
          ...DEFAULT_ENVELOPE_STYLE,
          ...styleConfig,
          waxSeal: {
            ...DEFAULT_WAX_SEAL_STYLE,
            ...styleConfig.waxSeal,
          },
        },
      })
    : resolveEnvelopeStyle(undefined);
  const palette =
    ENVELOPE_PALETTES[resolved.bodyColor] ?? ENVELOPE_PALETTES.ivory;
  const textureClass = getEnvelopeTextureClass(resolved.texture);

  const hasBorder = resolved.borderStyle !== "none";

  return (
    <div
      data-envelope-side={side}
      data-envelope-color={resolved.bodyColor}
      data-envelope-texture={resolved.texture}
      className={`relative mx-auto w-full ${className}`}
      style={{ perspective: "1200px" }}
    >
      {/* Rising emerging letter sheet slot positioned cleanly behind pocket & front flap */}
      {risingSheet}

      {/* Main Envelope Body */}
      <div
        className={`relative z-20 flex h-full min-h-[16rem] w-full flex-col justify-between overflow-hidden rounded-3xl border px-6 py-5 shadow-2xl ${textureClass}`}
        style={{
          backgroundColor: palette.flapFill,
          backgroundImage: palette.gradient,
          borderColor: hasBorder ? palette.goldAccent : palette.pocketBorder,
          boxShadow:
            "0 28px 60px -18px rgba(45, 31, 36, 0.25), 0 8px 24px -8px rgba(200, 162, 107, 0.28)",
        }}
      >
        {/* Decorative Envelope Border Frame */}
        {hasBorder && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2.5 z-10 rounded-[1.15rem]"
            style={{
              border:
                resolved.borderStyle === "pressed-frame"
                  ? `1.5px dashed ${palette.goldAccent}`
                  : `1px solid ${palette.goldAccent}`,
              opacity: resolved.borderStyle === "double-filigree" ? 0.55 : 0.42,
            }}
          />
        )}
        {resolved.borderStyle === "double-filigree" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 z-10 rounded-[0.95rem] border"
            style={{
              borderColor: palette.goldAccent,
              opacity: 0.3,
            }}
          />
        )}

        {/* Delicate Watercolor / Botanical Artwork */}
        <EnvelopeBotanicalDecoration
          accent={resolved.botanicalAccent}
          goldAccent={palette.goldAccent}
          isDark={palette.isDark}
        />

        {side === "front" ? (
          /* FRONT VIEW: Addressed Keepsake Stationery */
          <div className="relative z-30 flex h-full flex-1 flex-col justify-between py-1">
            <div className="flex items-start justify-between gap-3">
              <div className="text-left">
                {occasionLabel && (
                  <p
                    className="text-[10px] font-semibold uppercase tracking-[0.2em]"
                    style={{ color: palette.muted }}
                  >
                    {occasionLabel}
                  </p>
                )}
                {senderLabel && (
                  <p
                    className="mt-0.5 text-xs italic"
                    style={{ color: palette.muted }}
                  >
                    {senderLabel}
                  </p>
                )}
              </div>

              {/* Keepsake Postage Stamp & Wax Monogram Corner */}
              <div
                aria-hidden="true"
                className="flex h-14 w-12 flex-col items-center justify-center rounded-md border border-dashed px-1.5 py-1"
                style={{
                  borderColor: palette.goldAccent,
                  backgroundColor: palette.isDark
                    ? "rgba(255,255,255,0.06)"
                    : "rgba(255,255,255,0.55)",
                }}
              >
                <WaxSeal
                  config={resolved.waxSeal}
                  size="xs"
                  reducedMotion={reducedMotion}
                />
              </div>
            </div>

            <div className="my-auto py-4 text-center">
              <p
                className="text-[10px] font-semibold uppercase tracking-[0.22em]"
                style={{ color: palette.muted }}
              >
                Private Correspondence
              </p>
              <p
                className="font-display mt-2 text-2xl font-semibold italic sm:text-3xl"
                style={{ color: palette.ink }}
              >
                {recipientLabel || "Dearest Friend"}
              </p>
            </div>

            <div
              className="border-t pt-2.5 text-center text-[11px] italic"
              style={{
                borderColor: palette.pocketBorder,
                color: palette.muted,
              }}
            >
              {statusLine || "Sealed with care · Turn to open"}
            </div>
          </div>
        ) : (
          /* BACK VIEW: Sealed Pocket + Animated Flap + Wax Seal */
          <>
            {/* Soft lower envelope pocket fold diagonals for paper depth */}
            <svg
              viewBox="0 0 400 260"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 z-10 h-full w-full opacity-55"
              aria-hidden="true"
            >
              <path
                d="M0 260 L200 120 L400 260"
                fill="none"
                stroke={palette.pocketBorder}
                strokeWidth="1.2"
              />
            </svg>

            <EnvelopeFlap
              palette={palette}
              borderStyle={resolved.borderStyle}
              isOpen={isFlapOpen}
              reducedMotion={reducedMotion}
            />

            <div className="relative z-40 mt-1 text-left">
              {occasionLabel && (
                <p
                  className="text-[11px] font-semibold uppercase tracking-[0.18em]"
                  style={{ color: palette.muted }}
                >
                  {occasionLabel}
                </p>
              )}
            </div>

            {/* Wax Seal positioned over the flap apex */}
            <div className="relative z-40 my-auto flex flex-col items-center justify-center pt-5">
              <WaxSeal
                config={resolved.waxSeal}
                size="lg"
                interactive={interactiveSeal}
                disabled={isSealBroken}
                broken={isSealBroken}
                pulsePrompt={pulseSeal}
                reducedMotion={reducedMotion}
                ariaLabel={sealAriaLabel}
                onClick={onSealClick}
              />
            </div>

            {statusLine && (
              <div className="relative z-40 text-center">
                <p
                  className="font-display text-base italic"
                  style={{ color: palette.ink }}
                >
                  {statusLine}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
