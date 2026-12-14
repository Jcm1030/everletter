"use client";

import { Flower2, Heart, Sparkles, Star } from "lucide-react";
import {
  getFrameStyleMeta,
  getIllustratedPresetMeta,
  type AppreciationAvatarType,
  type IllustratedAvatarPresetId,
  type PortraitFrameStyleId,
  type SymbolicAvatarId,
} from "@/lib/support/appreciation-types";

export interface PortraitMedallionProps {
  displayName: string;
  isAnonymous: boolean;
  avatarType: AppreciationAvatarType;
  avatarPreset: IllustratedAvatarPresetId | null;
  avatarSymbol: SymbolicAvatarId;
  monogramText: string | null;
  avatarImageUrl: string | null;
  frameStyle: PortraitFrameStyleId;
  size?: "sm" | "md" | "lg";
  subtitle?: string;
}

function IllustratedSvgAvatar({ presetId }: { presetId: IllustratedAvatarPresetId | null }) {
  const preset = getIllustratedPresetMeta(presetId);

  return (
    <svg
      viewBox="0 0 120 120"
      className="h-full w-full"
      aria-hidden="true"
    >
      <circle cx="60" cy="60" r="60" fill={preset.bgHex} />
      <circle cx="60" cy="54" r="40" fill={preset.petalHex} opacity="0.55" />
      <ellipse cx="60" cy="103" rx="34" ry="26" fill={preset.accentHex} />
      <circle cx="60" cy="49" r="19" fill="#fcf8f3" />
      <circle cx="80" cy="31" r="8" fill={preset.accentHex} opacity="0.88" />
      <circle cx="88" cy="36" r="5" fill={preset.petalHex} />
      <circle cx="82" cy="33" r="3" fill="#dec49a" />
      <path
        d="M32 94 C42 78, 78 78, 88 94"
        fill="none"
        stroke="#fcf8f3"
        strokeWidth="2.5"
        opacity="0.65"
      />
    </svg>
  );
}

export function PortraitMedallion({
  displayName,
  isAnonymous,
  avatarType,
  avatarPreset,
  avatarSymbol,
  monogramText,
  avatarImageUrl,
  frameStyle,
  size = "md",
  subtitle,
}: PortraitMedallionProps) {
  const frame = getFrameStyleMeta(frameStyle);
  const effectiveName = isAnonymous ? "Anonymous Bloom" : displayName.trim() || "Kind Supporter";

  const dims =
    size === "sm"
      ? { card: "w-36 p-3", avatar: "h-16 w-16", name: "text-base" }
      : size === "lg"
      ? { card: "w-56 p-5", avatar: "h-28 w-28", name: "text-2xl" }
      : { card: "w-44 p-4", avatar: "h-20 w-20", name: "text-lg" };

  const shapeRadius =
    frame.shape === "arch"
      ? "rounded-t-[5rem] rounded-b-2xl"
      : frame.shape === "oval"
      ? "rounded-[4.5rem]"
      : "rounded-2xl";

  return (
    <div
      className={`relative flex flex-col items-center text-center shadow-md ${dims.card} ${shapeRadius}`}
      style={{
        backgroundColor: frame.backdropHex,
        border: `2.5px solid ${frame.frameHex}`,
        boxShadow:
          "0 14px 32px -12px rgba(45, 31, 36, 0.22), inset 0 0 0 3px " +
          frame.innerTrimHex,
      }}
    >
      {/* Wax crest pin */}
      <span
        aria-hidden="true"
        className="mb-2 inline-flex h-4 w-4 items-center justify-center rounded-full shadow-xs"
        style={{ backgroundColor: isAnonymous ? "#c8a26b" : "#9b3b54" }}
      >
        <Sparkles className="h-2.5 w-2.5 text-[#fcf8f3]" />
      </span>

      {/* Medallion Center */}
      <div
        className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-white shadow-inner ${dims.avatar}`}
        style={{ borderColor: frame.frameHex }}
      >
        {!isAnonymous && avatarType === "uploaded" && avatarImageUrl ? (
          <img
            src={avatarImageUrl}
            alt={`${effectiveName} supporter portrait`}
            className="h-full w-full object-cover"
          />
        ) : isAnonymous || avatarType === "anonymous" ? (
          <div className="flex h-full w-full items-center justify-center bg-[#f6efe6] text-[#9b3b54]">
            <Flower2 className="h-8 w-8 text-[#c8a26b]" aria-hidden="true" />
          </div>
        ) : avatarType === "illustrated" ? (
          <IllustratedSvgAvatar presetId={avatarPreset} />
        ) : avatarSymbol === "heart" ? (
          <div className="flex h-full w-full items-center justify-center bg-[#fdf3f4] text-[#9b3b54]">
            <Heart className="h-8 w-8" fill="currentColor" aria-hidden="true" />
          </div>
        ) : avatarSymbol === "star" ? (
          <div className="flex h-full w-full items-center justify-center bg-[#faf4ea] text-[#c8a26b]">
            <Star className="h-8 w-8" fill="currentColor" aria-hidden="true" />
          </div>
        ) : avatarSymbol === "monogram" ? (
          <div className="flex h-full w-full items-center justify-center bg-[#fcf8f3] font-display text-2xl font-semibold text-[#9b3b54]">
            {(monogramText || effectiveName.slice(0, 2)).toUpperCase()}
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#eef3ec] text-[#6f836a]">
            <Flower2 className="h-8 w-8" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Name & Sub-label */}
      <p
        className={`font-display mt-3 line-clamp-1 font-semibold text-[#2d1f24] ${dims.name}`}
      >
        {effectiveName}
      </p>
      <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#856f76]">
        {subtitle ?? (isAnonymous ? "Anonymous Supporter" : "Verified Bloom")}
      </p>
    </div>
  );
}
