import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { mapLetterRowToSummary } from "@/lib/letters/drafts";
import type { LetterSummaryRecord } from "@/lib/letters/types";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { isEverletterDeveloper } from "@/lib/support/auth";

import { getServerLocale } from "@/lib/i18n-server";

export const metadata = {
  title: "My Memories",
  description: "Private EVERLETTER dashboard for saved letters and keepsakes.",
};

export default async function DashboardPage() {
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

  const [cookieLocale, { data: profile }, isDeveloper, lettersResponse] =
    await Promise.all([
      getServerLocale(),
      supabase
        .from("profiles")
        .select("display_name, preferred_locale")
        .eq("id", user.id)
        .maybeSingle(),
      isEverletterDeveloper(user, supabase),
      supabase
        .from("letters")
        .select(
          "id, client_draft_key, share_token, status, wizard_step, occasion_slug, occasion, recipient_name, recipient_salutation, sender_display_name, is_anonymous, password_hash, scheduled_at, expires_at, sent_at, updated_at"
        )
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(30),
    ]);

  const letters: LetterSummaryRecord[] = (lettersResponse.data ?? []).map(
    (row) => mapLetterRowToSummary(row as Record<string, unknown>)
  );

  const effectiveLocale =
    cookieLocale === "fil"
      ? "fil"
      : profile?.preferred_locale === "fil"
        ? "fil"
        : "en";

  return (
    <DashboardShell
      userEmail={user.email ?? ""}
      displayName={profile?.display_name ?? null}
      preferredLocale={effectiveLocale}
      isDeveloper={isDeveloper}
      letters={letters}
    />
  );
}
