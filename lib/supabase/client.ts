import { createBrowserClient } from "@supabase/ssr";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";

export function createSupabaseBrowserClient() {
  const config = getPublicSupabaseConfig();
  if (!config.configured) {
    return null;
  }

  return createBrowserClient(config.url, config.anonKey);
}
