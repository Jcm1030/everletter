import Link from "next/link";
import { Lock } from "lucide-react";
import { CinematicLetterExperience } from "@/components/letter/cinematic-letter-experience";
import { LetterPasscodeGate } from "@/components/letter/letter-passcode-gate";
import { WatercolorGarden } from "@/components/letter/watercolor-garden";
import { StationeryFonts } from "@/components/typography/stationery-fonts";
import { getRecipientCopy } from "@/lib/i18n-copy";
import { getServerLocale } from "@/lib/i18n-server";
import { resolveLetterByToken } from "@/lib/letters/access";
import { sanitizeLetterReturnPath } from "@/lib/letters/types";

export const dynamic = "force-dynamic";

interface LetterTokenPageProps {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ from?: string }>;
}

export const metadata = {
  title: "A Letter for You",
  description: "Open a personal digital letter sealed with warmth on EVERLETTER.",
};

export default async function LetterTokenPage({
  params,
  searchParams,
}: LetterTokenPageProps) {
  const { token } = await params;
  const query = await searchParams;
  const returnHref = sanitizeLetterReturnPath(query.from, "/templates");
  const [locale, access] = await Promise.all([
    getServerLocale(),
    resolveLetterByToken(token),
  ]);
  const copy = getRecipientCopy(locale);

  if (access.status !== "granted") {
    return (
      <div className="relative flex min-h-dvh w-screen items-center justify-center overflow-hidden px-4 py-12">
        <WatercolorGarden reducedMotion />
        {access.requiresPasscode ? (
          <LetterPasscodeGate
            shareToken={token}
            returnHref={returnHref}
            locale={locale}
          />
        ) : (
          <main className="relative z-10 w-full max-w-md rounded-3xl border border-[#c8a26b]/40 bg-[#fcf8f3]/95 p-8 text-center shadow-xl backdrop-blur-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f7dfe3] text-[#9b3b54]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="font-display mt-4 text-3xl font-semibold text-[#2d1f24]">
              {copy.unavailableTitle}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#5e4b51]">
              {access.message}
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <Link
                href={returnHref}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#9b3b54] px-6 py-2.5 text-sm font-semibold text-[#fcf8f3] transition-colors hover:bg-[#7c2b41]"
              >
                {copy.returnBtn}
              </Link>
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-6 py-2.5 text-sm font-semibold text-[#2d1f24] transition-colors hover:bg-[#f7dfe3]/40"
              >
                {copy.homeBtn}
              </Link>
            </div>
          </main>
        )}
      </div>
    );
  }

  return (
    <>
      <StationeryFonts />
      <CinematicLetterExperience
        letter={access.letter}
        returnHref={returnHref}
        persistOpeningState
      />
    </>
  );
}
