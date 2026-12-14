"use client";

export function SupportTriggerButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("everletter:open-support"));
        }
      }}
      className="text-left text-sm text-[#5e4b51] transition-colors hover:text-[#2d1f24] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b] rounded-sm"
    >
      {label}
    </button>
  );
}
