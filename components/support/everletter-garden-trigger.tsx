"use client";

export function EverletterGardenTrigger({
  label = "♡ Support the Developer",
}: {
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("everletter:open-support-modal")
          );
        }
      }}
      className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#c8a26b]/55 bg-[#fcf8f3] px-6 py-2.5 text-sm font-semibold text-[#7c2b41] transition-colors hover:border-[#9b3b54]/55 hover:bg-[#fdf3f4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b]"
    >
      {label}
    </button>
  );
}
