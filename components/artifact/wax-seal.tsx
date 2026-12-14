"use client";

import { Heart } from "lucide-react";
import {
  DEFAULT_WAX_SEAL_STYLE,
  WAX_SEAL_PALETTES,
  type WaxSealCustomization,
} from "@/lib/experiences/artifact";

export interface WaxSealProps {
  config?: Partial<WaxSealCustomization> | null;
  size?: "xs" | "sm" | "md" | "lg";
  interactive?: boolean;
  disabled?: boolean;
  broken?: boolean;
  pulsePrompt?: boolean;
  reducedMotion?: boolean;
  ariaLabel?: string;
  onClick?: () => void;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<WaxSealProps["size"]>, string> = {
  xs: "h-9 w-9",
  sm: "h-11 w-11",
  md: "h-16 w-16",
  lg: "h-16 w-16 sm:h-[4.5rem] sm:w-[4.5rem]",
};

function renderSealEmblem(
  emblem: WaxSealCustomization["emblem"],
  emblemText: string,
  color: string,
  size: NonNullable<WaxSealProps["size"]>
) {
  const iconSize =
    size === "xs"
      ? "h-3.5 w-3.5"
      : size === "sm"
        ? "h-4.5 w-4.5"
        : "h-7 w-7";

  if (emblem === "none") {
    return (
      <span
        aria-hidden="true"
        className="h-3/5 w-3/5 rounded-full border border-white/35 opacity-80"
      />
    );
  }

  if (emblem === "flower") {
    return (
      <svg
        viewBox="0 0 32 32"
        className={iconSize}
        fill="none"
        aria-hidden="true"
      >
        <g fill={color} fillOpacity="0.92">
          <ellipse cx="16" cy="8.2" rx="3.4" ry="5.2" />
          <ellipse
            cx="23.4"
            cy="13.6"
            rx="3.4"
            ry="5.2"
            transform="rotate(72 23.4 13.6)"
          />
          <ellipse
            cx="20.6"
            cy="22.3"
            rx="3.4"
            ry="5.2"
            transform="rotate(144 20.6 22.3)"
          />
          <ellipse
            cx="11.4"
            cy="22.3"
            rx="3.4"
            ry="5.2"
            transform="rotate(216 11.4 22.3)"
          />
          <ellipse
            cx="8.6"
            cy="13.6"
            rx="3.4"
            ry="5.2"
            transform="rotate(288 8.6 13.6)"
          />
        </g>
        <circle cx="16" cy="16" r="2.6" fill="rgba(255,244,218,0.9)" />
      </svg>
    );
  }

  if (emblem === "monogram" || emblem === "custom") {
    const cleanText = emblemText.trim().slice(0, 4) || "EL";
    const textSize =
      size === "xs"
        ? "text-[9px]"
        : size === "sm"
          ? "text-[11px]"
          : cleanText.length > 2
            ? "text-xs"
            : "text-base";

    return (
      <span
        aria-hidden="true"
        className={`font-display font-semibold uppercase tracking-[0.08em] leading-none drop-shadow-xs ${textSize}`}
        style={{ color }}
      >
        {cleanText}
      </span>
    );
  }

  return (
    <Heart
      className={iconSize}
      fill="currentColor"
      style={{ color }}
      aria-hidden="true"
    />
  );
}

export function WaxSeal({
  config,
  size = "md",
  interactive = false,
  disabled = false,
  broken = false,
  pulsePrompt = false,
  reducedMotion = false,
  ariaLabel = "Tap wax seal to open",
  onClick,
  className = "",
}: WaxSealProps) {
  const merged: WaxSealCustomization = {
    shape: config?.shape ?? DEFAULT_WAX_SEAL_STYLE.shape,
    color: config?.color ?? DEFAULT_WAX_SEAL_STYLE.color,
    emblem: config?.emblem ?? DEFAULT_WAX_SEAL_STYLE.emblem,
    emblemText: config?.emblemText ?? "",
  };
  const palette =
    WAX_SEAL_PALETTES[merged.color] ?? WAX_SEAL_PALETTES.blush;
  const sizeClass = SIZE_CLASSES[size];

  const shapeRadiusStyle: React.CSSProperties =
    merged.shape === "square-signet"
      ? { borderRadius: "28%" }
      : merged.shape === "scalloped-petal"
        ? { borderRadius: "42% 58% 46% 54% / 54% 44% 56% 46%" }
        : { borderRadius: "9999px" };

  const body = (
    <span
      data-wax-shape={merged.shape}
      data-wax-color={merged.color}
      data-wax-emblem={merged.emblem}
      className={`relative inline-flex items-center justify-center transition-transform duration-300 motion-reduce:transition-none ${sizeClass} ${
        interactive && !disabled ? "group-hover:scale-105" : ""
      } ${
        pulsePrompt && !reducedMotion
          ? "ring-4 ring-[#d48395]/35 scale-105"
          : ""
      }`}
      style={{
        ...shapeRadiusStyle,
        background: palette.gradient,
        border: `2px solid ${palette.rimBorder}`,
        boxShadow: `inset 0 2px 6px rgba(255,255,255,0.42), inset 0 -4px 8px rgba(45,14,23,0.34), ${palette.shadow}`,
      }}
    >
      {/* Inner pressed wax ring */}
      {merged.shape === "heart-medallion" ? (
        <svg
          viewBox="0 0 64 64"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
          aria-hidden="true"
        >
          <path
            d="M32 54 C14 42 8 31 8 21 C8 13.5 14 8 21 8 C25.8 8 29.8 10.6 32 14.4 C34.2 10.6 38.2 8 43 8 C50 8 56 13.5 56 21 C56 31 50 42 32 54 Z"
            fill="none"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="2"
          />
        </svg>
      ) : merged.shape === "scalloped-petal" ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[4px] rounded-full border border-dashed border-white/35"
        />
      ) : (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[5px] border border-white/30"
          style={shapeRadiusStyle}
        />
      )}

      {/* Embossed emblem */}
      <span className="relative z-10 flex items-center justify-center">
        {renderSealEmblem(
          merged.emblem,
          merged.emblemText ?? "",
          palette.emblemColor,
          size
        )}
      </span>

      {/* Subtle wax fracture line when broken */}
      {broken && (
        <svg
          viewBox="0 0 64 64"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
          aria-hidden="true"
        >
          <path
            d="M22 6 L31 24 L27 36 L38 58"
            stroke="rgba(255,248,243,0.85)"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      )}
    </span>
  );

  if (interactive) {
    return (
      <button
        type="button"
        disabled={disabled}
        aria-hidden={broken}
        tabIndex={broken || disabled ? -1 : undefined}
        onClick={onClick}
        aria-label={ariaLabel}
        className={`group inline-flex min-h-[64px] min-w-[64px] flex-col items-center justify-center rounded-2xl p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54] ${
          broken
            ? reducedMotion
              ? "pointer-events-none opacity-0"
              : "wax-seal-break pointer-events-none"
            : ""
        } ${className}`}
      >
        {body}
      </button>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center ${
        broken
          ? reducedMotion
            ? "opacity-0"
            : "wax-seal-break"
          : ""
      } ${className}`}
    >
      {body}
    </span>
  );
}
