import { afterEach, describe, expect, it, vi } from "vitest";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";

describe("Supabase environment validation", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("accepts HTTPS URLs in both development and production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://demo.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");

    expect(getPublicSupabaseConfig()).toEqual({
      configured: true,
      url: "https://demo.supabase.co",
      anonKey: "anon-key",
    });
  });

  it("permits HTTP only for localhost during development", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");

    expect(getPublicSupabaseConfig().configured).toBe(true);

    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://example.supabase.co");
    const nonLocalhost = getPublicSupabaseConfig();
    expect(nonLocalhost.configured).toBe(false);
    if (!nonLocalhost.configured) {
      expect(nonLocalhost.reason).toBe("malformed");
    }
  });

  it("rejects HTTP URLs (including localhost) in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");

    const result = getPublicSupabaseConfig();
    expect(result.configured).toBe(false);
    if (!result.configured) {
      expect(result.reason).toBe("malformed");
      expect(result.message).toMatch(/HTTPS/i);
    }
  });
});
