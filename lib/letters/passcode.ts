import crypto from "node:crypto";
import { cookies } from "next/headers";

const UNLOCK_COOKIE_PREFIX = "everletter_unlock_";
const UNLOCK_COOKIE_VERSION = "v2";

export const UNLOCK_COOKIE_TTL_SECONDS = 60 * 60 * 6; // 6 hours

// Ephemeral per-process CSPRNG secret used ONLY in explicit local development/test
// when no configured signing secret is provided; never a hardcoded string literal.
const EPHEMERAL_LOCAL_DEV_SECRET = crypto.randomBytes(32).toString("hex");

function isProductionOrPreviewEnvironment(): boolean {
  return (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL_ENV === "production" ||
    process.env.VERCEL_ENV === "preview"
  );
}

export function hasConfiguredUnlockSigningSecret(): boolean {
  return Boolean(
    process.env.EVERLETTER_SESSION_SECRET?.trim() ||
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

function getSigningSecret(): string | null {
  const configuredSecret =
    process.env.EVERLETTER_SESSION_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "";

  if (configuredSecret) {
    return configuredSecret;
  }

  if (
    !isProductionOrPreviewEnvironment() &&
    (process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test")
  ) {
    return EPHEMERAL_LOCAL_DEV_SECRET;
  }

  return null;
}

function hashTagForPasswordHash(passwordHash: string): string {
  return crypto
    .createHash("sha256")
    .update(passwordHash)
    .digest("hex")
    .slice(0, 16);
}

function signUnlockPayload(
  secret: string,
  shareToken: string,
  tag: string,
  issuedAtSeconds: number,
  expiresAtSeconds: number
): string {
  return crypto
    .createHmac("sha256", secret)
    .update(
      `${UNLOCK_COOKIE_VERSION}:${shareToken}:${tag}:${issuedAtSeconds}:${expiresAtSeconds}`
    )
    .digest("hex");
}

function parseStrictNonNegativeInt(raw: string): number | null {
  if (!/^\d{1,12}$/.test(raw)) {
    return null;
  }
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed <= 0 || String(parsed) !== raw) {
    return null;
  }
  return parsed;
}

function timingSafeHexEquals(aHex: string, bHex: string): boolean {
  if (
    !/^[0-9a-f]+$/i.test(aHex) ||
    !/^[0-9a-f]+$/i.test(bHex) ||
    aHex.length !== bHex.length ||
    aHex.length === 0
  ) {
    return false;
  }

  const aBuf = Buffer.from(aHex.toLowerCase(), "hex");
  const bBuf = Buffer.from(bHex.toLowerCase(), "hex");
  if (aBuf.length !== bBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(aBuf, bBuf);
}

export function verifyLetterPasscode(
  passcode: string,
  storedHash: string
): boolean {
  if (!passcode || !storedHash) {
    return false;
  }

  const parts = storedHash.split(":");
  if (parts.length !== 2) {
    return false;
  }

  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex || !/^[0-9a-f]+$/i.test(expectedHex)) {
    return false;
  }

  try {
    const expectedBuf = Buffer.from(expectedHex, "hex");
    if (expectedBuf.length === 0) {
      return false;
    }

    const derivedBuf = crypto.scryptSync(passcode, salt, expectedBuf.length);
    if (derivedBuf.length !== expectedBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  } catch {
    return false;
  }
}

export function getUnlockCookieName(shareToken: string): string {
  const tokenDigest = crypto
    .createHash("sha256")
    .update(shareToken.trim())
    .digest("hex")
    .slice(0, 16);
  return `${UNLOCK_COOKIE_PREFIX}${tokenDigest}`;
}

export function getUnlockCookieScopedPaths(shareToken: string): string[] {
  const cleanToken = encodeURIComponent(shareToken.trim());
  return [
    `/letter/${cleanToken}`,
    "/api/letters/media",
    "/api/letters/interactions",
  ];
}

export function createUnlockCookieValue(
  shareToken: string,
  passwordHash: string,
  ttlSeconds = UNLOCK_COOKIE_TTL_SECONDS
): string | null {
  const secret = getSigningSecret();
  const cleanToken = shareToken?.trim();
  if (!secret || !cleanToken || !passwordHash) {
    return null;
  }

  const safeTtl = Math.min(
    UNLOCK_COOKIE_TTL_SECONDS,
    Math.max(1, Math.floor(ttlSeconds))
  );
  const issuedAtSeconds = Math.floor(Date.now() / 1000);
  const expiresAtSeconds = issuedAtSeconds + safeTtl;
  const tag = hashTagForPasswordHash(passwordHash);
  const signature = signUnlockPayload(
    secret,
    cleanToken,
    tag,
    issuedAtSeconds,
    expiresAtSeconds
  );

  return `${UNLOCK_COOKIE_VERSION}.${tag}.${issuedAtSeconds}.${expiresAtSeconds}.${signature}`;
}

export function verifyUnlockCookieValue(
  shareToken: string,
  passwordHash: string,
  cookieValue: string | null | undefined
): boolean {
  if (
    !cookieValue ||
    typeof cookieValue !== "string" ||
    !shareToken ||
    !passwordHash
  ) {
    return false;
  }

  const secret = getSigningSecret();
  if (!secret) {
    return false;
  }

  const cleanToken = shareToken.trim();
  const trimmedValue = cookieValue.trim();
  if (!cleanToken || !trimmedValue || trimmedValue.length > 256) {
    return false;
  }

  // Strictly require versioned v2 payload with iat + exp; legacy v1 cookies are rejected
  const parts = trimmedValue.split(".");
  if (parts.length !== 5) {
    return false;
  }

  const [version, tag, rawIat, rawExp, providedSignature] = parts;
  if (
    version !== UNLOCK_COOKIE_VERSION ||
    !/^[0-9a-f]{16}$/.test(tag) ||
    !/^[0-9a-f]{64}$/.test(providedSignature)
  ) {
    return false;
  }

  const issuedAtSeconds = parseStrictNonNegativeInt(rawIat);
  const expiresAtSeconds = parseStrictNonNegativeInt(rawExp);
  if (issuedAtSeconds === null || expiresAtSeconds === null) {
    return false;
  }

  const lifetimeSeconds = expiresAtSeconds - issuedAtSeconds;
  if (lifetimeSeconds <= 0 || lifetimeSeconds > UNLOCK_COOKIE_TTL_SECONDS) {
    return false;
  }

  const nowSeconds = Math.floor(Date.now() / 1000);

  // Reject future-dated issued-at timestamps and expired cookies
  if (issuedAtSeconds > nowSeconds || nowSeconds >= expiresAtSeconds) {
    return false;
  }

  const expectedTag = hashTagForPasswordHash(passwordHash);
  if (!timingSafeHexEquals(tag, expectedTag)) {
    return false;
  }

  const expectedSignature = signUnlockPayload(
    secret,
    cleanToken,
    tag,
    issuedAtSeconds,
    expiresAtSeconds
  );

  return timingSafeHexEquals(providedSignature, expectedSignature);
}

export async function readUnlockCookie(
  shareToken: string
): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    const cookie = cookieStore.get(getUnlockCookieName(shareToken));
    return cookie?.value ?? null;
  } catch {
    return null;
  }
}
