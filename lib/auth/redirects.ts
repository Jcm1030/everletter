const ALLOWED_REDIRECT_PATHS = new Set<string>([
  "/dashboard",
  "/create",
  "/templates",
  "/appreciation",
  "/reset-password",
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

export function resolveSafeAuthRedirectTarget(
  nextParam?: string | null,
  redirectParam?: string | null
): string {
  if (typeof nextParam === "string" && nextParam.trim()) {
    return sanitizeAuthRedirectPath(nextParam);
  }
  if (typeof redirectParam === "string" && redirectParam.trim()) {
    return sanitizeAuthRedirectPath(redirectParam);
  }
  return DEFAULT_REDIRECT_PATH;
}

function isLocalhostHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "::1" ||
    normalized === "[::1]"
  );
}

function isLocalDevelopmentOrigin(parsed: URL): boolean {
  return (
    (parsed.protocol === "http:" || parsed.protocol === "https:") &&
    !parsed.username &&
    !parsed.password &&
    isLocalhostHostname(parsed.hostname)
  );
}

const VALID_PREVIEW_HOSTNAME_REGEX =
  /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

const AI_STUDIO_RUN_HOST_REGEX =
  /^ais-(dev|pre)-([a-z0-9-]+(?:\.[a-z0-9-]+)*\.run\.app)$/i;

export function parseStrictHttpsSiteOrigin(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed || CONTROL_CHAR_REGEX.test(trimmed)) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password ||
      isLocalhostHostname(parsed.hostname) ||
      !parsed.hostname.includes(".")
    ) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

function isWildcardBindHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return (
    normalized === "0.0.0.0" ||
    normalized === "::" ||
    normalized === "[::]"
  );
}

function expandAiStudioAppOrigins(appOrigin: string): string[] {
  const origins = [appOrigin];
  try {
    const parsed = new URL(appOrigin);
    const match = AI_STUDIO_RUN_HOST_REGEX.exec(parsed.hostname);
    if (match) {
      const currentPrefix = match[1].toLowerCase();
      const siblingPrefix = currentPrefix === "dev" ? "pre" : "dev";
      const portSuffix = parsed.port ? `:${parsed.port}` : "";
      const siblingOrigin = `https://ais-${siblingPrefix}-${match[2].toLowerCase()}${portSuffix}`;
      if (!origins.includes(siblingOrigin)) {
        origins.push(siblingOrigin);
      }
    }
  } catch {
    // Keep primary origin only
  }
  return origins;
}

function resolveConfiguredRuntimeAppOrigins(): string[] {
  const rawAppUrl = process.env.APP_URL?.trim() || "";
  if (!rawAppUrl) {
    return [];
  }
  const strictHttps = parseStrictHttpsSiteOrigin(rawAppUrl);
  if (!strictHttps) {
    return [];
  }
  return expandAiStudioAppOrigins(strictHttps);
}

export function isStrictProductionSiteEnvironment(): boolean {
  const vercelEnv = process.env.VERCEL_ENV?.trim().toLowerCase();
  if (vercelEnv === "production") return true;
  if (vercelEnv === "preview" || vercelEnv === "development") return false;
  return process.env.NODE_ENV === "production";
}

