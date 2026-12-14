import Link from "next/link";

export default function PrivacyPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
        Care &amp; Privacy
      </p>
      <h1 className="font-display mt-3 text-4xl font-semibold text-[#2d1f24] sm:text-5xl">
        Privacy by Design
      </h1>
      <p className="mt-4 text-base leading-relaxed text-[#5e4b51]">
        EVERLETTER letters are shared exclusively through private high-entropy
        links you choose to send. Recipients never need an account to open your
        letter, and private letters are never listed in any public directory.
      </p>

      <div className="mt-10 space-y-6 rounded-3xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-6 sm:p-8">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#2d1f24]">
            What stays private
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5e4b51]">
            Letter messages, attached photographs, voice notes, optional
            passcodes, and recipient interactive replies remain visible only to
            the sender and anyone holding the private letter link.
          </p>
        </div>

        <div>
          <h2 className="font-display text-2xl font-semibold text-[#2d1f24]">
            Music &amp; external links
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5e4b51]">
            When you attach a Spotify or YouTube link, playback uses official
            embedded players directly inside your letter without ever asking for
            streaming account passwords or private tokens.
          </p>
        </div>

        <div>
          <h2 className="font-display text-2xl font-semibold text-[#2d1f24]">
            Voluntary developer support
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#5e4b51]">
            Optional Maya reference notes submitted through the Help EVERLETTER
            Bloom card remain visible solely to the developer for manual
            verification and are never displayed publicly.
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
