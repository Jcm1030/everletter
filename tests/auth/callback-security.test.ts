import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/auth/callback/route";
import {
  resolveSafeAuthRedirectTarget,
  resolveTrustedSiteOrigin,
  sanitizeAuthRedirectPath,
} from "@/lib/auth/redirects";
import { getSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(),
}));

describe("Auth redirect sanitization", () => {
  it("allows safe internal allowlisted paths and query strings", () => {
    expect(sanitizeAuthRedirectPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeAuthRedirectPath("/create")).toBe("/create");
    expect(sanitizeAuthRedirectPath("/create?occasion=romantic-love")).toBe(
      "/create?occasion=romantic-love"
    );
    expect(sanitizeAuthRedirectPath("/templates")).toBe("/templates");
    expect(sanitizeAuthRedirectPath("/appreciation")).toBe("/appreciation");
    expect(sanitizeAuthRedirectPath("/reset-password")).toBe("/reset-password");
  });

  it("rejects protocol-relative paths, backslashes, control characters, external URLs, and unlisted paths", () => {
    const maliciousInputs = [
      "//evil.com",
      "///evil.com/dashboard",
      "/\\evil.com",
      "/dashboard\\evil",
      "/dashboard\r\nLocation: https://evil.com",
      "/dashboard\u0000",
      "https://evil.com/dashboard",
      "http://evil.com",
      "javascript:alert(1)",
      "/@evil.com",
      "/admin",
      "/sign-in",
      "",
      null,
    ];

    for (const input of maliciousInputs) {
      expect(sanitizeAuthRedirectPath(input)).toBe("/dashboard");
    }
  });

  it("resolves safe ?next= and ?redirect= query params while rejecting unsafe destinations", () => {
    expect(resolveSafeAuthRedirectTarget("/create", null)).toBe("/create");
    expect(resolveSafeAuthRedirectTarget(null, "/appreciation")).toBe(
      "/appreciation"
    );
    expect(resolveSafeAuthRedirectTarget("/templates", "/create")).toBe(
      "/templates"
    );
    expect(
      resolveSafeAuthRedirectTarget("https://evil.com/phish", "/create")
    ).toBe("/dashboard");
    expect(resolveSafeAuthRedirectTarget(null, "//evil.com")).toBe(
      "/dashboard"
    );
    expect(resolveSafeAuthRedirectTarget(null, "javascript:alert(1)")).toBe(
      "/dashboard"
    );
  });
});

describe("Trusted site origin resolution", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses configured NEXT_PUBLIC_SITE_URL and ignores spoofed request host", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://everletter.app/some-path");

    expect(resolveTrustedSiteOrigin("https://evil.com/auth/callback")).toBe(
      "https://everletter.app"
    );
  });

  it("fails closed in production when site origin is unset, malformed, non-HTTPS, or relies only on VERCEL_URL", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("VERCEL_URL", "everletter-ephemeral-123.vercel.app");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("SITE_URL", "");
    expect(resolveTrustedSiteOrigin("https://evil.com/auth/callback")).toBeNull();

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://everletter.app");
    expect(resolveTrustedSiteOrigin("http://everletter.app/auth/callback")).toBeNull();

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://user:pass@everletter.app");
    expect(resolveTrustedSiteOrigin("https://everletter.app/auth/callback")).toBeNull();

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "not-a-valid-url");
    expect(resolveTrustedSiteOrigin("https://everletter.app/auth/callback")).toBeNull();
  });

  it("supports server-side SITE_URL fallback in production when NEXT_PUBLIC_SITE_URL is unset", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("SITE_URL", "https://everletter.app/nested/path");

    expect(resolveTrustedSiteOrigin("https://attacker.example/auth/callback")).toBe(
      "https://everletter.app"
    );
  });

  it("supports preview deployments safely via PREVIEW_SITE_URL or validated VERCEL_URL only when VERCEL_ENV=preview", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("SITE_URL", "");
    vi.stubEnv("PREVIEW_SITE_URL", "");
    vi.stubEnv("VERCEL_URL", "everletter-git-feature-team.vercel.app");

    expect(resolveTrustedSiteOrigin()).toBe(
      "https://everletter-git-feature-team.vercel.app"
    );

    vi.stubEnv("PREVIEW_SITE_URL", "https://preview.everletter.app/branch");
    expect(resolveTrustedSiteOrigin()).toBe("https://preview.everletter.app");

    vi.stubEnv("PREVIEW_SITE_URL", "");
    vi.stubEnv("VERCEL_URL", "evil.com/path@attacker");
    expect(resolveTrustedSiteOrigin()).toBeNull();
  });

  it("permits localhost origin in non-production when NEXT_PUBLIC_SITE_URL is unset, while rejecting non-localhost hosts", () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("SITE_URL", "");

    expect(resolveTrustedSiteOrigin("http://localhost:3000/auth/callback")).toBe(
      "http://localhost:3000"
    );
    expect(resolveTrustedSiteOrigin("https://evil.com/auth/callback")).toBeNull();
  });
});

