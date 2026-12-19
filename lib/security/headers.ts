export interface SecurityHeaderEntry {
  key: string;
  value: string;
}

export interface ContentSecurityPolicyOptions {
  nonce: string;
  isDevelopment?: boolean;
  supabaseUrl?: string | null;
  devFrameAncestorsHeader?: string | null;
}

const VALID_PERMISSIONS_POLICY = [
  "accelerometer=()",
  'autoplay=(self "https://open.spotify.com" "https://www.youtube-nocookie.com")',
  "camera=()",
  "display-capture=()",
  "geolocation=()",
  "gyroscope=()",
  "magnetometer=()",
  "microphone=(self)",
  "payment=()",
  "usb=()",
].join(", ");

export function generateCspNonce(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);

  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function extractAllowedSupabaseConnectOrigins(
  rawUrl: string | null | undefined,
  isDevelopment: boolean
): string[] {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return [];

  try {
    const parsed = new URL(trimmed);
    const isLocalhost =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";

    if (parsed.protocol === "https:") {
      return [parsed.origin, `wss://${parsed.host}`];
    }

    if (parsed.protocol === "http:" && isDevelopment && isLocalhost) {
      return [parsed.origin, `ws://${parsed.host}`];
    }
  } catch {
    return [];
  }

  return [];
}

export function extractDevPreviewFrameAncestors(
  rawHeader: string | null | undefined,
  isDevelopment: boolean
): string[] | null {
  if (!isDevelopment) return null;
  const trimmed = rawHeader?.trim();
  if (!trimmed) return null;

  const match = trimmed.match(/frame-ancestors\s+([^;]+)/i);
  const rawList = match ? match[1] : trimmed;
  const tokens = rawList
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean);

  const safeSources: string[] = [];
  for (const token of tokens) {
    if (token === "'self'") {
      if (!safeSources.includes(token)) safeSources.push(token);
      continue;
    }
    try {
      const parsed = new URL(token);
      if (parsed.protocol === "https:") {
        if (!safeSources.includes(parsed.origin)) {
          safeSources.push(parsed.origin);
        }
      }
    } catch {
      // Ignore unsafe or malformed tokens
    }
  }

  if (safeSources.length === 0) return null;
  if (!safeSources.includes("'self'")) {
    safeSources.unshift("'self'");
  }
  return safeSources;
}

export function buildContentSecurityPolicy(
  options: ContentSecurityPolicyOptions
): string {
  const isDev = Boolean(options.isDevelopment);
  const safeNonce = options.nonce.replace(/[^A-Za-z0-9+/=_-]/g, "");

  const scriptSources = ["'self'", `'nonce-${safeNonce}'`];
  if (isDev) {
    // Next.js dev mode React Fast Refresh & source-mapped dev overlay require eval locally
    scriptSources.push("'unsafe-eval'");
  }

  const connectSources = new Set<string>([
    "'self'",
    ...extractAllowedSupabaseConnectOrigins(options.supabaseUrl, isDev),
  ]);
  if (isDev) {
    connectSources.add("ws://localhost:*");
    connectSources.add("ws://127.0.0.1:*");
  }

  const devFrameAncestors = extractDevPreviewFrameAncestors(
    options.devFrameAncestorsHeader,
    isDev
  );
  const frameAncestorsDirective = devFrameAncestors
    ? `frame-ancestors ${devFrameAncestors.join(" ")}`
    : "frame-ancestors 'self'";

  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    frameAncestorsDirective,
    "form-action 'self'",
    `script-src ${scriptSources.join(" ")}`,
    // React components apply dynamic theme tints, wax colors, and typography CSS variables via React style props
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    "media-src 'self' blob:",
    "frame-src 'self' https://open.spotify.com https://www.youtube-nocookie.com",
    `connect-src ${Array.from(connectSources).join(" ")}`,
    "worker-src 'self' blob:",
  ];

  if (!isDev) {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}

export function buildStaticSecurityHeaders(options?: {
  isProduction?: boolean;
  allowDevPreviewFraming?: boolean;
}): SecurityHeaderEntry[] {
  const isProduction =
    options?.isProduction ?? process.env.NODE_ENV === "production";
  const allowDevPreviewFraming =
    !isProduction && Boolean(options?.allowDevPreviewFraming);

  const headers: SecurityHeaderEntry[] = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    {
      key: "Referrer-Policy",
      value: "strict-origin-when-cross-origin",
    },
    { key: "Permissions-Policy", value: VALID_PERMISSIONS_POLICY },
    { key: "X-DNS-Prefetch-Control", value: "off" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];

  if (!allowDevPreviewFraming) {
    headers.splice(1, 0, { key: "X-Frame-Options", value: "SAMEORIGIN" });
  }

  if (isProduction) {
    headers.push({
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    });
  }

  return headers;
}
