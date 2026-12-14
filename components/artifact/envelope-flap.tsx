"use client";

import type {
  EnvelopeBorderStyle,
  EnvelopePaletteSpec,
} from "@/lib/experiences/artifact";

export interface EnvelopeFlapProps {
  palette: EnvelopePaletteSpec;
  borderStyle: EnvelopeBorderStyle;
  isOpen: boolean;
  reducedMotion?: boolean;
  className?: string;
}

export function EnvelopeFlap({
  palette,
  borderStyle,
  isOpen,
  reducedMotion = false,
  className = "",
}: EnvelopeFlapProps) {
  const strokeColor =
    borderStyle === "none"
      ? palette.pocketBorder
      : palette.goldAccent;

  return (
    <div
      data-flap-open={isOpen ? "true" : "false"}
      className={`pointer-events-none absolute inset-x-0 top-0 z-30 h-36 origin-top sm:h-40 ${
        reducedMotion
          ? ""
          : "transition-transform duration-700 ease-out"
      } ${className}`}
      style={{
        transformStyle: "preserve-3d",
        transform: isOpen ? "rotateX(-165deg)" : "rotateX(0deg)",
      }}
    >
      <svg
        viewBox="0 0 400 160"
        preserveAspectRatio="none"
        className="h-full w-full drop-shadow-sm"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="everletter-flap-shade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.flapFill} />
            <stop offset="100%" stopColor={palette.linerFill} />
          </linearGradient>
        </defs>
        <path
          d="M0 0 L400 0 L214 140 Q200 151 186 140 Z"
          fill={isOpen ? palette.linerFill : "url(#everletter-flap-shade)"}
          stroke={strokeColor}
          strokeOpacity={borderStyle === "none" ? 0.55 : 0.72}
          strokeWidth={borderStyle === "double-filigree" ? "2" : "1.5"}
        />
        {(borderStyle === "gold-hairline" ||
          borderStyle === "double-filigree" ||
          borderStyle === "pressed-frame") && (
          <path
            d="M18 8 L382 8 L209 132 Q200 139 191 132 Z"
            fill="none"
            stroke={palette.goldAccent}
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeDasharray={
              borderStyle === "pressed-frame" ? "3 3" : undefined
            }
          />
        )}
      </svg>
    </div>
  );
}
