"use client";

import type {
  ExperienceAnimationStyle,
  ExperienceBackgroundStyle,
  ExperienceIllustration,
} from "@/lib/experiences/types";

interface WatercolorGardenProps {
  bloomExtra?: boolean;
  reducedMotion?: boolean;
  backgroundStyle?: ExperienceBackgroundStyle;
  illustration?: ExperienceIllustration;
  animationStyle?: ExperienceAnimationStyle;
}

const PETALS = [
  { left: "8%", duration: "11s", delay: "0s", size: 16, tint: "#f1cdd4" },
  { left: "21%", duration: "13s", delay: "1.4s", size: 13, tint: "#e8b4be" },
  { left: "34%", duration: "10s", delay: "0.6s", size: 15, tint: "#f7dfe3" },
  { left: "49%", duration: "12s", delay: "2.1s", size: 14, tint: "#dec49a" },
  { left: "64%", duration: "11.5s", delay: "0.9s", size: 16, tint: "#f1cdd4" },
  { left: "78%", duration: "12.5s", delay: "1.8s", size: 12, tint: "#e8b4be" },
  { left: "90%", duration: "10.5s", delay: "0.3s", size: 15, tint: "#f7dfe3" },
];

const STARS = [
  { left: "12%", top: "18%", size: 4 },
  { left: "27%", top: "10%", size: 3 },
  { left: "44%", top: "24%", size: 5 },
  { left: "68%", top: "14%", size: 4 },
  { left: "84%", top: "22%", size: 3 },
  { left: "16%", top: "76%", size: 4 },
  { left: "78%", top: "80%", size: 5 },
];

const BACKGROUND_GRADIENTS: Record<ExperienceBackgroundStyle, string> = {
  "watercolor-garden":
    "radial-gradient(circle at 18% 16%, rgba(247, 223, 227, 0.72) 0%, transparent 48%), radial-gradient(circle at 85% 18%, rgba(188, 200, 181, 0.34) 0%, transparent 45%), radial-gradient(circle at 82% 84%, rgba(241, 205, 212, 0.65) 0%, transparent 50%), radial-gradient(circle at 16% 85%, rgba(222, 196, 154, 0.34) 0%, transparent 48%), #fcf8f3",
  "starry-dusk":
    "radial-gradient(circle at 22% 18%, rgba(200, 162, 107, 0.24) 0%, transparent 44%), radial-gradient(circle at 80% 24%, rgba(155, 59, 84, 0.22) 0%, transparent 48%), radial-gradient(circle at 50% 80%, rgba(107, 62, 91, 0.28) 0%, transparent 55%), #141726",
  "warm-parchment":
    "radial-gradient(circle at 20% 20%, rgba(222, 196, 154, 0.55) 0%, transparent 50%), radial-gradient(circle at 80% 78%, rgba(200, 162, 107, 0.34) 0%, transparent 52%), #f5ebd9",
  "botanical-mist":
    "radial-gradient(circle at 18% 18%, rgba(188, 200, 181, 0.58) 0%, transparent 50%), radial-gradient(circle at 84% 82%, rgba(222, 196, 154, 0.28) 0%, transparent 48%), #f2f5ef",
};

