import { AuthEditorialPanel } from "@/components/auth/auth-editorial-panel";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/navigation/site-header";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Reset password",
  description: "Choose a new password for your EVERLETTER account.",
};

export default function ResetPasswordPage() {
  const config = getPublicSupabaseConfig();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="paper-grain flex flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:py-16">
        <div className="mx-auto grid w-full max-w-5xl items-stretch gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 lg:flex">
            <AuthEditorialPanel mode="reset" />
          </div>
          <div className="flex items-center lg:col-span-7">
            <ResetPasswordForm
              isConfigured={config.configured}
              configMessage={config.configured ? undefined : config.message}
            />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
