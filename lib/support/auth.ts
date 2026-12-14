import type { SupabaseClient, User } from "@supabase/supabase-js";

export async function isEverletterDeveloper(
  user: User | null | undefined,
  supabase: SupabaseClient
): Promise<boolean> {
  if (!user) {
    return false;
  }

  const configuredEmail = process.env.EVERLETTER_DEVELOPER_EMAIL?.trim().toLowerCase();
  if (configuredEmail && user.email) {
    const normalizedUserEmail = user.email.trim().toLowerCase();
    const isVerifiedEmail = Boolean(user.email_confirmed_at);
    if (isVerifiedEmail && normalizedUserEmail === configuredEmail) {
      return true;
    }
  }

  try {
    const { data, error } = await supabase
      .from("developer_accounts")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!error && data && data.user_id === user.id) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}
