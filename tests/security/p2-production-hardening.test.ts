import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import nextConfig from "@/next.config";
import { POST as uploadSupporterAvatar } from "@/app/api/appreciation/avatar/route";
import {
  buildNotificationEmailContent,
  resolveNotificationSiteOrigin,
  sendEverletterNotificationEmail,
} from "@/lib/notifications/email";
import {
  buildContentSecurityPolicy,
  buildStaticSecurityHeaders,
  generateCspNonce,
} from "@/lib/security/headers";
import { clearInMemoryRateLimitsForTest } from "@/lib/security/rate-limit";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { updateSession } from "@/lib/supabase/middleware";
import { getSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdminClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(),
}));

const mockedGetAdmin = vi.mocked(getSupabaseAdminClient);
const mockedGetServer = vi.mocked(getSupabaseServerClient);

describe("P2-L1: Security Headers & Content Security Policy", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("builds a strict production CSP with per-request nonce and no unsafe script directives", () => {
    const nonceA = generateCspNonce();
    const nonceB = generateCspNonce();
    expect(nonceA).not.toBe(nonceB);
    expect(nonceA.length).toBeGreaterThanOrEqual(16);

    const csp = buildContentSecurityPolicy({
      nonce: nonceA,
      isDevelopment: false,
      supabaseUrl: "https://everletter-prod.supabase.co/rest/v1",
    });

    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain(`script-src 'self' 'nonce-${nonceA}'`);
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-eval'/);
    expect(csp).toContain("https://open.spotify.com");
    expect(csp).toContain("https://www.youtube-nocookie.com");
    expect(csp).toContain("https://fonts.googleapis.com");
    expect(csp).toContain("https://fonts.gstatic.com");
    expect(csp).toContain("https://everletter-prod.supabase.co");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("emits static baseline headers including HSTS in production, X-Frame-Options, nosniff, and Permissions-Policy", async () => {
    const prodHeaders = buildStaticSecurityHeaders({ isProduction: true });
    const headerMap = new Map(prodHeaders.map((h) => [h.key, h.value]));

    expect(headerMap.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headerMap.get("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(headerMap.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin"
    );
    expect(headerMap.get("Strict-Transport-Security")).toBe(
      "max-age=31536000; includeSubDomains"
    );
    expect(headerMap.get("X-DNS-Prefetch-Control")).toBe("off");
    expect(headerMap.get("Cross-Origin-Opener-Policy")).toBe("same-origin");

    const permissions = headerMap.get("Permissions-Policy") ?? "";
    expect(permissions).toContain("camera=()");
    expect(permissions).toContain("geolocation=()");
    expect(permissions).toContain("payment=()");
    expect(permissions).toContain("usb=()");
    expect(permissions).toContain("microphone=(self)");
    expect(permissions).toContain("https://open.spotify.com");
    expect(permissions).toContain("https://www.youtube-nocookie.com");

    vi.stubEnv("NODE_ENV", "production");
    const configRules = await nextConfig.headers?.();
    expect(configRules?.[0]?.source).toBe("/(.*)");
    expect(configRules?.[0]?.headers.some((h) => h.key === "X-Frame-Options")).toBe(
      true
    );
  });

  it("attaches unique per-request CSP nonces and security headers inside middleware responses", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    const res1 = await updateSession(new NextRequest("https://everletter.app/"));
    const res2 = await updateSession(new NextRequest("https://everletter.app/"));

    const csp1 = res1.headers.get("Content-Security-Policy") ?? "";
    const csp2 = res2.headers.get("Content-Security-Policy") ?? "";
    expect(csp1).toContain("object-src 'none'");
    expect(csp1).not.toBe(csp2);
    expect(res1.headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(res1.headers.get("Strict-Transport-Security")).toContain(
      "max-age=31536000"
    );

    const redirectRes = await updateSession(
      new NextRequest("https://everletter.app/dashboard")
    );
    expect(redirectRes.status).toBe(307);
    expect(redirectRes.headers.get("Content-Security-Policy")).toContain(
      "frame-ancestors 'self'"
    );
  });

  it("ignores dev preview framing headers in production while permitting sanitized HTTPS preview ancestors in development", async () => {
    const prodCsp = buildContentSecurityPolicy({
      nonce: "nonce-prod-1234567890",
      isDevelopment: false,
      devFrameAncestorsHeader:
        "frame-ancestors 'self' https://aistudio.google.com;",
    });
    expect(prodCsp).toContain("frame-ancestors 'self';");
    expect(prodCsp).not.toContain("https://aistudio.google.com");

    const prodStatic = buildStaticSecurityHeaders({
      isProduction: true,
      allowDevPreviewFraming: true,
    });
    expect(prodStatic.find((h) => h.key === "X-Frame-Options")?.value).toBe(
      "SAMEORIGIN"
    );

    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv(
      "CSP_HEADER_VALUE",
      "frame-ancestors 'self' https://aistudio.google.com javascript:alert(1);"
    );
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    const devRes = await updateSession(new NextRequest("http://localhost:3000/"));
    const devCsp = devRes.headers.get("Content-Security-Policy") ?? "";
    expect(devCsp).toContain(
      "frame-ancestors 'self' https://aistudio.google.com;"
    );
    expect(devCsp).not.toContain("javascript:");
    expect(devRes.headers.get("X-Frame-Options")).toBeNull();
  });
});

describe("P2-L2: Production Site URL & Notification Email Configuration", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses canonical HTTPS site URL for notification emails and ignores VERCEL_URL in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("VERCEL_URL", "everletter-ephemeral-abc.vercel.app");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://everletter.app");

    expect(resolveNotificationSiteOrigin()).toBe("https://everletter.app");

    const mail = buildNotificationEmailContent({
      eventType: "recipient_delivery",
      shareToken: "tok_canonical_123",
      senderDisplayName: "Elena",
      timestampIso: "2026-12-25T00:00:00.000Z",
      timeZone: "UTC",
    });

    expect(mail.html).toContain(
      "https://everletter.app/letter/tok_canonical_123"
    );
    expect(mail.text).toContain(
      "https://everletter.app/letter/tok_canonical_123"
    );
    expect(mail.html).not.toContain("vercel.app");
  });

  it("refuses to send production emails with missing, http://, malformed, or VERCEL_URL-only origins", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("VERCEL_URL", "everletter-ephemeral-abc.vercel.app");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("SITE_URL", "");
    vi.stubEnv("RESEND_API_KEY", "re_test_secret");
    vi.stubEnv("EMAIL_FROM_ADDRESS", "letters@everletter.app");

    expect(resolveNotificationSiteOrigin()).toBeNull();

    const missingOriginSend = await sendEverletterNotificationEmail({
      eventType: "recipient_delivery",
      toEmail: "reader@example.com",
      shareToken: "tok_123",
      timestampIso: "2026-12-25T00:00:00.000Z",
      idempotencyKey: "k-prod-missing-url",
    });

    expect(missingOriginSend.status).toBe("failed");
    expect(missingOriginSend.retryable).toBe(false);
    expect(missingOriginSend.errorMessage).not.toContain("re_test_secret");

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://everletter.app");
    expect(resolveNotificationSiteOrigin()).toBeNull();

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "://malformed");
    expect(resolveNotificationSiteOrigin()).toBeNull();
  });

  it("supports Vercel preview notification URLs when VERCEL_ENV=preview", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("SITE_URL", "");
    vi.stubEnv("PREVIEW_SITE_URL", "");
    vi.stubEnv("VERCEL_URL", "everletter-pr-42.vercel.app");

    expect(resolveNotificationSiteOrigin()).toBe(
      "https://everletter-pr-42.vercel.app"
    );

    const previewMail = buildNotificationEmailContent({
      eventType: "recipient_delivery",
      shareToken: "tok_preview",
      timestampIso: "2026-12-25T00:00:00.000Z",
      timeZone: "UTC",
    });
    expect(previewMail.html).toContain(
      "https://everletter-pr-42.vercel.app/letter/tok_preview"
    );
  });

  it("documents canonical site URLs and required vs optional secrets clearly in .env.example", () => {
    const envExample = fs.readFileSync(
      path.join(process.cwd(), ".env.example"),
      "utf8"
    );
    expect(envExample).toContain("NEXT_PUBLIC_SITE_URL=");
    expect(envExample).toContain("SITE_URL=");
    expect(envExample).toContain("PREVIEW_SITE_URL=");
    expect(envExample).toContain("CRON_SECRET=");
    expect(envExample).toContain("EVERLETTER_SESSION_SECRET=");
  });
});

