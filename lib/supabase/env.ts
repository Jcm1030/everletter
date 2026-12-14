export type PublicSupabaseConfigResult =
  | {
      configured: true;
      url: string;
      anonKey: string;
    }
  | {
      configured: false;
      reason: "missing" | "malformed";
      message: string;
    };

function isLocalhostHostname(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1";
}

export function getPublicSupabaseConfig(): PublicSupabaseConfigResult {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const rawAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

  if (!rawUrl || !rawAnonKey) {
    return {
      configured: false,
      reason: "missing",
      message:
        "Supabase public environment variables are not configured yet. Public landing pages and previews remain available while account sign-in awaits setup.",
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return {
      configured: false,
      reason: "malformed",
      message:
        "NEXT_PUBLIC_SUPABASE_URL is not a valid URL. Check your environment configuration.",
    };
  }

  const isProduction = process.env.NODE_ENV === "production";

  if (parsed.protocol === "https:") {
    return {
      configured: true,
      url: rawUrl,
      anonKey: rawAnonKey,
    };
  }

  if (
    parsed.protocol === "http:" &&
    !isProduction &&
    isLocalhostHostname(parsed.hostname)
  ) {
    return {
      configured: true,
      url: rawUrl,
      anonKey: rawAnonKey,
    };
  }

  return {
    configured: false,
    reason: "malformed",
    message: isProduction
      ? "NEXT_PUBLIC_SUPABASE_URL must use HTTPS in production."
      : "NEXT_PUBLIC_SUPABASE_URL must use HTTPS (or HTTP only for localhost during development).",
  };
}
