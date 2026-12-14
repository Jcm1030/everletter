import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/auth/callback/route";
import {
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

  it("fails closed in production when NEXT_PUBLIC_SITE_URL is unset or non-HTTPS", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    expect(resolveTrustedSiteOrigin("https://evil.com/auth/callback")).toBeNull();

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://everletter.app");
    expect(resolveTrustedSiteOrigin("http://everletter.app/auth/callback")).toBeNull();
  });

  it("permits localhost origin in non-production when NEXT_PUBLIC_SITE_URL is unset, while rejecting non-localhost hosts", () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");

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

  it("returns 500 when no trusted site origin can be resolved", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");

    const request = new Request(
      "https://attacker-host.example/auth/callback?code=valid-code"
    );
    const response = await GET(request);

    expect(response.status).toBe(500);
  });
});
