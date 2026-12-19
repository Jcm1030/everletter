import { AuthEditorialPanel } from "@/components/auth/auth-editorial-panel";
import { AuthForm } from "@/components/auth/auth-form";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/navigation/site-header";
import { resolveSafeAuthRedirectTarget } from "@/lib/auth/redirects";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";

interface SignInPageProps {
  searchParams: Promise<{ error?: string; next?: string; redirect?: string }>;
}

export const metadata = {
  title: "Sign in",
  description: "Sign in to your private EVERLETTER account and My Memories.",
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const config = getPublicSupabaseConfig();
  const safeRedirect = resolveSafeAuthRedirectTarget(
    params.next,
    params.redirect
  );

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="paper-grain flex flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:py-16">
        <div className="mx-auto grid w-full max-w-5xl items-stretch gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 lg:flex">
            <AuthEditorialPanel mode="sign-in" />
          </div>
          <div className="flex items-center lg:col-span-7">
            <AuthForm
              mode="sign-in"
              isConfigured={config.configured}
              configMessage={config.configured ? undefined : config.message}
              redirectTo={safeRedirect}
              initialError={
                params.error === "auth_cancelled"
                  ? "Sign-in was cancelled. You can try again whenever you're ready."
                  : params.error === "auth_callback_failed"
                    ? "We could not complete sign-in. Please try again."
                    : undefined
              }
            />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
