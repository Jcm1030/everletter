"use client";

import { useState } from "react";
import { Flower2 } from "lucide-react";

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function EditorialImage({
  src,
  alt,
  className = "",
  fallbackLabel = "EVERLETTER Stationery",
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        aria-label={alt}
        className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#f7dfe3]/55 via-[#fcf8f3] to-[#ead7c3]/50 p-6 text-center ${className}`}
      >
        <Flower2 className="h-8 w-8 text-[#9b3b54]/65" aria-hidden="true" />
        <p className="font-display mt-3 text-lg italic text-[#5e4b51]">
          {fallbackLabel}
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
