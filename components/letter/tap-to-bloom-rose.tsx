"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { RotateCcw, Sparkles, Volume2 } from "lucide-react";
import { resolveRosePalette } from "@/lib/experiences/rose-palettes";
import type {
  BloomingFlowerElement,
  RoseSoundEffect,
} from "@/lib/experiences/types";
import type { RecipientCopy } from "@/lib/i18n-copy";

export interface TapToBloomRoseProps {
  element: BloomingFlowerElement;
  copy: Pick<
    RecipientCopy,
    | "bloomed"
    | "bloomHint"
    | "holdToBloomHint"
    | "bloomingStatus"
    | "replayBloom"
    | "tapAgainSecondNote"
    | "secondNoteRevealed"
  >;
  isDark: boolean;
  accentColor: string;
  reducedMotion?: boolean;
  compact?: boolean;
  onFirstBloom?: () => void;
  onBloomCompleted?: () => void;
  onSecondMessageReveal?: () => void;
}

const HOLD_REQUIRED_MS = 900;

const PARTICLE_SPECS = [
  { cx: 112, cy: 102, r: 2.2, dx: "-26px", dy: "-48px", rot: "-24deg", delay: "0.28s", dur: "2.4s", isPetal: false },
  { cx: 148, cy: 96, r: 2.5, dx: "28px", dy: "-52px", rot: "36deg", delay: "0.42s", dur: "2.6s", isPetal: false },
  { cx: 96, cy: 116, r: 3.1, dx: "-34px", dy: "-28px", rot: "-52deg", delay: "0.52s", dur: "2.9s", isPetal: true },
  { cx: 164, cy: 114, r: 3.0, dx: "34px", dy: "-32px", rot: "48deg", delay: "0.62s", dur: "2.8s", isPetal: true },
  { cx: 130, cy: 86, r: 2.0, dx: "4px", dy: "-58px", rot: "16deg", delay: "0.36s", dur: "2.5s", isPetal: false },
];

function playBloomChime(effect: RoseSoundEffect | undefined) {
  if (!effect || effect === "none" || typeof window === "undefined") {
    return;
  }
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) {
    return;
  }

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes =
      effect === "harp-bloom"
        ? [523.25, 659.25, 783.99, 987.77, 1046.5]
        : [587.33, 739.99, 880];
    const spacing = effect === "harp-bloom" ? 0.14 : 0.2;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = effect === "harp-bloom" ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now + idx * spacing);

      gain.gain.setValueAtTime(0.0001, now + idx * spacing);
      gain.gain.exponentialRampToValueAtTime(
        0.055,
        now + idx * spacing + 0.04
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + idx * spacing + 1.15
      );

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * spacing);
      osc.stop(now + idx * spacing + 1.2);
    });

    setTimeout(() => {
      void ctx.close?.().catch(() => undefined);
    }, 2400);
  } catch {
    // Gracefully skip audio on restricted devices
  }
}

