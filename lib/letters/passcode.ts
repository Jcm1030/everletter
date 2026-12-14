import crypto from "node:crypto";
import { cookies } from "next/headers";

const UNLOCK_COOKIE_PREFIX = "everletter_unlock_";

function getSigningSecret(): string | null {
  const configuredSecret =
    process.env.EVERLETTER_SESSION_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "";

  if (configuredSecret) {
    return configuredSecret;
  }

  if (process.env.NODE_ENV !== "production") {
    return "everletter-local-dev-unlock-secret";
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

export function createUnlockCookieValue(
  shareToken: string,
  passwordHash: string
): string | null {
  const secret = getSigningSecret();
  if (!secret || !shareToken || !passwordHash) {
    return null;
  }

  const cleanToken = shareToken.trim();
  const tag = hashTagForPasswordHash(passwordHash);
  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${cleanToken}:${tag}`)
    .digest("hex");

  return `${tag}.${signature}`;
}

export function verifyUnlockCookieValue(
  shareToken: string,
  passwordHash: string,
  cookieValue: string | null | undefined
): boolean {
  if (!cookieValue || typeof cookieValue !== "string") {
    return false;
  }

  const expected = createUnlockCookieValue(shareToken, passwordHash);
  if (!expected) {
    return false;
  }

  const actualBuf = Buffer.from(cookieValue.trim(), "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");

  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(actualBuf, expectedBuf);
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
