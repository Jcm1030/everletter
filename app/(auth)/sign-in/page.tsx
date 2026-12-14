import { SiteHeader } from "@/components/navigation/site-header";
import { SiteFooter } from "@/components/landing/site-footer";
import { AuthForm } from "@/components/auth/auth-form";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";

interface SignInPageProps {
  searchParams: Promise<{ error?: string }>;
}

export const metadata = {
  title: "Sign in",
  description: "Sign in to your private EVERLETTER account and My Memories.",
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const config = getPublicSupabaseConfig();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="paper-grain flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <AuthForm
          mode="sign-in"
          isConfigured={config.configured}
          configMessage={config.configured ? undefined : config.message}
          initialError={
            params.error === "auth_callback_failed"
              ? "We could not complete sign-in. Please try again."
              : undefined
          }
        />
      </main>
      <SiteFooter />
    </div>
  );
}