export function TapToBloomRose({
  element,
  copy,
  isDark,
  accentColor,
  reducedMotion = false,
  compact = false,
  onFirstBloom,
  onBloomCompleted,
  onSecondMessageReveal,
}: TapToBloomRoseProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [phase, setPhase] = useState<"bud" | "blooming" | "bloomed">("bud");
  const [secondRevealed, setSecondRevealed] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [replayEpoch, setReplayEpoch] = useState(0);

  const hasReportedFirstBloomRef = useRef(false);
  const hasReportedCompletedRef = useRef(false);
  const hasReportedSecondRef = useRef(false);
  const bloomTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const replayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdStartRef = useRef<number>(0);

  const durationMs = Math.min(
    4000,
    Math.max(1200, element.bloomDurationMs ?? 2200)
  );
  const mode = element.interactionMode ?? "tap";
  const showDewDrops = element.showDewDrops !== false;
  const palette = resolveRosePalette(element.roseColor, element.customRoseHex);

  const clearAllTimers = useCallback(() => {
    if (bloomTimerRef.current) {
      clearTimeout(bloomTimerRef.current);
      bloomTimerRef.current = null;
    }
    if (replayTimerRef.current) {
      clearTimeout(replayTimerRef.current);
      replayTimerRef.current = null;
    }
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const stopHold = useCallback(() => {
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    setIsHolding(false);
    setHoldProgress(0);
  }, []);

  const triggerBloom = useCallback(
    (isReplayRun = false) => {
      clearAllTimers();
      stopHold();

      if (!isReplayRun && !hasReportedFirstBloomRef.current) {
        hasReportedFirstBloomRef.current = true;
        onFirstBloom?.();
      }

      playBloomChime(element.soundEffect);

      if (reducedMotion) {
        setPhase("bloomed");
        if (!isReplayRun && !hasReportedCompletedRef.current) {
          hasReportedCompletedRef.current = true;
          onBloomCompleted?.();
        }
        return;
      }

      setPhase("blooming");
      bloomTimerRef.current = setTimeout(() => {
        setPhase("bloomed");
        if (!hasReportedCompletedRef.current) {
          hasReportedCompletedRef.current = true;
          onBloomCompleted?.();
        }
      }, durationMs);
    },
    [
      clearAllTimers,
      durationMs,
      element.soundEffect,
      onBloomCompleted,
      onFirstBloom,
      reducedMotion,
      stopHold,
    ]
  );

  const handleSecondReveal = useCallback(() => {
    if (!element.secondMessage) {
      return;
    }
    setSecondRevealed(true);
    if (!hasReportedSecondRef.current) {
      hasReportedSecondRef.current = true;
      onSecondMessageReveal?.();
    }
  }, [element.secondMessage, onSecondMessageReveal]);

  const handlePrimaryActivate = useCallback(() => {
    if (phase === "bud") {
      triggerBloom(false);
      return;
    }
    if (phase === "bloomed" && element.secondMessage && !secondRevealed) {
      handleSecondReveal();
    }
  }, [element.secondMessage, handleSecondReveal, phase, secondRevealed, triggerBloom]);

  const handleReplay = useCallback(() => {
    if (reducedMotion) {
      return;
    }
    clearAllTimers();
    stopHold();
    setPhase("bud");
    setReplayEpoch((prev) => prev + 1);
    replayTimerRef.current = setTimeout(() => {
      triggerBloom(true);
    }, 180);
  }, [clearAllTimers, reducedMotion, stopHold, triggerBloom]);

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (mode !== "hold" || phase !== "bud") {
      return;
    }
    if (event.button !== 0 && event.pointerType === "mouse") {
      return;
    }
    stopHold();
    setIsHolding(true);
    holdStartRef.current = Date.now();
    holdIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - holdStartRef.current;
      const pct = Math.min(1, elapsed / HOLD_REQUIRED_MS);
      setHoldProgress(pct);
      if (pct >= 1) {
        triggerBloom(false);
      }
    }, 32);
  };

  const handlePointerEnd = () => {
    if (mode === "hold" && phase === "bud") {
      stopHold();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handlePrimaryActivate();
    }
  };

  const isOpen = phase === "blooming" || phase === "bloomed";
  const canSecondTap =
    phase === "bloomed" && Boolean(element.secondMessage) && !secondRevealed;

  // Scale transition times cleanly with user's configured bloomDurationMs
  const tUnit = reducedMotion ? 0 : durationMs / 2200;
  const sepalStyle = {
    transitionDuration: `${Math.round(900 * tUnit)}ms`,
    transitionDelay: `${Math.round(40 * tUnit)}ms`,
  };
  const outerPetalStyle = (idx: number): CSSProperties => ({
    transitionDuration: `${Math.round(1150 * tUnit)}ms`,
    transitionDelay: `${Math.round((90 + idx * 55) * tUnit)}ms`,
  });
  const midPetalStyle = (idx: number): CSSProperties => ({
    transitionDuration: `${Math.round(1050 * tUnit)}ms`,
    transitionDelay: `${Math.round((340 + idx * 65) * tUnit)}ms`,
  });
  const innerPetalStyle = (idx: number): CSSProperties => ({
    transitionDuration: `${Math.round(950 * tUnit)}ms`,
    transitionDelay: `${Math.round((640 + idx * 70) * tUnit)}ms`,
  });

  const subtleInstruction =
    phase === "bud"
      ? element.flowerLabel ||
        (mode === "hold" ? copy.holdToBloomHint : copy.bloomHint)
      : phase === "blooming"
        ? copy.bloomingStatus
        : canSecondTap
          ? copy.tapAgainSecondNote
          : copy.bloomed;

  const holdRadius = 114;
  const holdCircumference = 2 * Math.PI * holdRadius;
  const holdDashOffset = holdCircumference * (1 - holdProgress);

  return (
    <div
      data-rose-element-id={element.id}
      data-rose-phase={phase}
      data-rose-color={element.roseColor ?? "blush-pink"}
      className={`relative overflow-hidden rounded-2xl border ${
        compact ? "p-4" : "p-5 sm:p-7"
      } ${
        isDark
          ? "border-[#dec49a]/25 bg-[#1b1f31]/75 text-[#f7f2eb]"
          : "border-[#c8a26b]/35 bg-gradient-to-b from-[#fcf8f3] via-[#faf2eb]/90 to-[#f7e9eb]/65 text-[#2d1f24]"
      }`}
    >
      {/* Card Heading */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
            {element.title}
          </h3>
          {element.soundEffect && element.soundEffect !== "none" && (
            <Volume2
              className="h-3.5 w-3.5 opacity-65"
              aria-hidden="true"
            />
          )}
        </div>

        <div className="flex items-center gap-2">
          {phase === "bloomed" && !reducedMotion && (
            <button
              type="button"
              onClick={handleReplay}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54] ${
                isDark
                  ? "border-[#dec49a]/35 bg-[#252a40] text-[#f7f2eb] hover:bg-[#313854]"
                  : "border-[#c8a26b]/45 bg-white/85 text-[#5e4b51] hover:border-[#9b3b54]/50 hover:text-[#2d1f24]"
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.replayBloom}</span>
            </button>
          )}
        </div>
      </div>

      {/* Central Interactive Botanical Rose Stage */}
      <div className="mt-4 flex flex-col items-center text-center">
        <button
          type="button"
          onClick={mode === "tap" || phase !== "bud" ? handlePrimaryActivate : undefined}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onPointerLeave={handlePointerEnd}
          onKeyDown={handleKeyDown}
          aria-label={
            canSecondTap
              ? copy.tapAgainSecondNote
              : phase === "bud"
                ? element.flowerLabel || copy.bloomHint
                : `${element.title} (${copy.bloomed})`
          }
          aria-expanded={isOpen}
          style={{
            touchAction: mode === "hold" && phase === "bud" ? "none" : "manipulation",
          }}
          className={`group relative flex flex-col items-center justify-center rounded-full p-2 transition-transform duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54] ${
            phase === "bud" || canSecondTap
              ? "cursor-pointer active:scale-[0.98]"
              : "cursor-default"
          } ${isHolding ? "scale-[0.97]" : "scale-100"}`}
        >
          {/* Ambient radial glow halo */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-4 rounded-full blur-xl transition-opacity duration-700 ${
              isOpen && !reducedMotion
                ? "tap-bloom-aura opacity-90"
                : isOpen
                  ? "opacity-65"
                  : "opacity-25 group-hover:opacity-45"
            }`}
            style={{ backgroundColor: palette.glowRgba }}
          />

          <svg
            key={`rose-svg-${replayEpoch}`}
            viewBox="0 0 260 272"
            aria-hidden="true"
            className={`relative z-10 overflow-visible select-none ${
              compact ? "h-52 w-52 sm:h-56 sm:w-56" : "h-60 w-60 sm:h-64 sm:w-64"
            }`}
          >
            <defs>
              <radialGradient id={`${uid}-glow`} cx="50%" cy="42%" r="48%">
                <stop offset="0%" stopColor={palette.edgeHighlight} stopOpacity="0.9" />
                <stop offset="55%" stopColor={palette.glowRgba} stopOpacity="0.35" />
                <stop offset="100%" stopColor={palette.glowRgba} stopOpacity="0" />
              </radialGradient>

              <linearGradient id={`${uid}-stem`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#354f34" />
                <stop offset="48%" stopColor="#597a4f" />
                <stop offset="100%" stopColor="#2e442c" />
              </linearGradient>

              <linearGradient id={`${uid}-leaf-l`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#779668" />
                <stop offset="55%" stopColor="#526f47" />
                <stop offset="100%" stopColor="#344a2d" />
              </linearGradient>

              <linearGradient id={`${uid}-leaf-r`} x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#83a173" />
                <stop offset="60%" stopColor="#4f6c45" />
                <stop offset="100%" stopColor="#2e4328" />
              </linearGradient>

              <linearGradient id={`${uid}-outer`} x1="18%" y1="4%" x2="72%" y2="96%">
                <stop offset="0%" stopColor={palette.edgeHighlight} />
                <stop offset="22%" stopColor={palette.outerLight} />
                <stop offset="68%" stopColor={palette.outerMid} />
                <stop offset="100%" stopColor={palette.deepShadow} />
              </linearGradient>

              <linearGradient id={`${uid}-mid`} x1="25%" y1="0%" x2="75%" y2="100%">
                <stop offset="0%" stopColor={palette.innerLight} />
                <stop offset="35%" stopColor={palette.innerMid} />
                <stop offset="82%" stopColor={palette.outerDark} />
                <stop offset="100%" stopColor={palette.deepShadow} />
              </linearGradient>

              <linearGradient id={`${uid}-inner`} x1="30%" y1="5%" x2="70%" y2="95%">
                <stop offset="0%" stopColor={palette.edgeHighlight} />
                <stop offset="32%" stopColor={palette.innerLight} />
                <stop offset="78%" stopColor={palette.innerDark} />
                <stop offset="100%" stopColor={palette.deepShadow} />
              </linearGradient>

              <radialGradient id={`${uid}-heart`} cx="50%" cy="46%" r="50%">
                <stop offset="0%" stopColor="#fff4cf" />
                <stop offset="45%" stopColor={palette.coreStamen} />
                <stop offset="100%" stopColor={palette.deepShadow} />
              </radialGradient>

              <filter id={`${uid}-soft-shadow`} x="-15%" y="-15%" width="130%" height="135%">
                <feDropShadow
                  dx="0"
                  dy="4"
                  stdDeviation="4.5"
                  floodColor={palette.deepShadow}
                  floodOpacity="0.28"
                />
              </filter>
            </defs>

            {/* Hold-to-Bloom circular gauge */}
            {mode === "hold" && phase === "bud" && (
              <g transform="translate(130 112)">
                <circle
                  r={holdRadius}
                  fill="none"
                  stroke={isDark ? "rgba(222,196,154,0.22)" : "rgba(200,162,107,0.28)"}
                  strokeWidth="2.5"
                />
                <circle
                  r={holdRadius}
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={holdCircumference}
                  strokeDashoffset={holdDashOffset}
                  transform="rotate(-90)"
                />
              </g>
            )}

            {/* Soft Aura behind blossom */}
            <circle
              cx="130"
              cy="108"
              r={isOpen ? 92 : 52}
              fill={`url(#${uid}-glow)`}
              style={{
                transition: reducedMotion ? "none" : `r ${Math.round(durationMs * 0.7)}ms ease-out`,
              }}
            />

            {/* Floating particles & tiny drifting petals on bloom (lightweight, <=5 items) */}
            {isOpen && !reducedMotion && (
              <g>
                {PARTICLE_SPECS.map((pt, idx) =>
                  pt.isPetal ? (
                    <path
                      key={`pt-${idx}`}
                      d={`M${pt.cx} ${pt.cy} C${pt.cx - 4} ${pt.cy - 6}, ${pt.cx + 5} ${pt.cy - 7}, ${pt.cx + 3} ${pt.cy + 1} C${pt.cx + 1} ${pt.cy + 4}, ${pt.cx - 2} ${pt.cy + 3}, ${pt.cx} ${pt.cy} Z`}
                      fill={palette.innerLight}
                      className="tap-bloom-particle"
                      style={
                        {
                          "--bloom-dx": pt.dx,
                          "--bloom-dy": pt.dy,
                          "--bloom-rot": pt.rot,
                          "--bloom-p-delay": pt.delay,
                          "--bloom-p-dur": pt.dur,
                        } as CSSProperties
                      }
                    />
                  ) : (
                    <circle
                      key={`pt-${idx}`}
                      cx={pt.cx}
                      cy={pt.cy}
                      r={pt.r}
                      fill={palette.edgeHighlight}
                      className="tap-bloom-particle"
                      style={
                        {
                          "--bloom-dx": pt.dx,
                          "--bloom-dy": pt.dy,
                          "--bloom-rot": pt.rot,
                          "--bloom-p-delay": pt.delay,
                          "--bloom-p-dur": pt.dur,
                        } as CSSProperties
                      }
                    />
                  )
                )}
              </g>
            )}

            {/* Botanical Stem, Thorns & Serrated Leaves */}
            <g>
              {/* Main organic curved stem meeting calyx cleanly at (130, 138) */}
              <path
                d="M130 138 C128 174, 127 216, 132 260"
                fill="none"
                stroke={`url(#${uid}-stem)`}
                strokeWidth="6.4"
                strokeLinecap="round"
              />
              {/* Subtle highlight along stem */}
              <path
                d="M128.6 144 C127.2 176, 126.5 216, 130.5 256"
                fill="none"
                stroke="rgba(225,240,210,0.3)"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              {/* Two delicate thorns */}
              <path
                d="M128 182 L121 178 L128 187 Z"
                fill="#4a6242"
              />
              <path
                d="M130 222 L137 217 L130 227 Z"
                fill="#41573b"
              />

              {/* Left serrated rose leaf */}
              <g
                className="tap-bloom-sepal"
                style={{
                  transformOrigin: "128px 197px",
                  transform: isOpen ? "rotate(-6deg)" : "rotate(0deg)",
                  transitionDuration: `${Math.round(1200 * tUnit)}ms`,
                }}
              >
                <path
                  d="M128 197 C115 190, 96 176, 78 174 C76 184, 83 196, 95 204 C107 211, 121 206, 128 197 Z"
                  fill={`url(#${uid}-leaf-l)`}
                />
                <path
                  d="M127 197 C112 189, 95 182, 81 176 M112 190 L108 181 M102 186 L97 178 M108 195 L100 198"
                  fill="none"
                  stroke="rgba(218,236,204,0.34)"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                />
              </g>

              {/* Right serrated rose leaf pair */}
              <g
                className="tap-bloom-sepal"
                style={{
                  transformOrigin: "130px 214px",
                  transform: isOpen ? "rotate(7deg)" : "rotate(0deg)",
                  transitionDuration: `${Math.round(1200 * tUnit)}ms`,
                }}
              >
                <path
                  d="M130 214 C144 205, 165 194, 184 195 C184 206, 174 218, 161 223 C149 228, 136 222, 130 214 Z"
                  fill={`url(#${uid}-leaf-r)`}
                />
                <path
                  d="M131 214 C148 206, 165 201, 180 197 M148 206 L154 198 M160 202 L166 196 M152 213 L161 217"
                  fill="none"
                  stroke="rgba(218,236,204,0.34)"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                />
              </g>
            </g>

            {/* Back Calyx Sepals behind petals */}
            <g>
              {/* Left back sepal curling outward from calyx */}
              <path
                d="M126 138 C113 130, 104 112, 107 94 C114 108, 121 124, 129 136 Z"
                fill="#527147"
                className="tap-bloom-sepal"
                style={{
                  ...sepalStyle,
                  transformOrigin: "127px 138px",
                  transform: isOpen ? "rotate(-56deg)" : "rotate(-3deg)",
                }}
              />
              {/* Right back sepal curling outward from calyx */}
              <path
                d="M134 138 C147 130, 156 112, 153 94 C146 108, 139 124, 131 136 Z"
                fill="#44613b"
                className="tap-bloom-sepal"
                style={{
                  ...sepalStyle,
                  transformOrigin: "133px 138px",
                  transform: isOpen ? "rotate(56deg)" : "rotate(3deg)",
                }}
              />
            </g>

            {/* ROSE HEAD — All petals tightly anchored into the calyx receptacle at (130, 136) */}
            <g filter={`url(#${uid}-soft-shadow)`}>
              {/* Layer 0: Tall Back Crown Petal */}
              <g
                className="tap-bloom-petal"
                style={{
                  ...outerPetalStyle(0),
                  transformOrigin: "130px 136px",
                  transform: isOpen ? "scale(1.12, 1.08)" : "scale(0.76, 0.88)",
                }}
              >
                <path
                  d="M130 138 C110 136, 94 114, 96 86 C98 62, 114 48, 130 48 C146 48, 162 62, 164 86 C166 114, 150 136, 130 138 Z"
                  fill={`url(#${uid}-outer)`}
                  stroke={palette.edgeHighlight}
                  strokeOpacity="0.4"
                  strokeWidth="0.7"
                />
                <path
                  d="M130 56 C126 78, 127 104, 130 134 M113 66 C116 88, 120 108, 124 130 M147 66 C144 88, 140 108, 136 130"
                  fill="none"
                  stroke={palette.veinStroke}
                  strokeOpacity="0.2"
                  strokeWidth="0.85"
                />
              </g>

              {/* Lower-Left Sweeping Guard Petal */}
              <g
                className="tap-bloom-petal"
                style={{
                  ...outerPetalStyle(1),
                  transformOrigin: "130px 136px",
                  transform: isOpen
                    ? "rotate(-62deg) scale(1.06, 1)"
                    : "rotate(-7deg) scale(0.74, 0.86)",
                }}
              >
                <path
                  d="M130 137 C104 135, 84 118, 84 94 C84 74, 102 64, 120 76 C132 85, 134 116, 130 137 Z"
                  fill={`url(#${uid}-mid)`}
                  stroke={palette.edgeHighlight}
                  strokeOpacity="0.4"
                  strokeWidth="0.65"
                />
              </g>

              {/* Lower-Right Sweeping Guard Petal */}
              <g
                className="tap-bloom-petal"
                style={{
                  ...outerPetalStyle(2),
                  transformOrigin: "130px 136px",
                  transform: isOpen
                    ? "rotate(62deg) scale(1.06, 1)"
                    : "rotate(7deg) scale(0.74, 0.86)",
                }}
              >
                <path
                  d="M130 137 C156 135, 176 118, 176 94 C176 74, 158 64, 140 76 C128 85, 126 116, 130 137 Z"
                  fill={`url(#${uid}-mid)`}
                  stroke={palette.edgeHighlight}
                  strokeOpacity="0.4"
                  strokeWidth="0.65"
                />
              </g>

              {/* Upper-Left Outer Guard Petal */}
              <g
                className="tap-bloom-petal"
                style={{
                  ...outerPetalStyle(3),
                  transformOrigin: "130px 136px",
                  transform: isOpen
                    ? "rotate(-40deg) scale(1.08, 1.04)"
                    : "rotate(-4deg) scale(0.8, 0.9)",
                }}
              >
                <path
                  d="M130 137 C106 134, 86 112, 86 82 C86 60, 104 48, 122 60 C133 68, 135 112, 130 137 Z"
                  fill={`url(#${uid}-outer)`}
                  stroke={palette.edgeHighlight}
                  strokeOpacity="0.5"
                  strokeWidth="0.7"
                />
                <path
                  d="M98 68 C108 86, 117 108, 126 132 M92 84 C102 98, 113 114, 122 131"
                  fill="none"
                  stroke={palette.veinStroke}
                  strokeOpacity="0.22"
                  strokeWidth="0.8"
                />
              </g>

              {/* Upper-Right Outer Guard Petal */}
              <g
                className="tap-bloom-petal"
                style={{
                  ...outerPetalStyle(4),
                  transformOrigin: "130px 136px",
                  transform: isOpen
                    ? "rotate(40deg) scale(1.08, 1.04)"
                    : "rotate(4deg) scale(0.8, 0.9)",
                }}
              >
                <path
                  d="M130 137 C154 134, 174 112, 174 82 C174 60, 156 48, 138 60 C127 68, 125 112, 130 137 Z"
                  fill={`url(#${uid}-outer)`}
                  stroke={palette.edgeHighlight}
                  strokeOpacity="0.5"
                  strokeWidth="0.7"
                />
                <path
                  d="M162 68 C152 86, 143 108, 134 132 M168 84 C158 98, 147 114, 138 131"
                  fill="none"
                  stroke={palette.veinStroke}
                  strokeOpacity="0.22"
                  strokeWidth="0.8"
                />
              </g>

              {/* Layer 2: Middle Cupped Petals */}
              <g
                className="tap-bloom-petal"
                style={{
                  ...midPetalStyle(0),
                  transformOrigin: "130px 136px",
                  transform: isOpen ? "scale(1.03, 1.02)" : "scale(0.78, 0.88)",
                }}
              >
                <path
                  d="M130 137 C112 134, 100 114, 102 90 C104 70, 117 58, 130 58 C143 58, 156 70, 158 90 C160 114, 148 134, 130 137 Z"
                  fill={`url(#${uid}-mid)`}
                  stroke={palette.edgeHighlight}
                  strokeOpacity="0.46"
                  strokeWidth="0.7"
                />
              </g>

              <g
                className="tap-bloom-petal"
                style={{
                  ...midPetalStyle(1),
                  transformOrigin: "130px 136px",
                  transform: isOpen
                    ? "rotate(-24deg) scale(1.03, 1)"
                    : "rotate(-3deg) scale(0.82, 0.9)",
                }}
              >
                <path
                  d="M130 137 C109 133, 96 112, 99 88 C102 68, 118 60, 129 72 C136 82, 135 114, 130 137 Z"
                  fill={`url(#${uid}-mid)`}
                  stroke={palette.edgeHighlight}
                  strokeOpacity="0.54"
                  strokeWidth="0.75"
                />
              </g>

              <g
                className="tap-bloom-petal"
                style={{
                  ...midPetalStyle(2),
                  transformOrigin: "130px 136px",
                  transform: isOpen
                    ? "rotate(24deg) scale(1.03, 1)"
                    : "rotate(3deg) scale(0.82, 0.9)",
                }}
              >
                <path
                  d="M130 137 C151 133, 164 112, 161 88 C158 68, 142 60, 131 72 C124 82, 125 114, 130 137 Z"
                  fill={`url(#${uid}-mid)`}
                  stroke={palette.edgeHighlight}
                  strokeOpacity="0.54"
                  strokeWidth="0.75"
                />
              </g>

              {/* Luminous Floral Heart & Stamens (revealed as inner spiral unfurls) */}
              <g
                className="tap-bloom-petal"
                style={{
                  transitionDuration: `${Math.round(900 * tUnit)}ms`,
                  transitionDelay: `${Math.round(680 * tUnit)}ms`,
                  opacity: isOpen ? 1 : 0,
                  transformOrigin: "130px 96px",
                  transform: isOpen ? "scale(1)" : "scale(0.45)",
                }}
              >
                <circle cx="130" cy="96" r="14" fill={`url(#${uid}-heart)`} />
                {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => {
                  const rad = (angle * Math.PI) / 180;
                  const x2 = 130 + Math.cos(rad) * 10.5;
                  const y2 = 96 + Math.sin(rad) * 9.5;
                  return (
                    <g key={angle}>
                      <line
                        x1="130"
                        y1="96"
                        x2={x2}
                        y2={y2}
                        stroke={palette.coreStamen}
                        strokeWidth="0.9"
                        strokeOpacity="0.82"
                      />
                      <circle cx={x2} cy={y2} r="1.4" fill="#fff1be" />
                    </g>
                  );
                })}
              </g>

              {/* Layer 3: Inner Curled Spiral Petals */}
              <g
                className="tap-bloom-petal"
                style={{
                  ...innerPetalStyle(0),
                  transformOrigin: "130px 136px",
                  transform: isOpen
                    ? "rotate(-17deg) scale(0.96, 0.96)"
                    : "rotate(-2deg) scale(0.9, 0.94)",
                }}
              >
                <path
                  d="M130 136 C113 131, 105 112, 109 90 C112 76, 124 72, 132 82 C138 92, 135 118, 130 136 Z"
                  fill={`url(#${uid}-inner)`}
                  stroke={palette.edgeHighlight}
                  strokeOpacity="0.62"
                  strokeWidth="0.8"
                />
              </g>

              <g
                className="tap-bloom-petal"
                style={{
                  ...innerPetalStyle(1),
                  transformOrigin: "130px 136px",
                  transform: isOpen
                    ? "rotate(17deg) scale(0.96, 0.96)"
                    : "rotate(2deg) scale(0.9, 0.94)",
                }}
              >
                <path
                  d="M130 136 C147 131, 155 112, 151 90 C148 76, 136 72, 128 82 C122 92, 125 118, 130 136 Z"
                  fill={`url(#${uid}-inner)`}
                  stroke={palette.edgeHighlight}
                  strokeOpacity="0.62"
                  strokeWidth="0.8"
                />
              </g>

              {/* Front Embracing Cup Petal + Spiral Bud Fold */}
              <g
                className="tap-bloom-petal"
                style={{
                  ...innerPetalStyle(2),
                  transformOrigin: "130px 136px",
                  transform: isOpen ? "scale(1.04, 0.84)" : "scale(0.94, 0.98)",
                }}
              >
                <path
                  d="M130 138 C115 136, 106 121, 108 102 C110 88, 120 82, 130 84 C140 82, 150 88, 152 102 C154 121, 145 136, 130 138 Z"
                  fill={`url(#${uid}-inner)`}
                  stroke={palette.edgeHighlight}
                  strokeOpacity="0.72"
                  strokeWidth="0.85"
                />
                {/* Delicate upper curled lip */}
                <path
                  d="M113 96 C121 90, 139 90, 147 96"
                  fill="none"
                  stroke={palette.edgeHighlight}
                  strokeOpacity="0.85"
                  strokeWidth="1.15"
                  strokeLinecap="round"
                />
                {/* Furled spiral bud crease inside front cup */}
                <path
                  d="M122 92 C128 86, 137 89, 134 96 C131 101, 123 99, 125 93"
                  fill="none"
                  stroke={palette.veinStroke}
                  strokeOpacity={isOpen ? 0.16 : 0.36}
                  strokeWidth="1.05"
                  strokeLinecap="round"
                />
              </g>

              {/* Optional Tiny Specular Dew Droplets anchored around blossom */}
              {showDewDrops && (
                <g
                  className="tap-bloom-petal"
                  style={{
                    transitionDuration: `${Math.round(800 * tUnit)}ms`,
                    transformOrigin: "130px 110px",
                    transform: isOpen ? "scale(1.04)" : "scale(0.88)",
                  }}
                >
                  <g transform="translate(105 92)">
                    <ellipse cx="0" cy="1.2" rx="2.5" ry="2.1" fill={palette.deepShadow} fillOpacity="0.22" />
                    <ellipse cx="0" cy="0" rx="2.3" ry="2" fill="rgba(255,255,255,0.68)" />
                    <circle cx="-0.7" cy="-0.7" r="0.8" fill="#ffffff" />
                  </g>
                  <g transform="translate(152 89)">
                    <ellipse cx="0" cy="1" rx="2.1" ry="1.8" fill={palette.deepShadow} fillOpacity="0.22" />
                    <ellipse cx="0" cy="0" rx="1.9" ry="1.7" fill="rgba(255,255,255,0.66)" />
                    <circle cx="-0.6" cy="-0.6" r="0.7" fill="#ffffff" />
                  </g>
                  <g transform="translate(136 118)">
                    <ellipse cx="0" cy="0.8" rx="1.8" ry="1.5" fill={palette.deepShadow} fillOpacity="0.2" />
                    <ellipse cx="0" cy="0" rx="1.6" ry="1.4" fill="rgba(255,255,255,0.72)" />
                    <circle cx="-0.5" cy="-0.5" r="0.55" fill="#ffffff" />
                  </g>
                </g>
              )}
            </g>

            {/* Front Calyx Receptacle Cup & Front Tip Sepal cradling all petal bases cleanly */}
            <g>
              <path
                d="M119 131 C121 146, 139 146, 141 131 C136 136, 124 136, 119 131 Z"
                fill="#48633e"
              />
              <path
                d="M127 137 C127 126, 128 116, 130 107 C132 116, 133 126, 133 137 Z"
                fill="#56764a"
                className="tap-bloom-sepal"
                style={{
                  ...sepalStyle,
                  transformOrigin: "130px 138px",
                  transform: isOpen ? "scale(1.05, 0.52)" : "scale(1, 0.94)",
                }}
              />
            </g>
          </svg>

          {/* Concise prompt below bud / status badge */}
          <span
            className={`mt-1 inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-4 py-1 text-xs font-semibold tracking-wide transition-colors ${
              isOpen
                ? isDark
                  ? "bg-[#312b42] text-[#dec49a]"
                  : "bg-[#f7dfe3]/85 text-[#7c2b41]"
                : isDark
                  ? "border border-[#dec49a]/40 bg-[#252a40] text-[#fcf8f3]"
                  : "border border-[#c8a26b]/45 bg-white/90 text-[#7c2b41] shadow-xs"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{subtleInstruction}</span>
          </span>
        </button>

        {/* Secret Message Container — strictly absent from DOM until user triggers bloom */}
        {isOpen && (
          <div
            aria-live="polite"
            className={`mt-4 w-full max-w-lg rounded-2xl border px-5 py-4 text-center shadow-sm ${
              reducedMotion ? "" : "tap-bloom-secret-reveal"
            } ${
              isDark
                ? "border-[#dec49a]/35 bg-[#23283d]/95 text-[#f7f2eb]"
                : "border-[#c8a26b]/35 bg-[#fcf8f3]/95 text-[#2d1f24]"
            }`}
            style={
              reducedMotion
                ? undefined
                : {
                    animationDelay: `${Math.round(durationMs * 0.42)}ms`,
                    animationFillMode: "both",
                  }
            }
          >
            {element.dedication && (
              <p
                className={`text-xs font-semibold uppercase tracking-[0.16em] ${
                  isDark ? "text-[#dec49a]" : "text-[#9b3b54]"
                }`}
              >
                {element.dedication}
              </p>
            )}

            <p className="font-display mt-1.5 whitespace-pre-line text-lg italic leading-relaxed sm:text-xl">
              “{element.petalNote}”
            </p>

            {element.closingSignature && (
              <p
                className={`mt-2 text-xs font-medium tracking-wide ${
                  isDark ? "text-[#cbb9d0]" : "text-[#6f836a]"
                }`}
              >
                — {element.closingSignature}
              </p>
            )}

            {element.secondMessage && !secondRevealed && (
              <button
                type="button"
                onClick={handleSecondReveal}
                className={`mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54] ${
                  isDark
                    ? "border-[#dec49a]/40 bg-[#2d334d] text-[#dec49a] hover:bg-[#384061]"
                    : "border-[#9b3b54]/35 bg-[#fdf3f4] text-[#7c2b41] hover:bg-[#f7dfe3]"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.tapAgainSecondNote}</span>
              </button>
            )}

            {element.secondMessage && secondRevealed && (
              <div
                className={`mt-3 border-t pt-3 ${
                  isDark ? "border-[#dec49a]/25" : "border-[#c8a26b]/30"
                }`}
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.15em] opacity-75">
                  {copy.secondNoteRevealed}
                </p>
                <p className="mt-1 whitespace-pre-line font-display text-base leading-relaxed">
                  {element.secondMessage}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
