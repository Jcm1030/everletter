import { SiteHeader } from "@/components/navigation/site-header";
import { SiteFooter } from "@/components/landing/site-footer";
import { AuthForm } from "@/components/auth/auth-form";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Create account",
  description: "Create a free EVERLETTER account to save drafts and preserve keepsakes.",
};

export default function SignUpPage() {
  const config = getPublicSupabaseConfig();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="paper-grain flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <AuthForm
          mode="sign-up"
          isConfigured={config.configured}
          configMessage={config.configured ? undefined : config.message}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
