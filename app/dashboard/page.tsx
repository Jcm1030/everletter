import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { StationeryFonts } from "@/components/typography/stationery-fonts";
import type { PersonalTemplateRecord } from "@/lib/experiences/types";
import {
  sanitizeInteractiveElements,
  sanitizeMediaItems,
  sanitizePlainText,
  sanitizeThemeConfig,
} from "@/lib/experiences/validation";
import { mapLetterRowToSummary } from "@/lib/letters/drafts";
import type { LetterSummaryRecord } from "@/lib/letters/types";
import { parseMusicLink } from "@/lib/music/links";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { isEverletterDeveloper } from "@/lib/support/auth";

import { getServerLocale } from "@/lib/i18n-server";

export const metadata = {
  title: "My Memories",
  description: "Private EVERLETTER dashboard for saved letters and keepsakes.",
};

function mapPersonalTemplateRow(row: Record<string, unknown>): PersonalTemplateRecord {
  const content =
    row.letter_content && typeof row.letter_content === "object"
      ? (row.letter_content as Record<string, unknown>)
      : {};

  let musicProvider: PersonalTemplateRecord["musicProvider"] = null;
  let musicUrl: string | null = null;
  if (typeof row.music_url === "string" && row.music_url.trim()) {
    const parsed = parseMusicLink(row.music_url);
    if (parsed.valid) {
      musicProvider = parsed.link.provider;
      musicUrl = parsed.link.originalUrl;
    }
  }

  return {
    id: String(row.id),
    name: sanitizePlainText(row.name, 100, { fallback: "Saved Template" }),
    occasion: sanitizePlainText(row.occasion, 80, {
      fallback: "Romantic & Love",
    }),
    creationMode: row.creation_mode === "preset" ? "preset" : "custom",
    presetSlug: sanitizePlainText(row.preset_slug, 80) || null,
    theme: sanitizeThemeConfig(row.theme_config),
    recipient: sanitizePlainText(content.recipient, 120, {
      fallback: "Dearest,",
    }),
    body: sanitizePlainText(content.body, 20000, { allowNewlines: true }),
    closing: sanitizePlainText(content.closing, 120, { fallback: "Warmly," }),
    sender: sanitizePlainText(content.sender, 120, {
      fallback: "Someone who cares",
    }),
    interactiveElements: sanitizeInteractiveElements(row.interactive_elements),
    mediaItems: sanitizeMediaItems(row.media_items, { allowBlob: false }),
    musicProvider,
    musicUrl,
    trackInteractions: Boolean(row.track_interactions),
    updatedAt:
      typeof row.updated_at === "string"
        ? row.updated_at
        : new Date().toISOString(),
  };
}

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

  const [
    cookieLocale,
    { data: profile },
    isDeveloper,
    lettersResponse,
    templatesResponse,
  ] = await Promise.all([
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
        "id, client_draft_key, share_token, status, delivery_status, wizard_step, occasion_slug, occasion, recipient_name, recipient_email, recipient_salutation, sender_display_name, is_anonymous, password_hash, sender_timezone, scheduled_at, expires_at, sent_at, delivered_at, failed_at, cancelled_at, opened_at, last_delivery_error, updated_at"
      )
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(30),
    supabase
      .from("personal_templates")
      .select(
        "id, name, occasion, creation_mode, preset_slug, theme_config, letter_content, interactive_elements, media_items, music_provider, music_url, track_interactions, updated_at"
      )
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(30),
  ]);

  const letters: LetterSummaryRecord[] = (lettersResponse.data ?? []).map(
    (row) => mapLetterRowToSummary(row as Record<string, unknown>)
  );

  const initialTemplates: PersonalTemplateRecord[] = (
    templatesResponse.data ?? []
  ).map((row) => mapPersonalTemplateRow(row as Record<string, unknown>));

  const effectiveLocale =
    cookieLocale === "fil"
      ? "fil"
      : profile?.preferred_locale === "fil"
        ? "fil"
        : "en";

  return (
    <>
      <StationeryFonts />
      <DashboardShell
        userEmail={user.email ?? ""}
        displayName={profile?.display_name ?? null}
        preferredLocale={effectiveLocale}
        isDeveloper={isDeveloper}
        letters={letters}
        initialTemplates={initialTemplates}
      />
    </>
  );
}
