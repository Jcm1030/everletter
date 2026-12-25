import { cookies } from "next/headers";
import { AppreciationExperience } from "@/components/appreciation/appreciation-experience";
import { DeveloperSupportWidget } from "@/components/support/developer-support-widget";
import {
  getPublicAppreciationPortraits,
  isValidTokenFormat,
  resolveSupporterProfileAccess,
  SUPPORTER_MANAGE_COOKIE,
} from "@/lib/support/appreciation-server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Garden of Appreciation",
  description:
    "Explore EVERLETTER's tranquil 3D botanical Garden of Appreciation honoring verified community supporters.",
};

interface AppreciationPageProps {
  searchParams: Promise<{
    invite?: string;
    token?: string;
    studio?: string;
  }>;
}

export default async function AppreciationPage({
  searchParams,
}: AppreciationPageProps) {
  const params = await searchParams;
  const rawInvite = params.invite ?? params.token ?? null;
  let initialManageToken: string | null = isValidTokenFormat(rawInvite)
    ? rawInvite.trim()
    : null;

  if (!initialManageToken) {
    const cookieStore = await cookies();
    const cookieVal = cookieStore.get(SUPPORTER_MANAGE_COOKIE)?.value ?? null;
    if (isValidTokenFormat(cookieVal)) {
      initialManageToken = cookieVal.trim();
    }
  }

  const syntheticRequest = new Request("http://localhost/appreciation", {
    headers: initialManageToken
      ? { "x-supporter-token": initialManageToken }
      : undefined,
  });

  const [portraits, supporterAccess] = await Promise.all([
    getPublicAppreciationPortraits(),
    resolveSupporterProfileAccess({
      request: syntheticRequest,
      explicitToken: initialManageToken,
    }),
  ]);

  return (
    <>
      <AppreciationExperience
        initialPortraits={portraits}
        // Let the client exchange invite credentials for an HttpOnly cookie
        // before rendering any private avatar URL.
        initialOwnProfile={rawInvite ? null : supporterAccess?.profile ?? null}
        initialManageToken={initialManageToken}
        openEditorInitially={params.studio === "1" || Boolean(rawInvite)}
      />
      <DeveloperSupportWidget />
    </>
  );
}
