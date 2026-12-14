import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isPrivateRoutePath, updateSession } from "@/lib/supabase/middleware";

vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn(),
}));

describe("Middleware private route protection", () => {
  beforeEach(() => {
    vi.mocked(createServerClient).mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("identifies /dashboard and private subpaths without flagging public routes", () => {
    expect(isPrivateRoutePath("/dashboard")).toBe(true);
    expect(isPrivateRoutePath("/dashboard/memories")).toBe(true);
    expect(isPrivateRoutePath("/memories")).toBe(true);
    expect(isPrivateRoutePath("/account")).toBe(true);
    expect(isPrivateRoutePath("/settings")).toBe(true);

    expect(isPrivateRoutePath("/")).toBe(false);
    expect(isPrivateRoutePath("/templates")).toBe(false);
    expect(isPrivateRoutePath("/create")).toBe(false);
    expect(isPrivateRoutePath("/sign-in")).toBe(false);
    expect(isPrivateRoutePath("/sign-up")).toBe(false);
    expect(isPrivateRoutePath("/auth/callback")).toBe(false);
  });

  it("redirects unauthenticated /dashboard requests to /sign-in when Supabase is unconfigured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    const request = new NextRequest("http://localhost:3000/dashboard");
    const response = await updateSession(request);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/sign-in"
    );
  });

  it("allows public routes through when Supabase is unconfigured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    for (const path of ["/", "/templates", "/create", "/sign-in", "/sign-up"]) {
      const request = new NextRequest(`http://localhost:3000${path}`);
      const response = await updateSession(request);
      expect(response.status).toBe(200);
      expect(response.headers.get("location")).toBeNull();
    }
  });

  it("redirects unauthenticated /dashboard requests to /sign-in and preserves refreshed cookies", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "public-anon-key");

    vi.mocked(createServerClient).mockImplementation((_url, _key, options) => {
      return {
        auth: {
          getUser: vi.fn().mockImplementation(async () => {
            options.cookies.setAll?.([
              { name: "sb-cleared", value: "", options: { path: "/" } },
            ]);
            return { data: { user: null } };
          }),
        },
      } as unknown as ReturnType<typeof createServerClient>;
    });

    const request = new NextRequest("http://localhost:3000/dashboard");
    const response = await updateSession(request);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/sign-in"
    );
    expect(response.cookies.get("sb-cleared")).toBeDefined();
  });

  it("allows authenticated /dashboard requests and propagates refreshed session cookies", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "public-anon-key");

    vi.mocked(createServerClient).mockImplementation((_url, _key, options) => {
      return {
        auth: {
          getUser: vi.fn().mockImplementation(async () => {
            options.cookies.setAll?.([
              { name: "sb-access-token", value: "refreshed", options: { path: "/" } },
            ]);
            return { data: { user: { id: "user-123" } } };
          }),
        },
      } as unknown as ReturnType<typeof createServerClient>;
    });

    const request = new NextRequest("http://localhost:3000/dashboard");
    const response = await updateSession(request);

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.cookies.get("sb-access-token")?.value).toBe("refreshed");
  });
});
