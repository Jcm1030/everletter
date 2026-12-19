import { Heart, Lock, Sparkles } from "lucide-react";

interface AuthEditorialPanelProps {
  mode: "sign-in" | "sign-up" | "reset";
}

export function AuthEditorialPanel({ mode }: AuthEditorialPanelProps) {
  return (
    <aside
      aria-label="EVERLETTER privacy and keepsake highlights"
      className="surface-warm hidden flex-col justify-between rounded-[2rem] border border-[#c8a26b]/32 p-8 lg:flex letter-card-shadow"
    >
      <div>
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-full wax-seal-gradient text-[#fcf8f3]">
          <Heart className="h-5 w-5" fill="currentColor" aria-hidden="true" />
        </div>

        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
          {mode === "sign-up"
            ? "Private Keepsake Archive"
            : mode === "reset"
              ? "Account Security"
              : "Digital Correspondence"}
        </p>

        <h2 className="font-display mt-2 text-balance text-3xl font-semibold leading-[1.15] text-[#2d1f24]">
          Every letter stays private until you choose to share it.
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-[#57444a]">
          Your drafts, attachments, scheduled deliveries, and recipient replies rest quietly inside My Memories—away from feeds or algorithms.
        </p>
      </div>

      <ul className="mt-8 space-y-4 border-t border-[#c8a26b]/25 pt-6 text-sm text-[#57444a]">
        <li className="flex items-start gap-3">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#53674f]" aria-hidden="true" />
          <span>Unguessable share links with optional passcode locks</span>
        </li>
        <li className="flex items-start gap-3">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#9b3b54]" aria-hidden="true" />
          <span>Drafts, stationery themes, and media synced securely across devices</span>
        </li>
      </ul>
    </aside>
  );
}
