"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Lock, Sparkles } from "lucide-react";
import type { Locale } from "@/lib/i18n";

interface LetterPasscodeGateProps {
  shareToken: string;
  returnHref: string;
  locale: Locale;
}

export function LetterPasscodeGate({
  shareToken,
  returnHref,
  locale,
}: LetterPasscodeGateProps) {
  const router = useRouter();
  const isFil = locale === "fil";

  const [passcode, setPasscode] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleUnlock(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!passcode.trim()) {
      setError(
        isFil
          ? "Ilagay ang passcode mula sa nagpadala."
          : "Enter the passcode from your sender."
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/letters/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shareToken,
          passcode,
        }),
      });

      const data = (await response.json()) as {
        unlocked?: boolean;
        error?: string;
      };

      if (!response.ok || !data.unlocked) {
        setError(
          data.error ||
            (isFil
              ? "Maling passcode. Pakitingnan muli."
              : "Incorrect passcode. Please check with your sender.")
        );
        return;
      }

      router.refresh();
    } catch {
      setError(
        isFil
          ? "Hindi mabuksan ngayon. Pakisubukan muli."
          : "Unable to verify passcode right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="relative z-10 w-full max-w-md rounded-3xl border border-[#c8a26b]/40 bg-[#fcf8f3]/95 p-8 text-center shadow-xl backdrop-blur-sm">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f7dfe3] text-[#9b3b54]">
        <Lock className="h-5 w-5" aria-hidden="true" />
      </div>

      <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
        {isFil ? "Protektado ng Passcode" : "Passcode Protected"}
      </p>
      <h1 className="font-display mt-2 text-3xl font-semibold text-[#2d1f24]">
        {isFil ? "Naka-selyo ang liham na ito" : "This letter is sealed"}
      </h1>
      <p className="mt-2.5 text-sm leading-relaxed text-[#5e4b51]">
        {isFil
          ? "Ilagay ang pribadong passcode mula sa nagpadala upang mabuksan ang iyong liham."
          : "Enter the private passcode shared by your sender to break the seal."}
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-2xl border border-[#9b3b54]/30 bg-[#fdf3f4] p-3 text-left text-xs text-[#7c2b41]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleUnlock} className="mt-5 space-y-3 text-left">
        <div>
          <label
            htmlFor="recipient-letter-passcode"
            className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
          >
            {isFil ? "Passcode ng Liham" : "Letter Passcode"}
          </label>
          <div className="relative mt-1.5">
            <input
              id="recipient-letter-passcode"
              type={showPasscode ? "text" : "password"}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              autoComplete="off"
              placeholder={isFil ? "Ilagay ang passcode" : "Enter passcode"}
              className="min-h-[44px] w-full rounded-xl border border-[#c8a26b]/45 bg-white px-3.5 py-2.5 pr-12 text-base sm:text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none focus:ring-2 focus:ring-[#b8536b]/25"
            />
            <button
              type="button"
              onClick={() => setShowPasscode((prev) => !prev)}
              aria-label={
                showPasscode
                  ? isFil
                    ? "Itago ang passcode"
                    : "Hide passcode"
                  : isFil
                    ? "Ipakita ang passcode"
                    : "Show passcode"
              }
              className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-[#5e4b51] hover:bg-[#f6efe6]"
            >
              {showPasscode ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#9b3b54] px-6 py-2.5 text-sm font-semibold text-[#fcf8f3] transition-colors hover:bg-[#7c2b41] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>
            {submitting
              ? isFil
                ? "Sinusuri..."
                : "Unlocking..."
              : isFil
                ? "Buksan ang Liham"
                : "Unlock Letter"}
          </span>
        </button>
      </form>

      <div className="mt-5 flex justify-center">
        <Link
          href={returnHref}
          className="inline-flex min-h-[44px] items-center justify-center rounded-full px-4 text-xs font-semibold text-[#5e4b51] underline hover:text-[#2d1f24]"
        >
          {isFil ? "Bumalik" : "Return"}
        </Link>
      </div>
    </main>
  );
}