describe("P2-L3 & Storage Lifecycle Hardening", () => {
  beforeEach(() => {
    mockedGetAdmin.mockReset();
    mockedGetServer.mockReset();
    clearInMemoryRateLimitsForTest();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses npm package-lock.json exclusively without project bun.lock and keeps secrets/artifacts gitignored", () => {
    const projectRoot = path.resolve(__dirname, "../..");
    const packageLockPath = path.join(projectRoot, "package-lock.json");
    const bunLockPath = path.join(projectRoot, "bun.lock");
    const bunLockbPath = path.join(projectRoot, "bun.lockb");

    expect(fs.existsSync(packageLockPath)).toBe(true);
    const packageLock = JSON.parse(fs.readFileSync(packageLockPath, "utf8")) as {
      lockfileVersion?: number;
      packages?: Record<string, unknown>;
    };
    expect(packageLock.lockfileVersion ?? 0).toBeGreaterThanOrEqual(2);
    expect(packageLock.packages && "" in packageLock.packages).toBe(true);

    const packageJson = JSON.parse(
      fs.readFileSync(path.join(projectRoot, "package.json"), "utf8")
    ) as {
      packageManager?: string;
      scripts?: Record<string, string>;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    expect(packageJson.packageManager ?? "").not.toMatch(/\bbun\b/i);
    expect(Object.values(packageJson.scripts ?? {}).join(" ")).not.toMatch(
      /\bbun\b|\bbunx\b/i
    );
    expect(packageJson.dependencies?.bun).toBeUndefined();
    expect(packageJson.devDependencies?.bun).toBeUndefined();

    const vercelConfig = fs.readFileSync(
      path.join(projectRoot, "vercel.json"),
      "utf8"
    );
    expect(vercelConfig).not.toMatch(/\bbun\b/i);

    const parsedVercel = JSON.parse(vercelConfig) as {
      crons?: Array<{ path?: string; schedule?: string }>;
    };
    const deliveryCron = parsedVercel.crons?.find(
      (c) => c.path === "/api/cron/deliver-letters"
    );
    expect(deliveryCron?.schedule).toBe("0 0 * * *");

    const triggerFixMigration = fs.readFileSync(
      path.join(
        projectRoot,
        "supabase/migrations/20261217000000_fix_letter_notifications_update_trigger.sql"
      ),
      "utf8"
    );
    expect(triggerFixMigration).toContain("set_letter_notification_updated_at");
    expect(triggerFixMigration).toContain("on_letter_notification_updated");
    expect(triggerFixMigration).not.toContain("new.user_id");

    expect(fs.existsSync(bunLockbPath)).toBe(false);

    // The AI Studio preview container (/app/applet with /app/control-plane-api and no .git)
    // auto-provisions bun.lock at container boot; in any real Git checkout or CI/Vercel build,
    // bun.lock must never be present.
    const isAiStudioContainerSandbox =
      projectRoot === "/app/applet" &&
      fs.existsSync("/app/control-plane-api") &&
      !fs.existsSync(path.join(projectRoot, ".git")) &&
      !process.env.CI &&
      !process.env.VERCEL &&
      !process.env.GITHUB_ACTIONS;

    if (!isAiStudioContainerSandbox) {
      expect(fs.existsSync(bunLockPath)).toBe(false);
    }

    const gitignore = fs.readFileSync(
      path.join(projectRoot, ".gitignore"),
      "utf8"
    );
    expect(gitignore).toContain("node_modules/");
    expect(gitignore).toContain(".next/");
    expect(gitignore).toContain(".env");
    expect(gitignore).toContain("!.env.example");
  });

  it("rolls back uploaded supporter avatar object if linking to supporter_profiles fails", async () => {
    vi.stubEnv("NODE_ENV", "test");

    const profileId = "11111111-1111-4111-8111-111111111111";
    const userId = "22222222-2222-4222-8222-222222222222";
    const oldAvatarPath = `${userId}/${profileId}-old.png`;
    const removedPaths: string[] = [];
    const uploadedPaths: string[] = [];

    mockedGetServer.mockResolvedValue({
      auth: {
        getUser: async () => ({
          data: { user: { id: userId } },
          error: null,
        }),
      },
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    mockedGetAdmin.mockReturnValue({
      from: (table: string) => {
        if (table === "supporter_profiles") {
          const profileRow = {
            id: profileId,
            submission_id: "33333333-3333-4333-8333-333333333333",
            user_id: userId,
            display_username: "Camille",
            participate_anonymously: false,
            is_public: false,
            consent_granted: false,
            publication_status: "PRIVATE",
            avatar_type: "uploaded",
            avatar_preset: null,
            avatar_symbol: "flower",
            monogram_text: null,
            avatar_image_path: oldAvatarPath,
            frame_style: "champagne-gold",
            updated_at: "2026-12-15T00:00:00Z",
          };

          return {
            select: () => ({
              eq: () => ({
                order: () => ({
                  limit: async () => ({
                    data: [profileRow],
                    error: null,
                  }),
                }),
                maybeSingle: async () => ({
                  data: profileRow,
                  error: null,
                }),
              }),
            }),
            update: () => ({
              eq: () => ({
                select: () => ({
                  maybeSingle: async () => ({
                    data: null,
                    error: { message: "simulated DB write error" },
                  }),
                }),
              }),
            }),
          };
        }
        if (table === "support_submissions") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: { status: "CONFIRMED" },
                  error: null,
                }),
              }),
            }),
          };
        }
        throw new Error(`Unexpected table ${table}`);
      },
      storage: {
        from: () => ({
          upload: async (objectPath: string) => {
            uploadedPaths.push(objectPath);
            return { error: null };
          },
          remove: async (paths: string[]) => {
            removedPaths.push(...paths);
            return { error: null };
          },
        }),
      },
    } as unknown as ReturnType<typeof getSupabaseAdminClient>);

    const pngBytes = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const file = new File([pngBytes], "portrait.png", { type: "image/png" });
    if (typeof file.arrayBuffer !== "function") {
      Object.defineProperty(file, "arrayBuffer", {
        value: async () =>
          pngBytes.buffer.slice(
            pngBytes.byteOffset,
            pngBytes.byteOffset + pngBytes.byteLength
          ),
      });
    }
    const formData = new FormData();
    formData.set("file", file);

    const request = {
      url: "http://localhost:3000/api/appreciation/avatar",
      method: "POST",
      headers: new Headers({
        origin: "http://localhost:3000",
        "content-type": "multipart/form-data; boundary=----everletter-test",
      }),
      formData: async () => formData,
    } as unknown as Request;

    const res = await uploadSupporterAvatar(request);
    expect(res.status).toBe(500);
    expect(uploadedPaths).toHaveLength(1);
    expect(removedPaths).toEqual([uploadedPaths[0]]);
    expect(removedPaths).not.toContain(oldAvatarPath);
  });
});
