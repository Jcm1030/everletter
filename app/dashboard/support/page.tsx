import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { DeveloperSupportConsole } from "@/components/dashboard/developer-support-console";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { isEverletterDeveloper } from "@/lib/support/auth";
import {
  mapSupportSubmissionRow,
  type SupportSubmissionRecord,
} from "@/lib/support/validation";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Support Verification",
  description: "Private developer verification console for EVERLETTER support submissions.",
};

export default async function DashboardSupportPage() {
  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    redirect("/sign-in");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  const isDeveloper = await isEverletterDeveloper(user, supabase);
  if (!isDeveloper) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fcf8f3] px-4 py-12">
        <main className="w-full max-w-md rounded-3xl border border-[#c8a26b]/35 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fdf3f4] text-[#9b3b54]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-display mt-4 text-3xl font-semibold text-[#2d1f24]">
            Developer Access Required
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#5e4b51]">
            Support verification records are restricted strictly to the verified EVERLETTER developer account.
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#9b3b54] px-6 py-2.5 text-sm font-semibold text-[#fcf8f3] hover:bg-[#7c2b41]"
          >
            Return to My Memories
          </Link>
        </main>
      </div>
    );
  }

  const { data } = await supabase
    .from("support_submissions")
    .select(
      "id, payment_channel, transaction_reference, amount_php, supporter_note, show_in_garden, garden_display_name, status, verification_note, verified_at, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(100);

  const initialSubmissions: SupportSubmissionRecord[] = (data ?? []).map((row) =>
    mapSupportSubmissionRow(row as Record<string, unknown>)
  );

  return <DeveloperSupportConsole initialSubmissions={initialSubmissions} />;
}
