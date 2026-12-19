import { NextResponse } from "next/server";
import { resolveTrustedCsrfOrigins } from "@/lib/auth/redirects";

export interface CsrfCheckOptions {
  /** Allow multipart/form-data (for file upload endpoints only). */
  allowMultipart?: boolean;
  /** Allow empty Content-Type when no body is required (e.g. URL-param DELETE or bodyless POST). */
  allowEmptyBodyWithoutContentType?: boolean;
}

export type CsrfCheckResult =
  | { valid: true }
  | { valid: false; status: 403; error: string };

const ALLOWED_FETCH_SITES = new Set(["same-origin"]);

function parseOriginHeader(rawValue: string): string | null {
  const trimmed = rawValue.trim();
  if (!trimmed || trimmed === "null") {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

function getNormalizedMediaType(contentType: string | null): string | null {
  if (!contentType) return null;
  const mediaType = contentType.split(";")[0]?.trim().toLowerCase() ?? "";
  return mediaType || null;
}

/**
 * Validates that a mutating browser request originates from EVERLETTER's
 * trusted configured site origin without trusting arbitrary Host or
 * X-Forwarded-Host headers.
 */
export function verifySameOriginRequest(request: Request): CsrfCheckResult {
  const trustedOrigins = resolveTrustedCsrfOrigins(request.url);
  if (trustedOrigins.size === 0) {
    return {
      valid: false,
      status: 403,
      error: "Request origin cannot be verified.",
    };
  }

  const secFetchSite = request.headers
    .get("sec-fetch-site")
    ?.trim()
    .toLowerCase();

  if (secFetchSite && !ALLOWED_FETCH_SITES.has(secFetchSite)) {
    return {
      valid: false,
      status: 403,
      error: "Cross-site requests are not permitted.",
    };
  }

  const originHeader = request.headers.get("origin");
  if (originHeader !== null) {
    const parsedOrigin = parseOriginHeader(originHeader);
    if (!parsedOrigin || !trustedOrigins.has(parsedOrigin)) {
      return {
        valid: false,
        status: 403,
        error: "Cross-origin requests are not permitted.",
      };
    }
    return { valid: true };
  }

  // Fallback when Origin is omitted: validate Referer origin if present.
  const refererHeader = request.headers.get("referer");
  if (refererHeader !== null) {
    const parsedReferer = parseOriginHeader(refererHeader);
    if (!parsedReferer || !trustedOrigins.has(parsedReferer)) {
      return {
        valid: false,
        status: 403,
        error: "Cross-origin requests are not permitted.",
      };
    }
    return { valid: true };
  }

  // Browser fetch metadata explicitly confirmed same-origin.
  if (secFetchSite === "same-origin") {
    return { valid: true };
  }

  // Reject when Origin, Referer, and Sec-Fetch-Site are all absent in production
  // or whenever session/unlock cookies are present on the request.
  if (
    process.env.NODE_ENV === "production" ||
    request.headers.has("cookie")
  ) {
    return {
      valid: false,
      status: 403,
      error: "Missing origin verification headers.",
    };
  }

  return { valid: true };
}

/**
 * Centralized CSRF + Content-Type gate for mutating API routes.
 * Enforces same-origin validation and requires `application/json`
 * (or `multipart/form-data` only when `allowMultipart: true`).
 */
export function verifySameOriginAndJsonRequest(
  request: Request,
  options: CsrfCheckOptions = {}
): CsrfCheckResult {
  const originCheck = verifySameOriginRequest(request);
  if (!originCheck.valid) {
    return originCheck;
  }

  const mediaType = getNormalizedMediaType(request.headers.get("content-type"));

  if (options.allowMultipart) {
    if (mediaType !== "multipart/form-data") {
      return {
        valid: false,
        status: 403,
        error: "Multipart form upload content type is required.",
      };
    }
    return { valid: true };
  }

  if (!mediaType) {
    if (options.allowEmptyBodyWithoutContentType) {
      return { valid: true };
    }
    return {
      valid: false,
      status: 403,
      error: "JSON content type is required.",
    };
  }

  if (mediaType !== "application/json") {
    return {
      valid: false,
      status: 403,
      error: "JSON content type is required.",
    };
  }

  return { valid: true };
}

export function csrfForbiddenResponse(result: { error: string }): NextResponse {
  return NextResponse.json(
    { error: result.error || "Forbidden request." },
    { status: 403 }
  );
}
