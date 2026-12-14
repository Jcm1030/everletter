const ALLOWED_REDIRECT_PATHS = new Set<string>([
  "/dashboard",
  "/create",
  "/templates",
]);

const DEFAULT_REDIRECT_PATH = "/dashboard";

// eslint-disable-next-line no-control-regex
const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;

export function sanitizeAuthRedirectPath(
  rawNext: string | null | undefined
): string {
  if (!rawNext || typeof rawNext !== "string") {
    return DEFAULT_REDIRECT_PATH;
  }

  const candidate = rawNext.trim();
  if (!candidate) {
    return DEFAULT_REDIRECT_PATH;
  }

  if (
    CONTROL_CHAR_REGEX.test(candidate) ||
    candidate.includes("\\") ||
    !candidate.startsWith("/") ||
    candidate.startsWith("//")
  ) {
    return DEFAULT_REDIRECT_PATH;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate, "https://everletter.invalid");
  } catch {
    return DEFAULT_REDIRECT_PATH;
  }

  if (parsed.origin !== "https://everletter.invalid") {
    return DEFAULT_REDIRECT_PATH;
  }

  if (
    parsed.username ||
    parsed.password ||
    parsed.pathname.startsWith("//") ||
    !ALLOWED_REDIRECT_PATHS.has(parsed.pathname)
  ) {
    return DEFAULT_REDIRECT_PATH;
  }

  return `${parsed.pathname}${parsed.search}`;
}

function isLocalDevelopmentOrigin(parsed: URL): boolean {
  return (
    (parsed.protocol === "http:" || parsed.protocol === "https:") &&
    (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
  );
}

export function resolveTrustedSiteOrigin(requestUrl?: string): string | null {
  const configuredOrigin =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.SITE_URL?.trim() ||
    "";

  const isProduction = process.env.NODE_ENV === "production";

  if (configuredOrigin) {
    try {
      const parsed = new URL(configuredOrigin);
      if (parsed.protocol === "https:") {
        return parsed.origin;
      }
      if (!isProduction && isLocalDevelopmentOrigin(parsed)) {
        return parsed.origin;
      }
      return null;
    } catch {
      return null;
    }
  }

  if (!isProduction && requestUrl) {
    try {
      const parsed = new URL(requestUrl);
      if (isLocalDevelopmentOrigin(parsed)) {
        return parsed.origin;
      }
    } catch {
      return null;
    }
  }

  return null;
}
