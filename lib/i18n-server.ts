import { cookies } from "next/headers";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  normalizeLocale,
  type Locale,
} from "@/lib/i18n";

/**
 * Resolves active locale on the server with English ("en") strictly as primary default.
 * Only switches to Filipino ("fil") when explicitly selected via parameter or saved cookie.
 */
export async function getServerLocale(explicitLang?: string | null): Promise<Locale> {
  if (explicitLang === "fil") {
    return "fil";
  }
  if (explicitLang === "en") {
    return "en";
  }

  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
    return normalizeLocale(raw);
  } catch {
    return DEFAULT_LOCALE;
  }
}