function FloralCornerCluster({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 320"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id="rose-wash-1" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e8b4be" stopOpacity="0.88" />
          <stop offset="65%" stopColor="#f7dfe3" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#fcf8f3" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="rose-core-1" cx="45%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#b8536b" stopOpacity="0.72" />
          <stop offset="65%" stopColor="#cf7286" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#f1cdd4" stopOpacity="0.1" />
        </radialGradient>
        <linearGradient id="sage-leaf" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8fa189" stopOpacity="0.68" />
          <stop offset="100%" stopColor="#bcc8b5" stopOpacity="0.32" />
        </linearGradient>
      </defs>

      <circle cx="96" cy="96" r="94" fill="url(#rose-wash-1)" />
      <path
        d="M68 130 C40 165, 34 212, 54 248 C74 214, 82 168, 68 130 Z"
        fill="url(#sage-leaf)"
      />
      <path
        d="M126 70 C168 42, 218 38, 256 58 C218 78, 170 86, 126 70 Z"
        fill="url(#sage-leaf)"
      />
      <path
        d="M110 112 C142 130, 174 162, 186 202 C148 188, 118 154, 110 112 Z"
        fill="#8fa189"
        fillOpacity="0.38"
      />
      <path
        d="M42 78 C20 52, 18 24, 34 6 C54 24, 58 54, 42 78 Z"
        fill="#6f836a"
        fillOpacity="0.35"
      />
      <path
        d="M28 24 Q92 84, 178 138"
        stroke="#c8a26b"
        strokeOpacity="0.52"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M84 42 Q122 106, 112 204"
        stroke="#c8a26b"
        strokeOpacity="0.42"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <g transform="translate(88 86)">
        <ellipse
          cx="-24"
          cy="-12"
          rx="34"
          ry="24"
          transform="rotate(-24)"
          fill="#f1cdd4"
          fillOpacity="0.72"
        />
        <ellipse
          cx="22"
          cy="-16"
          rx="32"
          ry="22"
          transform="rotate(28)"
          fill="#f7dfe3"
          fillOpacity="0.8"
        />
        <ellipse
          cx="18"
          cy="22"
          rx="30"
          ry="22"
          transform="rotate(-18)"
          fill="#e8b4be"
          fillOpacity="0.72"
        />
        <ellipse
          cx="-18"
          cy="20"
          rx="28"
          ry="22"
          transform="rotate(22)"
          fill="#f1cdd4"
          fillOpacity="0.75"
        />
        <circle cx="0" cy="0" r="24" fill="url(#rose-core-1)" />
        <path
          d="M-10 -4 C-6 -14, 10 -14, 12 -2 C14 10, -4 14, -10 6"
          stroke="#9b3b54"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </g>
      <g transform="translate(174 56)">
        <ellipse cx="0" cy="0" rx="22" ry="16" fill="#f1cdd4" fillOpacity="0.72" />
        <ellipse cx="4" cy="-3" rx="13" ry="10" fill="#cf7286" fillOpacity="0.46" />
        <circle cx="2" cy="-2" r="5" fill="#9b3b54" fillOpacity="0.45" />
      </g>
      <circle cx="136" cy="128" r="2.2" fill="#c8a26b" fillOpacity="0.7" />
      <circle cx="146" cy="122" r="1.6" fill="#c8a26b" fillOpacity="0.55" />
      <circle cx="64" cy="158" r="2" fill="#c8a26b" fillOpacity="0.6" />
    </svg>
  );
}

function ConstellationCornerCluster({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 280 280"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M42 52 L110 86 L168 58 L224 128 M110 86 L86 168 L156 196"
        stroke="#dec49a"
        strokeOpacity="0.45"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      {[
        [42, 52, 4.5],
        [110, 86, 5.5],
        [168, 58, 3.5],
        [224, 128, 4],
        [86, 168, 4],
        [156, 196, 5],
      ].map(([cx, cy, r], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy} r={r * 2.4} fill="#dec49a" fillOpacity="0.16" />
          <circle cx={cx} cy={cy} r={r} fill="#fcf8f3" fillOpacity="0.88" />
        </g>
      ))}
    </svg>
  );
}

function PressedBotanicalCornerCluster({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 280 280"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M28 220 Q92 140 198 54"
        stroke="#6f836a"
        strokeOpacity="0.6"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <ellipse
        cx="78"
        cy="160"
        rx="28"
        ry="12"
        transform="rotate(-48 78 160)"
        fill="#8fa189"
        fillOpacity="0.52"
      />
      <ellipse
        cx="116"
        cy="132"
        rx="30"
        ry="13"
        transform="rotate(-18 116 132)"
        fill="#bcc8b5"
        fillOpacity="0.65"
      />
      <ellipse
        cx="148"
        cy="94"
        rx="26"
        ry="11"
        transform="rotate(-58 148 94)"
        fill="#8fa189"
        fillOpacity="0.48"
      />
      <ellipse
        cx="182"
        cy="70"
        rx="22"
        ry="10"
        transform="rotate(-24 182 70)"
        fill="#c8a26b"
        fillOpacity="0.45"
      />
    </svg>
  );
}

function MinimalSealCornerCluster({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M20 140 L20 20 L140 20"
        stroke="#c8a26b"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <circle
        cx="46"
        cy="46"
        r="18"
        stroke="#c8a26b"
        strokeOpacity="0.35"
        strokeWidth="1.2"
      />
      <circle cx="46" cy="46" r="5" fill="#c8a26b" fillOpacity="0.45" />
    </svg>
  );
}