export function resolveTrustedSiteOrigin(requestUrl?: string): string | null {
  const vercelEnv = process.env.VERCEL_ENV?.trim().toLowerCase();
  const isProduction = isStrictProductionSiteEnvironment();
  const isPreview = vercelEnv === "preview";

  if (isProduction) {
    const configuredOrigin =
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      process.env.SITE_URL?.trim() ||
      "";
    if (configuredOrigin) {
      return parseStrictHttpsSiteOrigin(configuredOrigin);
    }

    // Vercel production must always explicitly configure NEXT_PUBLIC_SITE_URL or SITE_URL.
    if (vercelEnv === "production") {
      return null;
    }

    const appOrigins = resolveConfiguredRuntimeAppOrigins();
    if (appOrigins.length > 0) {
      if (requestUrl) {
        try {
          const parsed = new URL(requestUrl);
          if (appOrigins.includes(parsed.origin)) {
            return parsed.origin;
          }
        } catch {
          // Ignore malformed request URL and return primary configured APP_URL
        }
      }
      return appOrigins[0] ?? null;
    }

    return null;
  }

  if (isPreview) {
    const explicitPreviewOrigin =
      process.env.PREVIEW_SITE_URL?.trim() ||
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      process.env.SITE_URL?.trim() ||
      "";

    if (explicitPreviewOrigin) {
      return parseStrictHttpsSiteOrigin(explicitPreviewOrigin);
    }

    const rawVercelHost = process.env.VERCEL_URL?.trim() || "";
    if (
      rawVercelHost &&
      !isLocalhostHostname(rawVercelHost) &&
      VALID_PREVIEW_HOSTNAME_REGEX.test(rawVercelHost)
    ) {
      return parseStrictHttpsSiteOrigin(`https://${rawVercelHost}`);
    }

    return null;
  }

  const devConfiguredOrigin =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.SITE_URL?.trim() ||
    "";

  if (devConfiguredOrigin) {
    const strictHttps = parseStrictHttpsSiteOrigin(devConfiguredOrigin);
    if (strictHttps) {
      return strictHttps;
    }
    try {
      const parsed = new URL(devConfiguredOrigin);
      if (isLocalDevelopmentOrigin(parsed)) {
        return parsed.origin;
      }
    } catch {
      return null;
    }
    return null;
  }

  const appOrigins = resolveConfiguredRuntimeAppOrigins();

  if (requestUrl) {
    try {
      const parsed = new URL(requestUrl);
      if (isLocalDevelopmentOrigin(parsed)) {
        return parsed.origin;
      }
      if (appOrigins.includes(parsed.origin)) {
        return parsed.origin;
      }
      if (
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        !parsed.username &&
        !parsed.password &&
        isWildcardBindHostname(parsed.hostname)
      ) {
        if (appOrigins.length > 0) {
          return appOrigins[0] ?? null;
        }
        const portSuffix = parsed.port ? `:${parsed.port}` : "";
        return `${parsed.protocol}//localhost${portSuffix}`;
      }
    } catch {
      return null;
    }
  } else if (appOrigins.length > 0) {
    return appOrigins[0] ?? null;
  }

  return null;
}

/**
 * Resolves the allowlisted origin(s) permitted for CSRF Origin/Referer verification.
 * Always derives hosted origins from server-configured env vars (NEXT_PUBLIC_SITE_URL,
 * SITE_URL, PREVIEW_SITE_URL, VERCEL_URL, or APP_URL) rather than trusting request Host headers.
 */
export function resolveTrustedCsrfOrigins(requestUrl?: string): Set<string> {
  const vercelEnv = process.env.VERCEL_ENV?.trim().toLowerCase();
  const isProduction = isStrictProductionSiteEnvironment();
  const isPreview = vercelEnv === "preview";
  const hasExplicitSiteUrl = Boolean(
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || process.env.SITE_URL?.trim()
  );

  if (hasExplicitSiteUrl || vercelEnv === "production" || isPreview) {
    const singleOrigin = resolveTrustedSiteOrigin(requestUrl);
    return singleOrigin ? new Set([singleOrigin]) : new Set();
  }

  const appOrigins = resolveConfiguredRuntimeAppOrigins();

  if (isProduction) {
    return new Set(appOrigins);
  }

  const trusted = new Set<string>();

  if (requestUrl) {
    try {
      const parsed = new URL(requestUrl);
      if (isLocalDevelopmentOrigin(parsed)) {
        trusted.add(parsed.origin);
        return trusted;
      }
      if (appOrigins.includes(parsed.origin)) {
        for (const origin of appOrigins) {
          trusted.add(origin);
        }
        return trusted;
      }
      if (
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        !parsed.username &&
        !parsed.password &&
        isWildcardBindHostname(parsed.hostname)
      ) {
        const portSuffix = parsed.port ? `:${parsed.port}` : "";
        trusted.add(`${parsed.protocol}//localhost${portSuffix}`);
        trusted.add(`${parsed.protocol}//127.0.0.1${portSuffix}`);
        for (const origin of appOrigins) {
          trusted.add(origin);
        }
        return trusted;
      }
    } catch {
      return trusted;
    }
    return trusted;
  }

  for (const origin of appOrigins) {
    trusted.add(origin);
  }
  return trusted;
}

