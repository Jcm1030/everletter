import Link from "next/link";

export default function TermsPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
        Terms of Use
      </p>
      <h1 className="font-display mt-3 text-4xl font-semibold text-[#2d1f24] sm:text-5xl">
        Thoughtful Use of EVERLETTER
      </h1>
      <p className="mt-4 text-base leading-relaxed text-[#5e4b51]">
        EVERLETTER exists for heartfelt, respectful personal notes and keepsakes.
        By creating or sharing letters on EVERLETTER, you agree to honor the
        privacy and dignity of the people you write to.
      </p>

      <div className="mt-10 space-y-6 rounded-3xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-6 sm:p-8">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#2d1f24]">
            Your words belong to you
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5e4b51]">
            You retain full ownership of every letter, voice recording, and
            photograph you compose or upload to your personal studio.
          </p>
        </div>

        <div>
          <h2 className="font-display text-2xl font-semibold text-[#2d1f24]">
            Respectful letters
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5e4b51]">
            Please do not use EVERLETTER to send harassment, impersonate
            another person, or share content you do not have permission to
            distribute.
          </p>
        </div>

        <div>
          <h2 className="font-display text-2xl font-semibold text-[#2d1f24]">
            Free core experience
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5e4b51]">
            Creating, personalizing, and opening EVERLETTER letters is free. Voluntary contributions via personal Maya QR help sustain new
            botanical themes and hosting.
          </p>
        </div>
      </div>

      <div className="mt-8">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center rounded-full border border-[#c8a26b]/50 px-6 py-2.5 text-sm font-semibold text-[#2d1f24] hover:border-[#9b3b54]"
        >
          Return home
        </Link>
      </div>
    </section>
  );
}
