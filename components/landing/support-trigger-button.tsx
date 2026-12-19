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
      className="el-focus-ring inline-flex min-h-[44px] items-center rounded-sm text-left text-sm text-[#57444a] transition-colors hover:text-[#2d1f24]"
    >
      {label}
    </button>
  );
}