describe("GET /auth/callback route", () => {
  beforeEach(() => {
    vi.mocked(getSupabaseServerClient).mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("redirects to trusted configured origin and sanitized fallback path when malicious next or spoofed host is supplied", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://everletter.app");

    vi.mocked(getSupabaseServerClient).mockResolvedValue({
      auth: {
        exchangeCodeForSession: vi.fn().mockResolvedValue({ error: null }),
      },
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const request = new Request(
      "https://attacker-host.example/auth/callback?code=valid-code&next=//evil.com"
    );
    const response = await GET(request);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "https://everletter.app/dashboard"
    );
  });

  it("redirects to /create when allowlisted next=/create is provided", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://everletter.app");

    vi.mocked(getSupabaseServerClient).mockResolvedValue({
      auth: {
        exchangeCodeForSession: vi.fn().mockResolvedValue({ error: null }),
      },
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const request = new Request(
      "https://everletter.app/auth/callback?code=valid-code&next=/create"
    );
    const response = await GET(request);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "https://everletter.app/create"
    );
  });

  it("handles cancelled OAuth and unexpected Supabase exceptions without leaking internal details", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://everletter.app");

    const cancelledReq = new Request(
      "https://everletter.app/auth/callback?error=access_denied&error_description=SUPABASE_SERVICE_ROLE_KEY_secret"
    );
    const cancelledRes = await GET(cancelledReq);
    expect(cancelledRes.status).toBe(307);
    expect(cancelledRes.headers.get("location")).toBe(
      "https://everletter.app/sign-in?error=auth_cancelled"
    );

    vi.mocked(getSupabaseServerClient).mockRejectedValue(
      new Error("ECONNRESET internal secret")
    );
    const errorReq = new Request(
      "https://everletter.app/auth/callback?code=transient-fail"
    );
    const errorRes = await GET(errorReq);
    expect(errorRes.status).toBe(307);
    expect(errorRes.headers.get("location")).toBe(
      "https://everletter.app/sign-in?error=auth_callback_failed"
    );
  });

  it("returns 500 when no trusted site origin can be resolved", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("SITE_URL", "");
    vi.stubEnv("APP_URL", "");

    const request = new Request(
      "https://attacker-host.example/auth/callback?code=valid-code"
    );
    const response = await GET(request);

    expect(response.status).toBe(500);
  });

  it("supports HTTPS APP_URL fallback outside Vercel while ignoring spoofed request hosts", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("SITE_URL", "");
    vi.stubEnv(
      "APP_URL",
      "https://ais-dev-6bcrigkjmxx5jt6fspgn5p-568209568102.asia-northeast1.run.app"
    );

    expect(resolveTrustedSiteOrigin("https://attacker-host.example/auth/callback")).toBe(
      "https://ais-dev-6bcrigkjmxx5jt6fspgn5p-568209568102.asia-northeast1.run.app"
    );
    expect(
      resolveTrustedSiteOrigin(
        "https://ais-pre-6bcrigkjmxx5jt6fspgn5p-568209568102.asia-northeast1.run.app/auth/callback"
      )
    ).toBe(
      "https://ais-pre-6bcrigkjmxx5jt6fspgn5p-568209568102.asia-northeast1.run.app"
    );
  });
});