function renderCornerIllustration(
  illustration: ExperienceIllustration,
  className: string
) {
  switch (illustration) {
    case "constellations":
      return <ConstellationCornerCluster className={className} />;
    case "pressed-botanicals":
      return <PressedBotanicalCornerCluster className={className} />;
    case "wax-seal-minimal":
      return <MinimalSealCornerCluster className={className} />;
    case "roses":
    default:
      return <FloralCornerCluster className={className} />;
  }
}

export function WatercolorGarden({
  bloomExtra = false,
  reducedMotion = false,
  backgroundStyle = "watercolor-garden",
  illustration = "roses",
  animationStyle = "cinematic-bloom",
}: WatercolorGardenProps) {
  const disableMotion = reducedMotion || animationStyle === "none";
  const showPetals = !disableMotion && animationStyle === "cinematic-bloom";
  const showStars =
    !disableMotion &&
    (animationStyle === "starlight-drift" || backgroundStyle === "starry-dusk");
  const animateCorners = !disableMotion ? "bloom-corner" : "";

  return (
    <div
      aria-hidden="true"
      data-background={backgroundStyle}
      data-illustration={illustration}
      className="pointer-events-none fixed inset-0 overflow-hidden"
    >
      {/* Base ambient wash */}
      <div
        className="absolute inset-0"
        style={{ background: BACKGROUND_GRADIENTS[backgroundStyle] }}
      />

      {/* Gentle center light aura */}
      <div
        className={`absolute left-1/2 top-1/2 h-[34rem] w-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full transition-opacity duration-1000 ${
          bloomExtra ? "opacity-95" : "opacity-65"
        }`}
        style={{
          background:
            backgroundStyle === "starry-dusk"
              ? "radial-gradient(circle, rgba(222, 196, 154, 0.22) 0%, rgba(155, 59, 84, 0.14) 45%, transparent 72%)"
              : "radial-gradient(circle, rgba(255, 250, 244, 0.92) 0%, rgba(222, 196, 154, 0.2) 45%, transparent 72%)",
        }}
      />

      {/* Corner illustrations */}
      {renderCornerIllustration(
        illustration,
        `${animateCorners} absolute -left-8 -top-8 h-52 w-52 sm:-left-6 sm:-top-6 sm:h-72 sm:w-72 lg:h-88 lg:w-88`
      )}
      {renderCornerIllustration(
        illustration,
        `${animateCorners} absolute -right-8 -top-8 h-48 w-48 rotate-90 sm:-right-6 sm:-top-6 sm:h-68 sm:w-68 lg:h-80 lg:w-80`
      )}
      {renderCornerIllustration(
        illustration,
        `${animateCorners} absolute -bottom-10 -right-8 h-56 w-56 rotate-180 sm:-bottom-8 sm:-right-6 sm:h-76 sm:w-76 lg:h-96 lg:w-96`
      )}
      {renderCornerIllustration(
        illustration,
        `${animateCorners} absolute -bottom-10 -left-8 h-48 w-48 -rotate-90 sm:-bottom-8 sm:-left-6 sm:h-64 sm:w-64 lg:h-80 lg:w-80`
      )}

      {/* Extra burst halo around envelope when opening */}
      {bloomExtra && illustration === "roses" && (
        <div className="bloom-burst absolute inset-0 flex items-center justify-center">
          <div className="relative h-80 w-80 sm:h-[28rem] sm:w-[28rem]">
            <FloralCornerCluster className="absolute -left-16 top-6 h-40 w-40 opacity-80" />
            <FloralCornerCluster className="absolute -right-16 bottom-6 h-40 w-40 rotate-180 opacity-80" />
          </div>
        </div>
      )}

      {/* Drifting watercolor petals */}
      {showPetals &&
        PETALS.map((petal, idx) => (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            className="petal-drift absolute -top-8"
            style={
              {
                left: petal.left,
                width: `${petal.size}px`,
                height: `${petal.size}px`,
                "--petal-duration": petal.duration,
                "--petal-delay": petal.delay,
              } as React.CSSProperties
            }
          >
            <path
              d="M12 2 C17 6, 20 13, 12 22 C4 13, 7 6, 12 2 Z"
              fill={petal.tint}
              fillOpacity="0.72"
            />
          </svg>
        ))}

      {/* Subtle ambient stars for starry dusk / starlight drift */}
      {showStars &&
        STARS.map((star, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-[#fcf8f3]/80"
            style={{
              left: star.left,
              top: star.top,
              width: `${star.size}px`,
              height: `${star.size}px`,
              boxShadow: "0 0 10px 2px rgba(222, 196, 154, 0.55)",
            }}
          />
        ))}
    </div>
  );
}
