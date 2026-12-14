export function BotanicalCornerSpray({
  className = "",
  flip = false,
}: {
  className?: string;
  flip?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 220 220"
      className={`pointer-events-none select-none ${
        flip ? "-scale-x-100" : ""
      } ${className}`}
      fill="none"
    >
      {/* Sage botanical stem and leaves */}
      <path
        d="M28 196 C54 148, 92 108, 152 64"
        stroke="#8fa189"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.65"
      />
      <path
        d="M62 146 C42 134, 34 114, 48 98 C64 106, 70 128, 62 146 Z"
        fill="#8fa189"
        fillOpacity="0.28"
        stroke="#6f836a"
        strokeWidth="1"
        strokeOpacity="0.4"
      />
      <path
        d="M98 112 C118 116, 134 102, 134 86 C116 86, 102 96, 98 112 Z"
        fill="#8fa189"
        fillOpacity="0.24"
        stroke="#6f836a"
        strokeWidth="1"
        strokeOpacity="0.38"
      />
      <path
        d="M116 94 C104 72, 110 52, 126 44 C134 62, 130 82, 116 94 Z"
        fill="#8fa189"
        fillOpacity="0.22"
        stroke="#6f836a"
        strokeWidth="1"
        strokeOpacity="0.35"
      />

      {/* Watercolor blush rose bloom */}
      <g transform="translate(154 62)">
        <circle cx="0" cy="0" r="28" fill="#f7dfe3" fillOpacity="0.55" />
        <ellipse
          cx="-10"
          cy="-4"
          rx="15"
          ry="11"
          transform="rotate(-24 -10 -4)"
          fill="#efc8cf"
          fillOpacity="0.68"
        />
        <ellipse
          cx="10"
          cy="-2"
          rx="15"
          ry="11"
          transform="rotate(24 10 -2)"
          fill="#f7dfe3"
          fillOpacity="0.85"
        />
        <ellipse
          cx="0"
          cy="10"
          rx="14"
          ry="10"
          fill="#cf7286"
          fillOpacity="0.38"
        />
        <circle cx="0" cy="0" r="8" fill="#b8536b" fillOpacity="0.45" />
        <circle cx="0" cy="0" r="3.5" fill="#c8a26b" fillOpacity="0.7" />
      </g>

      {/* Smaller rosebud */}
      <g transform="translate(80 128)">
        <circle cx="0" cy="0" r="14" fill="#f7dfe3" fillOpacity="0.55" />
        <ellipse
          cx="-3"
          cy="-2"
          rx="8"
          ry="6"
          fill="#efc8cf"
          fillOpacity="0.72"
        />
        <circle cx="2" cy="1" r="4.5" fill="#b8536b" fillOpacity="0.42" />
      </g>
    </svg>
  );
}

const PETAL_POSITIONS = [
  { left: "8%", delay: "0s", duration: "13s", size: 13 },
  { left: "26%", delay: "3.2s", duration: "16s", size: 10 },
  { left: "58%", delay: "1.6s", duration: "14s", size: 12 },
  { left: "78%", delay: "5.1s", duration: "17s", size: 11 },
  { left: "91%", delay: "2.4s", duration: "15s", size: 14 },
];

export function FloatingPetalsOverlay() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {PETAL_POSITIONS.map((petal, index) => (
        <span
          key={index}
          className="hero-petal absolute -top-6 block rounded-[70%_30%_65%_35%/60%_40%_60%_40%] bg-gradient-to-br from-[#f7dfe3] to-[#cf7286]/55"
          style={
            {
              left: petal.left,
              width: `${petal.size}px`,
              height: `${Math.round(petal.size * 1.35)}px`,
              opacity: 0,
              "--petal-delay": petal.delay,
              "--petal-duration": petal.duration,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
