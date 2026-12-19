import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as getAppreciationPortraits } from "@/app/api/appreciation/route";
import { GET as getAvatarById } from "@/app/api/appreciation/avatar/[id]/route";
import { POST as uploadAvatar } from "@/app/api/appreciation/avatar/route";
import { POST as createInvite } from "@/app/api/appreciation/invite/route";
import { PATCH as patchOwnProfile } from "@/app/api/appreciation/profile/route";
import { POST as withdrawParticipation } from "@/app/api/appreciation/withdraw/route";
import { GET as deliverLettersCron, POST as deliverLettersCronPost } from "@/app/api/cron/deliver-letters/route";
import { POST as recordInteraction } from "@/app/api/letters/interactions/route";
import { GET as getLetterMedia } from "@/app/api/letters/media/[id]/route";
import { POST as uploadLetterMedia } from "@/app/api/letters/media/route";
import {
  DELETE as deleteLetter,
  PATCH as patchLetter,
  POST as createLetter,
} from "@/app/api/letters/route";
import { POST as unlockLetter } from "@/app/api/letters/unlock/route";
import { GET as getSupportGarden } from "@/app/api/support/garden/route";
import { POST as submitSupport } from "@/app/api/support/route";
import { PATCH as verifySupportSubmission } from "@/app/api/support/verify/route";
import {
  DELETE as deleteTemplate,
  POST as createTemplate,
} from "@/app/api/templates/route";
import { GET as authCallback } from "@/app/auth/callback/route";
import {
  resolveTrustedSiteOrigin,
  sanitizeAuthRedirectPath,
} from "@/lib/auth/redirects";
import { resolveLetterByToken } from "@/lib/letters/access";
import {
  buildSafeDeliveryAuditRecord,
  dispatchImmediateDeliveryNotifications,
  processDueScheduledLetters,
  recordFirstOpenAndNotifySender,
  sanitizeSafeDeliveryError,
} from "@/lib/letters/delivery";
import {
  sanitizeGuidedLetterPayload,
  validateBeforeSending,
} from "@/lib/letters/drafts";
import {
  getLetterMediaLimits,
  isOwnedLetterMediaStoragePath,
  isSafeSignedStorageUrl,
  validateLetterMediaUpload,
} from "@/lib/letters/media";
import {
  createUnlockCookieValue,
  getUnlockCookieName,
  getUnlockCookieScopedPaths,
  hasConfiguredUnlockSigningSecret,
  UNLOCK_COOKIE_TTL_SECONDS,
  verifyUnlockCookieValue,
} from "@/lib/letters/passcode";
import { verifySameOriginAndJsonRequest } from "@/lib/security/csrf";
import { clearInMemoryRateLimitsForTest } from "@/lib/security/rate-limit";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  isOwnedSupporterAvatarPath,
  isSameOriginRequest,
} from "@/lib/support/appreciation-server";
import { sanitizeAppreciationProfilePatch } from "@/lib/support/appreciation-types";
import { getPublicGardenSupporters } from "@/lib/support/garden";

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdminClient: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: () => undefined,
  })),
}));

const mockedGetServer = vi.mocked(getSupabaseServerClient);
const mockedGetAdmin = vi.mocked(getSupabaseAdminClient);

function makeScryptHash(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

function validPngBytes(): Uint8Array {
  return new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    0x49, 0x48, 0x44, 0x52,
  ]);
}

describe("EVERLETTER security baseline controls (verified passing)", () => {
  beforeEach(() => {
    mockedGetServer.mockReset();
    mockedGetAdmin.mockReset();
    clearInMemoryRateLimitsForTest();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it("blocks open-redirect payloads and enforces HTTPS origins in production", () => {
    expect(sanitizeAuthRedirectPath("//evil.example")).toBe("/dashboard");
    expect(sanitizeAuthRedirectPath("/\\evil.example")).toBe("/dashboard");
    expect(sanitizeAuthRedirectPath("https://evil.example/dashboard")).toBe(
      "/dashboard"
    );
    expect(sanitizeAuthRedirectPath("/admin/users")).toBe("/dashboard");
    expect(sanitizeAuthRedirectPath("/dashboard?tab=letters")).toBe(
      "/dashboard?tab=letters"
    );

    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://everletter.example");
    expect(
      resolveTrustedSiteOrigin("https://everletter.example/auth/callback")
    ).toBeNull();

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://everletter.example");
    expect(
      resolveTrustedSiteOrigin("https://everletter.example/auth/callback")
    ).toBe("https://everletter.example");
  });

  it("rejects unauthorized or unconfigured scheduled-delivery cron calls", async () => {
    vi.stubEnv("CRON_SECRET", "");
    const unconfigured = await deliverLettersCron(
      new Request("https://everletter.example/api/cron/deliver-letters")
    );
    expect(unconfigured.status).toBe(503);

    vi.stubEnv("CRON_SECRET", "super-secret-cron-token");
    const unauthorized = await deliverLettersCron(
      new Request("https://everletter.example/api/cron/deliver-letters", {
        headers: { authorization: "Bearer wrong-token" },
      })
    );
    expect(unauthorized.status).toBe(401);
  });

  it("rejects disguised SVG and executable payloads during media signature inspection", () => {
    const svgBytes = new TextEncoder().encode(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
    );
    const exeBytes = new Uint8Array([
      0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00,
      0xff, 0xff, 0x00, 0x00,
    ]);

    const svgResult = validateLetterMediaUpload({
      bytes: svgBytes,
      kind: "photo",
      declaredMime: "image/png",
      filename: "innocent.png",
    });
    expect(svgResult.valid).toBe(false);

    const exeResult = validateLetterMediaUpload({
      bytes: exeBytes,
      kind: "video",
      declaredMime: "video/mp4",
      filename: "clip.mp4",
    });
    expect(exeResult.valid).toBe(false);
  });

  it("seals private letter content for scheduled, cancelled, and expired tokens", async () => {
    const baseRow = {
      id: "letter-sealed-1",
      share_token: "sealed-token-123",
      occasion: "Anniversary",
      sender_display_name: "Sender",
      recipient_salutation: "Dear Friend,",
      closing_line: "Always,",
      body: "Secret body content that must stay sealed",
      paper_tone: "ivory",
      photos: [],
      media_items: [],
      allow_media_downloads: false,
      music_provider: null,
      music_url: null,
      theme_config: {},
      interactive_elements: [],
      track_interactions: false,
      status: "sent",
      delivery_status: "scheduled",
      scheduled_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      expires_at: null,
      password_hash: null,
    };

    for (const variant of [
      { delivery_status: "scheduled" },
      { delivery_status: "cancelled", scheduled_at: null },
      {
        delivery_status: "delivered",
        scheduled_at: null,
        expires_at: new Date(Date.now() - 60 * 1000).toISOString(),
      },
    ]) {
      mockedGetAdmin.mockReturnValue({
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { ...baseRow, ...variant },
                error: null,
              }),
            }),
          }),
        }),
      } as unknown as ReturnType<typeof getSupabaseAdminClient>);

      const access = await resolveLetterByToken("sealed-token-123");
      expect(access.status).toBe("unavailable");
      expect("letter" in access).toBe(false);
    }
  });
});

describe("P0-H1: Withdrawn Garden consent & authoritative public listings", () => {
  beforeEach(() => {
    mockedGetServer.mockReset();
    mockedGetAdmin.mockReset();
    clearInMemoryRateLimitsForTest();
    vi.unstubAllEnvs();
  });

  it("reads public Garden listings strictly from appreciation_garden_public and removes withdrawn supporters immediately while preserving historical records", async () => {
    const submissionId = "11111111-1111-4111-8111-111111111111";
    const profileId = "22222222-2222-4222-8222-222222222222";
    const userId = "33333333-3333-4333-8333-333333333333";

    const submissions = [
      {
        id: submissionId,
        status: "CONFIRMED",
        show_in_garden: true,
        garden_display_name: "Camille R.",
        amount_php: null,
        supporter_note: "Warm thanks",
        verified_at: "2026-12-10T00:00:00Z",
      },
    ];
    const profiles = [
      {
        id: profileId,
        submission_id: submissionId,
        user_id: userId,
        manage_token_hash: null,
        display_username: "Camille R.",
        participate_anonymously: false,
        is_public: true,
        consent_granted: true,
        publication_status: "APPROVED",
        avatar_type: "symbolic",
        avatar_preset: null,
        avatar_symbol: "flower",
        monogram_text: null,
        avatar_image_path: null,
        frame_style: "champagne-gold",
        updated_at: "2026-12-10T00:00:00Z",
      },
    ];
    // Simulate a legacy unsynced garden_entries row that still has Camille R.
    let legacyGardenEntries = [
      {
        id: submissionId,
        display_name: "Camille R.",
        verified_at: "2026-12-10T00:00:00Z",
      },
    ];
    let appreciationGardenPublic = [
      {
        id: profileId,
        display_name: "Camille R.",
        verified_at: "2026-12-10T00:00:00Z",
      },
    ];

    const queriedPublicTables: string[] = [];

    mockedGetServer.mockResolvedValue({
      auth: {
        getUser: async () => ({ data: { user: { id: userId } }, error: null }),
      },
      from: (table: string) => {
        queriedPublicTables.push(table);
        if (table === "appreciation_garden_public") {
          return {
            select: () => ({
              order: () => ({
                limit: async () => ({
                  data: appreciationGardenPublic,
                  error: null,
                }),
              }),
            }),
          };
        }
        if (table === "garden_entries") {
          return {
            select: () => ({
              order: () => ({
                limit: async () => ({
                  data: legacyGardenEntries,
                  error: null,
                }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        };
      },
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    mockedGetAdmin.mockReturnValue({
      from: (table: string) => {
        if (table === "supporter_profiles") {
          return {
            select: () => ({
              eq: (_col: string, val: string) => ({
                order: () => ({
                  limit: async () => ({
                    data: profiles.filter((p) => p.user_id === val),
                    error: null,
                  }),
                }),
              }),
            }),
            update: (patch: Record<string, unknown>) => ({
              eq: (_col: string, val: string) => ({
                select: () => ({
                  maybeSingle: async () => {
                    const idx = profiles.findIndex((p) => p.id === val);
                    if (idx < 0) return { data: null, error: null };
                    profiles[idx] = { ...profiles[idx], ...patch } as typeof profiles[number];
                    if (
                      profiles[idx].is_public === false ||
                      profiles[idx].consent_granted === false ||
                      profiles[idx].publication_status !== "APPROVED"
                    ) {
                      appreciationGardenPublic = appreciationGardenPublic.filter(
                        (entry) => entry.id !== val
                      );
                    }
                    return { data: profiles[idx], error: null };
                  },
                }),
              }),
            }),
          };
        }
        if (table === "support_submissions") {
          return {
            select: () => ({
              eq: (_col: string, val: string) => ({
                maybeSingle: async () => ({
                  data: submissions.find((s) => s.id === val) ?? null,
                  error: null,
                }),
              }),
            }),
            update: (patch: Record<string, unknown>) => ({
              eq: async (_col: string, val: string) => {
                const idx = submissions.findIndex((s) => s.id === val);
                if (idx >= 0) {
                  submissions[idx] = { ...submissions[idx], ...patch } as typeof submissions[number];
                }
                return { error: null };
              },
            }),
          };
        }
        if (table === "garden_entries") {
          return {
            delete: () => ({
              eq: async (_col: string, val: string) => {
                legacyGardenEntries = legacyGardenEntries.filter((e) => e.id !== val);
                return { error: null };
              },
            }),
          };
        }
        if (table === "appreciation_garden_public") {
          return {
            delete: () => ({
              eq: async (_col: string, val: string) => {
                appreciationGardenPublic = appreciationGardenPublic.filter((e) => e.id !== val);
                return { error: null };
              },
            }),
          };
        }
        throw new Error(`Unexpected table ${table}`);
      },
    } as unknown as ReturnType<typeof getSupabaseAdminClient>);

    // Before withdrawal: homepage helper and public API show Camille R.
    expect(await getPublicGardenSupporters()).toHaveLength(1);
    const beforeApi = await getSupportGarden();
    expect(((await beforeApi.json()) as { entries: unknown[] }).entries).toHaveLength(1);

    // Withdraw consent
    const withdrawRes = await withdrawParticipation(
      new Request("http://localhost:3000/api/appreciation/withdraw", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({}),
      })
    );
    expect(withdrawRes.status).toBe(200);

    // After withdrawal: homepage helper and /api/support/garden immediately show empty
    expect(await getPublicGardenSupporters()).toEqual([]);
    const afterApi = await getSupportGarden();
    expect(((await afterApi.json()) as { entries: unknown[] }).entries).toEqual([]);
    expect(queriedPublicTables.every((t) => t === "appreciation_garden_public")).toBe(true);

    // Legacy garden_entries row & submission show_in_garden cleared atomically,
    // while private historical support submission & supporter profile remain intact
    expect(legacyGardenEntries).toHaveLength(0);
    expect(submissions[0]).toMatchObject({
      id: submissionId,
      status: "CONFIRMED",
      supporter_note: "Warm thanks",
      show_in_garden: false,
    });
    expect(profiles[0]).toMatchObject({
      id: profileId,
      user_id: userId,
      is_public: false,
      consent_granted: false,
      publication_status: "WITHDRAWN",
    });

    // Attempting to re-publish without fresh explicit consent is rejected
    expect(
      sanitizeAppreciationProfilePatch({
        displayUsername: "Camille R.",
        isPublic: true,
        consentGranted: false,
        avatarType: "symbolic",
        avatarSymbol: "flower",
        frameStyle: "champagne-gold",
      }).valid
    ).toBe(false);

    const republishAttempt = await patchOwnProfile(
      new Request("http://localhost:3000/api/appreciation/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          displayUsername: "Camille R.",
          isPublic: true,
          consentGranted: false,
          avatarType: "symbolic",
          avatarSymbol: "flower",
          frameStyle: "champagne-gold",
        }),
      })
    );
    expect(republishAttempt.status).toBe(400);
  });
});

describe("P0-H2: Private avatar storage path protection", () => {
  beforeEach(() => {
    mockedGetServer.mockReset();
    mockedGetAdmin.mockReset();
    clearInMemoryRateLimitsForTest();
    vi.unstubAllEnvs();
  });

  it("enforces database-level privilege revocation and ownership trigger in P0 migration", () => {
    const migrationSql = fs.readFileSync(
      path.join(
        process.cwd(),
        "supabase/migrations/20261216000000_p0_security_remediation.sql"
      ),
      "utf8"
    );

    expect(migrationSql).toMatch(
      /revoke\s+update\s*\(\s*avatar_image_path\s*,\s*avatar_type\s*\)\s*on\s+public\.supporter_profiles\s+from\s+authenticated/i
    );
    expect(migrationSql).toMatch(/create\s+trigger\s+on_supporter_profile_protect_avatar/i);
    expect(migrationSql).toMatch(/jwt_role\s*=\s*'authenticated'/i);
  });

  it("blocks cross-user avatar path substitution and traversal in GET /api/appreciation/avatar/[id] while permitting owned avatars", async () => {
    const ownProfileId = "11111111-1111-4111-8111-111111111111";
    const ownUserId = "22222222-2222-4222-8222-222222222222";
    const victimProfileId = "33333333-3333-4333-8333-333333333333";
    const victimUserId = "44444444-4444-4444-8444-444444444444";
    const fileUuid = "55555555-5555-4555-8555-555555555555";

    const ownedPath = `${ownUserId}/${ownProfileId}-${fileUuid}.png`;
    const victimPath = `${victimUserId}/${victimProfileId}-${fileUuid}.png`;

    expect(
      isOwnedSupporterAvatarPath({
        path: ownedPath,
        profileId: ownProfileId,
        userId: ownUserId,
      })
    ).toBe(true);
    expect(
      isOwnedSupporterAvatarPath({
        path: victimPath,
        profileId: ownProfileId,
        userId: ownUserId,
      })
    ).toBe(false);
    expect(
      isOwnedSupporterAvatarPath({
        path: `../${victimUserId}/${victimProfileId}-${fileUuid}.png`,
        profileId: ownProfileId,
        userId: ownUserId,
      })
    ).toBe(false);

    const png = validPngBytes();
    const downloadSpy = vi.fn().mockResolvedValue({
      data: new Blob([png.buffer as ArrayBuffer], { type: "image/png" }),
      error: null,
    });

    let activeAvatarPath = victimPath;

    mockedGetServer.mockResolvedValue({
      auth: {
        getUser: async () => ({
          data: { user: { id: ownUserId } },
          error: null,
        }),
      },
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    mockedGetAdmin.mockReturnValue({
      from: (table: string) => {
        if (table === "supporter_profiles") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: {
                    id: ownProfileId,
                    submission_id: "66666666-6666-4666-8666-666666666666",
                    user_id: ownUserId,
                    manage_token_hash: null,
                    participate_anonymously: false,
                    is_public: true,
                    consent_granted: true,
                    publication_status: "APPROVED",
                    avatar_type: "uploaded",
                    avatar_image_path: activeAvatarPath,
                  },
                  error: null,
                }),
              }),
            }),
          };
        }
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
      },
      storage: {
        from: () => ({
          download: downloadSpy,
        }),
      },
    } as unknown as ReturnType<typeof getSupabaseAdminClient>);

    // Cross-user path substitution is rejected with 403 and NEVER downloads from Storage
    const tamperedRes = await getAvatarById(
      new Request(`http://localhost:3000/api/appreciation/avatar/${ownProfileId}`),
      { params: Promise.resolve({ id: ownProfileId }) }
    );
    expect(tamperedRes.status).toBe(403);
    expect(downloadSpy).not.toHaveBeenCalled();

    // Legitimate owned path succeeds cleanly
    activeAvatarPath = ownedPath;
    const validRes = await getAvatarById(
      new Request(`http://localhost:3000/api/appreciation/avatar/${ownProfileId}`),
      { params: Promise.resolve({ id: ownProfileId }) }
    );
    expect(validRes.status).toBe(200);
    expect(validRes.headers.get("content-type")).toBe("image/png");
    expect(downloadSpy).toHaveBeenCalledWith(ownedPath);
  });
});

describe("P0-H3: Distributed rate limiting, anti-spam submissionKey, & 8-char passcode minimum", () => {
  beforeEach(() => {
    mockedGetServer.mockReset();
    mockedGetAdmin.mockReset();
    clearInMemoryRateLimitsForTest();
    vi.unstubAllEnvs();
  });

  it("throttles repeated unlock attempts across independent instances via DB RPC without leaking token existence", async () => {
    // Shared DB state simulating multiple stateless serverless instances
    const sharedDbRateStore = new Map<string, { count: number; expiresAt: number }>();

    const makeRpcClient = (existingLetter: boolean) => ({
      rpc: vi.fn(
        async (
          fnName: string,
          args: { p_bucket_key: string; p_limit: number; p_window_seconds: number }
        ) => {
          expect(fnName).toBe("consume_rate_limit");
          const now = Date.now();
          const current = sharedDbRateStore.get(args.p_bucket_key);
          const count =
            !current || current.expiresAt <= now ? 1 : current.count + 1;
          const expiresAt =
            !current || current.expiresAt <= now
              ? now + args.p_window_seconds * 1000
              : current.expiresAt;
          sharedDbRateStore.set(args.p_bucket_key, { count, expiresAt });
          return {
            data: [
              {
                allowed: count <= args.p_limit,
                remaining: Math.max(args.p_limit - count, 0),
                retry_after_seconds: Math.max(
                  Math.ceil((expiresAt - now) / 1000),
                  1
                ),
              },
            ],
            error: null,
          };
        }
      ),
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: existingLetter
                ? {
                    id: "letter-brute-1",
                    status: "sent",
                    delivery_status: "delivered",
                    scheduled_at: null,
                    expires_at: null,
                    password_hash: makeScryptHash("Legacy2026"),
                  }
                : null,
              error: null,
            }),
          }),
        }),
      }),
    });

    // Instance 1 handles first 3 guesses, Instance 2 (after clearing local memory!) handles next 3 guesses
    for (let i = 0; i < 6; i += 1) {
      clearInMemoryRateLimitsForTest();
      mockedGetAdmin.mockReturnValue(
        makeRpcClient(true) as unknown as ReturnType<typeof getSupabaseAdminClient>
      );

      const res = await unlockLetter(
        new Request("http://localhost:3000/api/letters/unlock", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            origin: "http://localhost:3000",
            "x-forwarded-for": "203.0.113.77",
          },
          body: JSON.stringify({
            shareToken: "sharedTokenAlpha99",
            passcode: `WrongPass-${i}`,
          }),
        })
      );

      if (i < 5) {
        expect(res.status).toBe(401);
      } else {
        expect(res.status).toBe(429);
        expect(Number(res.headers.get("retry-after"))).toBeGreaterThanOrEqual(1);
        const body429Valid = (await res.json()) as { error: string };

        // A non-existent token from a different IP hits the exact same 429 shape & message after 5 tries (no oracle)
        for (let j = 0; j < 6; j += 1) {
          clearInMemoryRateLimitsForTest();
          mockedGetAdmin.mockReturnValue(
            makeRpcClient(false) as unknown as ReturnType<typeof getSupabaseAdminClient>
          );
          const missingRes = await unlockLetter(
            new Request("http://localhost:3000/api/letters/unlock", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                origin: "http://localhost:3000",
                "x-forwarded-for": "198.51.100.88",
              },
              body: JSON.stringify({
                shareToken: "nonExistentToken99",
                passcode: `WrongPass-${j}`,
              }),
            })
          );
          if (j < 5) {
            expect(missingRes.status).toBe(404);
          } else {
            expect(missingRes.status).toBe(429);
            const body429Missing = (await missingRes.json()) as { error: string };
            expect(body429Missing).toEqual(body429Valid);
          }
        }
      }
    }
  });

  it("requires submissionKey and throttles repeated POST /api/support requests with 429 Retry-After", async () => {
    const insertSpy = vi.fn().mockResolvedValue({ error: null });
    mockedGetServer.mockResolvedValue({
      from: () => ({ insert: insertSpy }),
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const missingKeyRes = await submitSupport(
      new Request("http://localhost:3000/api/support", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
          "x-forwarded-for": "203.0.113.10",
        },
        body: JSON.stringify({ note: "spam" }),
      })
    );
    expect(missingKeyRes.status).toBe(400);
    expect(insertSpy).not.toHaveBeenCalled();

    const statuses: number[] = [];
    let retryAfter: string | null = null;
    for (let i = 0; i < 6; i += 1) {
      const res = await submitSupport(
        new Request("http://localhost:3000/api/support", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            origin: "http://localhost:3000",
            "x-forwarded-for": "203.0.113.10",
          },
          body: JSON.stringify({
            submissionKey: `11111111-1111-4111-8111-11111111111${i}`,
          }),
        })
      );
      statuses.push(res.status);
      if (res.status === 429) {
        retryAfter = res.headers.get("retry-after");
      }
    }

    expect(statuses.slice(0, 5)).toEqual([201, 201, 201, 201, 201]);
    expect(statuses[5]).toBe(429);
    expect(Number(retryAfter)).toBeGreaterThanOrEqual(1);
  });

  it("throttles repeated POST /api/letters/interactions bursts with 429 Retry-After", async () => {
    const rpcSpy = vi.fn().mockResolvedValue({ data: true, error: null });
    mockedGetServer.mockResolvedValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: {
                id: "letter-uuid-3",
                track_interactions: true,
                scheduled_at: null,
                expires_at: null,
                password_hash: null,
              },
              error: null,
            }),
          }),
        }),
      }),
      rpc: rpcSpy,
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    let throttledStatus = 0;
    let throttledRetryAfter: string | null = null;
    for (let i = 0; i < 31; i += 1) {
      const res = await recordInteraction(
        new Request("http://localhost:3000/api/letters/interactions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            origin: "http://localhost:3000",
            "x-forwarded-for": "203.0.113.55",
          },
          body: JSON.stringify({
            shareToken: "floodTargetToken99",
            elementId: "flower-1",
            elementType: "blooming_flower",
            interactionKind: "flower_bloomed",
          }),
        })
      );
      if (i < 30) {
        expect(res.status).toBe(201);
      } else {
        throttledStatus = res.status;
        throttledRetryAfter = res.headers.get("retry-after");
      }
    }

    expect(throttledStatus).toBe(429);
    expect(Number(throttledRetryAfter)).toBeGreaterThanOrEqual(1);
  });

  it("requires 8+ chars for new passcodes while keeping legacy stored passcodes unlockable", async () => {
    expect(
      validateBeforeSending({
        occasionSlug: "romantic-love",
        recipientName: "Elena",
        recipient: "Dear Elena,",
        sender: "Julian",
        body: "Written from the heart.",
        letterPassword: "1234567",
      })
    ).toContain("Optional passcode must be 8 to 64 characters.");

    expect(
      sanitizeGuidedLetterPayload({
        action: "save_draft",
        clientDraftKey: "11111111-1111-4111-8111-111111111111",
        letterPassword: "short7",
      }).valid
    ).toBe(false);

    // Existing legacy 4-char passcode already hashed in DB must still unlock cleanly
    const legacyHash = makeScryptHash("rose");
    mockedGetAdmin.mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: {
                id: "letter-legacy-pwd",
                status: "sent",
                delivery_status: "delivered",
                scheduled_at: null,
                expires_at: null,
                password_hash: legacyHash,
              },
              error: null,
            }),
          }),
        }),
      }),
    } as unknown as ReturnType<typeof getSupabaseAdminClient>);

    const unlockLegacyRes = await unlockLetter(
      new Request("http://localhost:3000/api/letters/unlock", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          shareToken: "legacyPassToken123",
          passcode: "rose",
        }),
      })
    );
    expect(unlockLegacyRes.status).toBe(200);
  });
});

describe("P0-H4: Strict CSRF, Fetch-Metadata, Trusted Origin, & Content-Type enforcement", () => {
  beforeEach(() => {
    mockedGetServer.mockReset();
    mockedGetAdmin.mockReset();
    clearInMemoryRateLimitsForTest();
    vi.unstubAllEnvs();
  });

  it("rejects cross-origin POST/PATCH/DELETE across all mutating routes and ignores spoofed Host headers", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://everletter.app");

    const spoofedHeaders = {
      "Content-Type": "application/json",
      // Attacker spoofs Host / X-Forwarded-Host to match Origin
      host: "attacker.example",
      "x-forwarded-host": "attacker.example",
      origin: "https://attacker.example",
    };

    const responses = await Promise.all([
      createLetter(
        new Request("https://everletter.app/api/letters", {
          method: "POST",
          headers: spoofedHeaders,
          body: JSON.stringify({}),
        })
      ),
      patchLetter(
        new Request("https://everletter.app/api/letters", {
          method: "PATCH",
          headers: spoofedHeaders,
          body: JSON.stringify({}),
        })
      ),
      deleteLetter(
        new Request(
          "https://everletter.app/api/letters?id=11111111-1111-4111-8111-111111111111",
          { method: "DELETE", headers: spoofedHeaders }
        )
      ),
      createTemplate(
        new Request("https://everletter.app/api/templates", {
          method: "POST",
          headers: spoofedHeaders,
          body: JSON.stringify({}),
        })
      ),
      deleteTemplate(
        new Request(
          "https://everletter.app/api/templates?id=11111111-1111-4111-8111-111111111111",
          { method: "DELETE", headers: spoofedHeaders }
        )
      ),
      unlockLetter(
        new Request("https://everletter.app/api/letters/unlock", {
          method: "POST",
          headers: spoofedHeaders,
          body: JSON.stringify({}),
        })
      ),
      recordInteraction(
        new Request("https://everletter.app/api/letters/interactions", {
          method: "POST",
          headers: spoofedHeaders,
          body: JSON.stringify({}),
        })
      ),
      submitSupport(
        new Request("https://everletter.app/api/support", {
          method: "POST",
          headers: spoofedHeaders,
          body: JSON.stringify({}),
        })
      ),
      verifySupportSubmission(
        new Request("https://everletter.app/api/support/verify", {
          method: "PATCH",
          headers: spoofedHeaders,
          body: JSON.stringify({}),
        })
      ),
      patchOwnProfile(
        new Request("https://everletter.app/api/appreciation/profile", {
          method: "PATCH",
          headers: spoofedHeaders,
          body: JSON.stringify({}),
        })
      ),
      withdrawParticipation(
        new Request("https://everletter.app/api/appreciation/withdraw", {
          method: "POST",
          headers: spoofedHeaders,
          body: JSON.stringify({}),
        })
      ),
      createInvite(
        new Request("https://everletter.app/api/appreciation/invite", {
          method: "POST",
          headers: spoofedHeaders,
          body: JSON.stringify({}),
        })
      ),
      uploadLetterMedia(
        new Request("https://everletter.app/api/letters/media", {
          method: "POST",
          headers: { origin: "https://attacker.example" },
          body: new FormData(),
        })
      ),
      uploadAvatar(
        new Request("https://everletter.app/api/appreciation/avatar", {
          method: "POST",
          headers: { origin: "https://attacker.example" },
          body: new FormData(),
        })
      ),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(403);
    }
  });

  it("rejects missing Origin with cross-site fetch metadata, bad Referer, missing headers in prod, or text/plain Content-Type", async () => {
    const crossSiteNoOrigin = new Request("http://localhost:3000/api/support/verify", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "sec-fetch-site": "cross-site",
      },
      body: JSON.stringify({
        submissionId: "11111111-1111-4111-8111-111111111111",
        decision: "CONFIRMED",
      }),
    });
    expect(isSameOriginRequest(crossSiteNoOrigin)).toBe(false);
    expect((await verifySupportSubmission(crossSiteNoOrigin)).status).toBe(403);

    const badRefererNoOrigin = new Request("http://localhost:3000/api/letters", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        referer: "https://evil.example/phish",
      },
      body: JSON.stringify({}),
    });
    expect((await createLetter(badRefererNoOrigin)).status).toBe(403);

    const textPlainSimpleCsrf = new Request("http://localhost:3000/api/letters", {
      method: "POST",
      headers: {
        "Content-Type": "text/plain",
        origin: "http://localhost:3000",
      },
      body: JSON.stringify({}),
    });
    expect(verifySameOriginAndJsonRequest(textPlainSimpleCsrf).valid).toBe(false);
    expect((await createLetter(textPlainSimpleCsrf)).status).toBe(403);

    // Multipart upload route rejects application/json and requires multipart/form-data
    expect(
      verifySameOriginAndJsonRequest(
        new Request("http://localhost:3000/api/letters/media", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            origin: "http://localhost:3000",
          },
          body: "{}",
        }),
        { allowMultipart: true }
      ).valid
    ).toBe(false);

    // In production, requests omitting Origin, Referer, and Sec-Fetch-Site are rejected
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://everletter.app");
    const strippedProdReq = new Request("https://everletter.app/api/letters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    expect((await createLetter(strippedProdReq)).status).toBe(403);
  });

  it("allows legitimate same-origin browser requests, Bearer cron jobs, and OAuth callbacks", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://everletter.app");
    vi.stubEnv("CRON_SECRET", "cron-secret-123");

    // 1. Same-origin browser JSON request
    expect(
      verifySameOriginAndJsonRequest(
        new Request("https://everletter.app/api/letters", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            origin: "https://everletter.app",
            "sec-fetch-site": "same-origin",
          },
          body: "{}",
        })
      ).valid
    ).toBe(true);

    // 2. Validated Referer fallback when Origin is omitted and Sec-Fetch-Site is same-origin
    expect(
      verifySameOriginAndJsonRequest(
        new Request("https://everletter.app/api/letters", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            referer: "https://everletter.app/create",
            "sec-fetch-site": "same-origin",
          },
          body: "{}",
        })
      ).valid
    ).toBe(true);

    // 3. Cron GET and POST without Origin/Cookie continue to authenticate via Bearer CRON_SECRET
    mockedGetAdmin.mockReturnValue({
      rpc: vi.fn().mockResolvedValue({ data: [], error: null }),
    } as unknown as ReturnType<typeof getSupabaseAdminClient>);

    const cronPostRes = await deliverLettersCronPost(
      new Request("https://everletter.app/api/cron/deliver-letters", {
        method: "POST",
        headers: { authorization: "Bearer cron-secret-123" },
      })
    );
    expect(cronPostRes.status).toBe(200);

    // 4. OAuth GET callback continues to redirect cleanly to trusted configured origin
    mockedGetServer.mockResolvedValue({
      auth: {
        exchangeCodeForSession: vi.fn().mockResolvedValue({ error: null }),
      },
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const oauthRes = await authCallback(
      new Request("https://everletter.app/auth/callback?code=oauth-ok&next=/dashboard")
    );
    expect(oauthRes.status).toBe(307);
    expect(oauthRes.headers.get("location")).toBe("https://everletter.app/dashboard");
  });

  it("allows hosted APP_URL origins behind 0.0.0.0 dev bind and Shared App sibling while rejecting unrelated hosts", async () => {
    const devOrigin =
      "https://ais-dev-6bcrigkjmxx5jt6fspgn5p-568209568102.asia-northeast1.run.app";
    const sharedOrigin =
      "https://ais-pre-6bcrigkjmxx5jt6fspgn5p-568209568102.asia-northeast1.run.app";

    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("SITE_URL", "");
    vi.stubEnv("APP_URL", devOrigin);

    expect(
      verifySameOriginAndJsonRequest(
        new Request("http://0.0.0.0:3000/api/support", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            origin: devOrigin,
            "sec-fetch-site": "same-origin",
          },
          body: "{}",
        })
      ).valid
    ).toBe(true);

    expect(
      verifySameOriginAndJsonRequest(
        new Request("http://0.0.0.0:3000/api/support", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            origin: sharedOrigin,
            "sec-fetch-site": "same-origin",
          },
          body: "{}",
        })
      ).valid
    ).toBe(true);

    expect(
      verifySameOriginAndJsonRequest(
        new Request("http://0.0.0.0:3000/api/support", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            host: "attacker.example",
            "x-forwarded-host": "attacker.example",
            origin: "https://attacker.example",
          },
          body: "{}",
        })
      ).valid
    ).toBe(false);

    expect(
      verifySameOriginAndJsonRequest(
        new Request("http://0.0.0.0:3000/api/support", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            origin: "https://ais-dev-otherapplet999.asia-northeast1.run.app",
          },
          body: "{}",
        })
      ).valid
    ).toBe(false);
  });
});

describe("P1 Security Remediation (verified passing)", () => {
  beforeEach(() => {
    mockedGetServer.mockReset();
    mockedGetAdmin.mockReset();
    clearInMemoryRateLimitsForTest();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe("P1-M1 — Server-Enforced Unlock Cookie Expiration", () => {
    it("embeds server-enforced iat/exp timestamps and rejects expired or replayed cookies at exact boundary", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-15T00:00:00.000Z"));
      vi.stubEnv("EVERLETTER_SESSION_SECRET", "p1-session-secret-for-test-only");

      const hash = makeScryptHash("forever-remembered");
      const cookieVal = createUnlockCookieValue("expiringToken123", hash);
      expect(cookieVal).toBeTruthy();
      expect(cookieVal!.startsWith("v2.")).toBe(true);
      expect(
        verifyUnlockCookieValue("expiringToken123", hash, cookieVal)
      ).toBe(true);

      // 1 second before 6-hour expiration: still valid
      vi.setSystemTime(
        new Date((UNLOCK_COOKIE_TTL_SECONDS - 1) * 1000 + Date.parse("2026-12-15T00:00:00.000Z"))
      );
      expect(
        verifyUnlockCookieValue("expiringToken123", hash, cookieVal)
      ).toBe(true);

      // Exactly at expiration (6 hours): rejected even if replayed
      vi.setSystemTime(new Date("2026-12-15T06:00:00.000Z"));
      expect(
        verifyUnlockCookieValue("expiringToken123", hash, cookieVal)
      ).toBe(false);

      // 7 hours later: rejected
      vi.setSystemTime(new Date("2026-12-15T07:00:00.000Z"));
      expect(
        verifyUnlockCookieValue("expiringToken123", hash, cookieVal)
      ).toBe(false);
    });

    it("rejects tampered, future-dated, malformed, wrong-token, and legacy v1 unlock cookies", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-15T12:00:00.000Z"));
      vi.stubEnv("EVERLETTER_SESSION_SECRET", "p1-session-secret-for-test-only");

      const hash = makeScryptHash("secret-pass");
      const token = "validToken999";
      const validCookie = createUnlockCookieValue(token, hash)!;
      const parts = validCookie.split(".");
      expect(parts).toHaveLength(5);

      // Tampered exp timestamp
      const tamperedExp = [
        parts[0],
        parts[1],
        parts[2],
        String(Number(parts[3]) + 3600),
        parts[4],
      ].join(".");
      expect(verifyUnlockCookieValue(token, hash, tamperedExp)).toBe(false);

      // Tampered signature byte
      const badSig =
        parts[4].slice(0, -1) + (parts[4].endsWith("0") ? "1" : "0");
      expect(
        verifyUnlockCookieValue(
          token,
          hash,
          [parts[0], parts[1], parts[2], parts[3], badSig].join(".")
        )
      ).toBe(false);

      // Future-dated issuedAt (clock rollback / forged future cookie)
      const nowSec = Math.floor(Date.now() / 1000);
      const futureIat = nowSec + 120;
      const futureExp = futureIat + 3600;
      const secret = "p1-session-secret-for-test-only";
      const futureSig = crypto
        .createHmac("sha256", secret)
        .update(`v2:${token}:${parts[1]}:${futureIat}:${futureExp}`)
        .digest("hex");
      expect(
        verifyUnlockCookieValue(
          token,
          hash,
          `v2.${parts[1]}.${futureIat}.${futureExp}.${futureSig}`
        )
      ).toBe(false);

      // Malformed / oversized / legacy v1 cookie formats
      expect(verifyUnlockCookieValue(token, hash, `v1.${parts[1]}.${parts[4]}`)).toBe(
        false
      );
      expect(verifyUnlockCookieValue(token, hash, "malformed")).toBe(false);
      expect(verifyUnlockCookieValue("differentToken", hash, validCookie)).toBe(
        false
      );
      expect(
        verifyUnlockCookieValue(token, makeScryptHash("different-pass"), validCookie)
      ).toBe(false);
    });

    it("fails closed when signing secrets are missing in production/preview and scopes unlock cookies to minimum paths", async () => {
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("VERCEL_ENV", "production");
      vi.stubEnv("EVERLETTER_SESSION_SECRET", "");
      vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");

      expect(hasConfiguredUnlockSigningSecret()).toBe(false);
      const hash = makeScryptHash("pass-1234");
      expect(createUnlockCookieValue("prodToken1", hash)).toBeNull();
      expect(
        verifyUnlockCookieValue(
          "prodToken1",
          hash,
          "v2.0123456789abcdef.1765756800.1765778400." + "a".repeat(64)
        )
      ).toBe(false);

      // No hardcoded static fallback secret exists in passcode.ts
      const passcodeSource = fs.readFileSync(
        path.join(process.cwd(), "lib/letters/passcode.ts"),
        "utf8"
      );
      expect(passcodeSource).not.toContain("everletter-local-dev-unlock-secret");

      mockedGetAdmin.mockReturnValue({
        rpc: vi.fn().mockResolvedValue({
          data: [{ allowed: true, remaining: 4, retry_after_seconds: 900 }],
          error: null,
        }),
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: "letter-unlock-1",
                  status: "sent",
                  delivery_status: "delivered",
                  scheduled_at: null,
                  expires_at: null,
                  password_hash: hash,
                },
                error: null,
              }),
            }),
          }),
        }),
      } as unknown as ReturnType<typeof getSupabaseAdminClient>);

      vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://everletter.app");

      // In production without signing secret, unlock route fails closed with 503 even on valid passcode
      const missingSecretRes = await unlockLetter(
        new Request("https://everletter.app/api/letters/unlock", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            origin: "https://everletter.app",
            "sec-fetch-site": "same-origin",
          },
          body: JSON.stringify({
            shareToken: "scopedTok999",
            passcode: "pass-1234",
          }),
        })
      );
      expect(missingSecretRes.status).toBe(503);

      // In production with secret configured, unlock route sets scoped HttpOnly Secure SameSite=Lax cookies
      vi.stubEnv("EVERLETTER_SESSION_SECRET", "real-prod-signing-secret");

      const res = await unlockLetter(
        new Request("https://everletter.app/api/letters/unlock", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            origin: "https://everletter.app",
            "sec-fetch-site": "same-origin",
          },
          body: JSON.stringify({
            shareToken: "scopedTok999",
            passcode: "pass-1234",
          }),
        })
      );
      expect(res.status).toBe(200);
      expect(res.headers.get("cache-control")).toContain("no-store");

      const setCookieHeader =
        typeof (res.headers as { getSetCookie?: () => string[] }).getSetCookie ===
        "function"
          ? (res.headers as { getSetCookie: () => string[] }).getSetCookie()
          : [res.headers.get("set-cookie") ?? ""];

      const cookieName = getUnlockCookieName("scopedTok999");
      const expectedPaths = getUnlockCookieScopedPaths("scopedTok999");
      expect(setCookieHeader.length).toBe(expectedPaths.length);
      for (const expectedPath of expectedPaths) {
        const match = setCookieHeader.find((c) =>
          c.includes(`Path=${expectedPath}`)
        );
        expect(match).toBeTruthy();
        expect(match).toContain(`${cookieName}=v2.`);
        expect(match).toContain("HttpOnly");
        expect(match).toContain("SameSite=Lax");
        expect(match).toContain("Secure");
        expect(match).toContain(`Max-Age=${UNLOCK_COOKIE_TTL_SECONDS}`);
        expect(match).not.toContain("Path=/;");
      }
    });
  });

  describe("P1-M2 — Media URL and Token Security", () => {
    it("enforces short-lived configurable signed URL TTLs, strict path ownership, and SSRF URL checks", () => {
      vi.stubEnv("LETTER_MEDIA_SIGNED_URL_TTL_SECONDS", "90");
      expect(getLetterMediaLimits().signedUrlTtlSeconds).toBe(90);

      // Clamped to safe short-lived 15s..300s bounds
      vi.stubEnv("LETTER_MEDIA_SIGNED_URL_TTL_SECONDS", "3600");
      expect(getLetterMediaLimits().signedUrlTtlSeconds).toBe(300);
      vi.stubEnv("LETTER_MEDIA_SIGNED_URL_TTL_SECONDS", "5");
      expect(getLetterMediaLimits().signedUrlTtlSeconds).toBe(15);

      const userA = "11111111-1111-4111-8111-111111111111";
      const userB = "22222222-2222-4222-8222-222222222222";
      const mediaId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
      const draftId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

      expect(
        isOwnedLetterMediaStoragePath({
          storagePath: `${userA}/${draftId}/${mediaId}.png`,
          userId: userA,
          mediaId,
        })
      ).toBe(true);

      // Traversal, cross-owner, and wrong media IDs are rejected
      expect(
        isOwnedLetterMediaStoragePath({
          storagePath: `${userB}/${draftId}/${mediaId}.png`,
          userId: userA,
          mediaId,
        })
      ).toBe(false);
      expect(
        isOwnedLetterMediaStoragePath({
          storagePath: `${userA}/../${userB}/${mediaId}.png`,
          userId: userA,
          mediaId,
        })
      ).toBe(false);
      expect(
        isOwnedLetterMediaStoragePath({
          storagePath: `${userA}/${draftId}/99999999-9999-4999-8999-999999999999.png`,
          userId: userA,
          mediaId,
        })
      ).toBe(false);

      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co");
      expect(
        isSafeSignedStorageUrl(
          "https://abc.supabase.co/storage/v1/object/sign/letter-media/test.png?token=xyz"
        )
      ).toBe(true);
      expect(
        isSafeSignedStorageUrl(
          "https://evil.example/storage/v1/object/sign/letter-media/test.png"
        )
      ).toBe(false);
      expect(
        isSafeSignedStorageUrl(
          "http://abc.supabase.co/storage/v1/object/sign/letter-media/test.png"
        )
      ).toBe(false);
    });

    it("rejects mismatched parent-letter media owners, never leaks storage paths/signed URLs, and serves private media with strict headers", async () => {
      vi.stubEnv("LETTER_MEDIA_SIGNED_URL_TTL_SECONDS", "45");
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co");

      const userA = "11111111-1111-4111-8111-111111111111";
      const userB = "22222222-2222-4222-8222-222222222222";
      const mediaId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
      const imgBytes = validPngBytes();
      const createSignedUrlSpy = vi.fn().mockResolvedValue({
        data: {
          signedUrl: `https://abc.supabase.co/storage/v1/object/sign/letter-media/${userA}/letter-1/${mediaId}.png?token=signedSecret`,
        },
        error: null,
      });

      const makeMediaAdmin = (mediaOwnerId: string, storagePath: string) =>
        ({
          from: (table: string) => {
            if (table === "letters") {
              return {
                select: () => ({
                  eq: () => ({
                    maybeSingle: async () => ({
                      data: {
                        id: "letter-media-1",
                        user_id: userA,
                        status: "sent",
                        delivery_status: "delivered",
                        media_items: [
                          {
                            id: "p1",
                            mediaId,
                            kind: "photo",
                            url: `/api/letters/media/${mediaId}`,
                          },
                        ],
                        photos: [],
                        allow_media_downloads: false,
                        scheduled_at: null,
                        expires_at: null,
                        password_hash: null,
                      },
                      error: null,
                    }),
                  }),
                }),
              };
            }
            return {
              select: () => ({
                eq: () => ({
                  maybeSingle: async () => ({
                    data: {
                      id: mediaId,
                      user_id: mediaOwnerId,
                      mime_type: "image/png",
                      byte_size: imgBytes.byteLength,
                      storage_path: storagePath,
                      original_filename: "moment.png",
                    },
                    error: null,
                  }),
                }),
              }),
            };
          },
          storage: {
            from: () => ({
              createSignedUrl: createSignedUrlSpy,
              download: async () => ({
                data: new Blob([imgBytes.slice()], { type: "image/png" }),
                error: null,
              }),
            }),
          },
        }) as unknown as ReturnType<typeof getSupabaseAdminClient>;

      // 1. Mismatched owner between parent letter and media row -> 403
      mockedGetAdmin.mockReturnValueOnce(
        makeMediaAdmin(userB, `${userB}/other/${mediaId}.png`)
      );
      const mismatchRes = await getLetterMedia(
        new Request(
          `https://everletter.app/api/letters/media/${mediaId}?shareToken=tokValid123`
        ),
        { params: Promise.resolve({ id: mediaId }) }
      );
      expect(mismatchRes.status).toBe(403);
      expect(await mismatchRes.text()).not.toContain("storage_path");

      // 2. Authorized Range request uses configured TTL (45s) & never leaks signed URL/token
      mockedGetAdmin.mockReturnValueOnce(
        makeMediaAdmin(userA, `${userA}/letter-1/${mediaId}.png`)
      );
      vi.spyOn(global, "fetch").mockResolvedValueOnce(
        new Response(imgBytes.slice(0, 8), {
          status: 206,
          headers: {
            "Content-Range": `bytes 0-7/${imgBytes.byteLength}`,
            "Content-Length": "8",
          },
        })
      );

      const okRes = await getLetterMedia(
        new Request(
          `https://everletter.app/api/letters/media/${mediaId}?shareToken=tokValid123`,
          { headers: { range: "bytes=0-7" } }
        ),
        { params: Promise.resolve({ id: mediaId }) }
      );
      expect(okRes.status).toBe(206);
      expect(createSignedUrlSpy).toHaveBeenCalledWith(
        `${userA}/letter-1/${mediaId}.png`,
        45
      );
      expect(okRes.headers.get("cache-control")).toBe(
        "private, no-store, max-age=0"
      );
      expect(okRes.headers.get("referrer-policy")).toBe("no-referrer");
      expect(okRes.headers.get("cross-origin-resource-policy")).toBe(
        "same-origin"
      );
      expect(okRes.headers.get("x-content-type-options")).toBe("nosniff");
      expect(JSON.stringify(Object.fromEntries(okRes.headers.entries()))).not.toContain(
        "signedSecret"
      );
    });

    it("prevents public CDN caching of withdrawable supporter portraits and garden listings", async () => {
      const profileId = "aaaaaaaa-1111-4111-8111-111111111111";
      const userId = "22222222-2222-4222-8222-222222222222";
      const png = validPngBytes();

      mockedGetAdmin.mockReturnValue({
        from: (table: string) => {
          if (table === "supporter_profiles") {
            return {
              select: () => ({
                eq: () => ({
                  maybeSingle: async () => ({
                    data: {
                      id: profileId,
                      submission_id: "sub-1",
                      user_id: userId,
                      manage_token_hash: null,
                      participate_anonymously: false,
                      is_public: true,
                      consent_granted: true,
                      publication_status: "APPROVED",
                      avatar_type: "uploaded",
                      avatar_image_path: `${userId}/${profileId}-33333333-3333-4333-8333-333333333333.png`,
                    },
                    error: null,
                  }),
                }),
              }),
            };
          }
          if (table === "appreciation_garden_public" || table === "appreciation_portraits_public") {
            return {
              select: () => ({
                order: () => ({
                  limit: async () => ({ data: [], error: null }),
                }),
              }),
            };
          }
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
        },
        storage: {
          from: () => ({
            download: async () => ({
              data: new Blob([png.slice()], { type: "image/png" }),
              error: null,
            }),
          }),
        },
      } as unknown as ReturnType<typeof getSupabaseAdminClient>);

      const avatarRes = await getAvatarById(
        new Request(`https://everletter.app/api/appreciation/avatar/${profileId}`),
        { params: Promise.resolve({ id: profileId }) }
      );
      expect(avatarRes.status).toBe(200);
      expect(avatarRes.headers.get("cache-control")).toBe(
        "private, no-store, max-age=0"
      );
      expect(avatarRes.headers.get("pragma")).toBe("no-cache");
      expect(avatarRes.headers.get("referrer-policy")).toBe("no-referrer");
      expect(avatarRes.headers.get("cross-origin-resource-policy")).toBe(
        "same-origin"
      );

      const gardenRes = await getSupportGarden();
      expect(gardenRes.headers.get("cache-control")).toBe(
        "private, no-store, max-age=0"
      );

      const appreciationRes = await getAppreciationPortraits();
      expect(appreciationRes.headers.get("cache-control")).toBe(
        "private, no-store, max-age=0"
      );
    });
  });

  describe("P1-M3 — Scheduled Delivery and Audit-Trail Hardening", () => {
    it("enforces database P1 hardening: hides scheduled_at/pre-delivery rows, revokes telemetry columns, and creates safe append-only audit logs", () => {
      const migrationSql = fs.readFileSync(
        path.join(
          process.cwd(),
          "supabase/migrations/20261216000001_p1_security_remediation.sql"
        ),
        "utf8"
      );

      expect(migrationSql).toContain("null::timestamptz as scheduled_at");
      expect(migrationSql).toContain("and l.delivery_status = 'delivered'");
      expect(migrationSql).toContain(
        "and (l.scheduled_at is null or l.scheduled_at <= now())"
      );
      expect(migrationSql).toContain("revoke insert (");
      expect(migrationSql).toContain("delivery_attempts");
      expect(migrationSql).toContain("opened_at");
      expect(migrationSql).toContain(
        "create table if not exists public.letter_delivery_audit_logs"
      );
      expect(migrationSql).toContain(
        "create trigger on_letter_delivery_audit_immutable"
      );
      expect(migrationSql).toContain(
        "revoke all on public.letter_delivery_audit_logs from anon, authenticated"
      );
      expect(migrationSql).toContain(
        "grant select on public.letter_delivery_audit_logs to authenticated"
      );
    });

    it("authenticates cron secret with length-invariant SHA-256 timingSafeEqual and adds no-store headers", async () => {
      vi.stubEnv("CRON_SECRET", "super-long-production-cron-secret-value");
      mockedGetAdmin.mockReturnValue({
        rpc: vi.fn().mockResolvedValue({ data: [], error: null }),
      } as unknown as ReturnType<typeof getSupabaseAdminClient>);

      const shortRes = await deliverLettersCronPost(
        new Request("https://everletter.app/api/cron/deliver-letters", {
          method: "POST",
          headers: { authorization: "Bearer x" },
        })
      );
      expect(shortRes.status).toBe(401);
      expect(shortRes.headers.get("cache-control")).toBe(
        "private, no-store, max-age=0"
      );

      const okRes = await deliverLettersCronPost(
        new Request("https://everletter.app/api/cron/deliver-letters", {
          method: "POST",
          headers: {
            authorization: "Bearer super-long-production-cron-secret-value",
          },
        })
      );
      expect(okRes.status).toBe(200);
      expect(okRes.headers.get("cache-control")).toBe(
        "private, no-store, max-age=0"
      );
    });

    it("prevents duplicate delivery under concurrent worker claims, skips pending notifications, and prevents pre-delivery notifications", async () => {
      vi.stubEnv("RESEND_API_KEY", "re_secret_api_key_value");
      vi.stubEnv("EMAIL_FROM_ADDRESS", "letters@everletter.app");

      // 1. Pre-delivery / immediate-notification / first-open guards never fire before delivery
      const fetchSpy = vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ id: "msg-1" }), { status: 200 })
      );
      global.fetch = fetchSpy as unknown as typeof fetch;

      const noopAdmin = {
        auth: {
          admin: {
            getUserById: vi.fn().mockResolvedValue({
              data: { user: { email: "sender@example.com" } },
            }),
          },
        },
        from: () => ({
          select: () => ({
            eq: () => ({
              eq: () => ({
                eq: () => ({
                  maybeSingle: async () => ({ data: null, error: null }),
                }),
              }),
            }),
          }),
          insert: async () => ({ error: null }),
          update: () => ({
            eq: () => ({
              eq: () => ({
                eq: async () => ({ error: null }),
              }),
            }),
          }),
        }),
      } as unknown as NonNullable<ReturnType<typeof getSupabaseAdminClient>>;

      await dispatchImmediateDeliveryNotifications(noopAdmin, {
        id: "letter-future",
        userId: "user-1",
        shareToken: "futureTok123",
        deliveryStatus: "scheduled",
        scheduledAt: "2099-01-01T00:00:00.000Z",
        deliveryCycle: 1,
        senderDisplayName: "Julian",
        isAnonymous: false,
        occasion: "Love",
        recipientEmail: "elena@example.com",
        notifyRecipientOnDelivery: true,
        notifySenderOnDelivery: true,
        senderTimezone: "UTC",
        deliveredAt: new Date().toISOString(),
      });
      await recordFirstOpenAndNotifySender(noopAdmin, {
        id: "letter-future",
        user_id: "user-1",
        share_token: "futureTok123",
        delivery_status: "scheduled",
        scheduled_at: "2099-01-01T00:00:00.000Z",
        notify_on_open: true,
      });
      expect(fetchSpy).not.toHaveBeenCalled();

      // 2. Concurrent worker contention: updateClaimedLetterState sees null row (claim lost) and
      //    existing 'pending' notification log is skipped cleanly
      const futureClaimRow = {
        id: "letter-due-race",
        user_id: "user-1",
        share_token: "raceTok123",
        status: "sent",
        delivery_status: "processing",
        occasion: "Milestone",
        sender_display_name: "Julian",
        is_anonymous: false,
        recipient_email: "elena@example.com",
        sender_timezone: "UTC",
        notify_recipient_on_delivery: true,
        notify_sender_on_delivery: true,
        notify_on_delivery_failure: true,
        delivery_attempts: 1,
        delivery_cycle: 1,
        scheduled_at: "2026-12-01T00:00:00.000Z",
        expires_at: null,
        sent_at: null,
      };

      const raceAdmin = {
        rpc: vi.fn().mockResolvedValue({ data: [futureClaimRow], error: null }),
        auth: noopAdmin.auth,
        from: (table: string) => {
          if (table === "letter_notifications") {
            return {
              select: () => ({
                eq: () => ({
                  eq: () => ({
                    eq: () => ({
                      maybeSingle: async () => ({
                        data: { id: "notif-1", status: "pending" },
                        error: null,
                      }),
                    }),
                  }),
                }),
              }),
            };
          }
          return {
            update: () => ({
              eq: () => ({
                eq: () => ({
                  eq: () => ({
                    eq: () => ({
                      select: () => ({
                        maybeSingle: async () => ({ data: null, error: null }),
                      }),
                    }),
                  }),
                }),
              }),
            }),
          };
        },
      } as unknown as NonNullable<ReturnType<typeof getSupabaseAdminClient>>;

      const raceSummary = await processDueScheduledLetters(raceAdmin);
      expect(raceSummary.processed).toBe(1);
      expect(raceSummary.delivered).toBe(0);
      expect(raceSummary.notificationsSkipped).toBe(1);
      expect(fetchSpy).not.toHaveBeenCalled();

      // 3. Safe delivery audit & error redaction never exposes content, share tokens, emails, or secrets
      const sanitized = sanitizeSafeDeliveryError(
        "Failed calling https://api.resend.com/emails for elena@example.com with re_secretToken and shareTok777",
        ["shareTok777", "elena@example.com"]
      );
      expect(sanitized).not.toContain("re_secretToken");
      expect(sanitized).not.toContain("shareTok777");
      expect(sanitized).not.toContain("elena@example.com");
      expect(sanitized).not.toContain("https://api.resend.com");

      const auditEntry = buildSafeDeliveryAuditRecord({
        letterId: "letter-audit-1",
        eventType: "failed",
        actorType: "worker",
        fromStatus: "processing",
        toStatus: "failed",
        deliveryCycle: 2,
        attemptNumber: 5,
        rawReason: "Timeout calling https://resend.com with re_secretKey for elena@example.com",
        redactions: ["shareTok777"],
      });
      expect(Object.keys(auditEntry)).not.toContain("body");
      expect(Object.keys(auditEntry)).not.toContain("shareToken");
      expect(auditEntry.safeReason).not.toContain("re_secretKey");
      expect(auditEntry.safeReason).not.toContain("elena@example.com");
    });

    it("omits revoked worker telemetry columns from authenticated letter saves/reschedules", async () => {
      vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://localhost:3000");
      const capturedPayloads: Array<Record<string, unknown>> = [];

      mockedGetServer.mockResolvedValue({
        auth: {
          getUser: async () => ({
            data: { user: { id: "user-1" } },
            error: null,
          }),
        },
        from: (table: string) => {
          if (table === "letter_media_objects") {
            return {
              select: () => ({
                eq: () => ({
                  or: async () => ({ data: [], error: null }),
                }),
              }),
            };
          }
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  maybeSingle: async () => ({ data: null, error: null }),
                }),
              }),
            }),
            insert: (payload: Record<string, unknown>) => {
              capturedPayloads.push(payload);
              return {
                select: () => ({
                  single: async () => ({
                    data: {
                      id: "66666666-6666-4666-8666-666666666666",
                      share_token: "tokCleanSave",
                      status: "sent",
                      delivery_status: "scheduled",
                      delivery_cycle: 1,
                      wizard_step: 7,
                      client_draft_key: "77777777-7777-4777-8777-777777777777",
                      occasion_slug: "romantic-love",
                      occasion: "Romantic & Love",
                      creation_mode: "custom",
                      preset_slug: null,
                      recipient_name: "Elena",
                      recipient_salutation: "Dear Elena,",
                      body: "Hello future",
                      closing_line: "Yours,",
                      sender_display_name: "Julian",
                      is_anonymous: false,
                      paper_tone: "ivory",
                      theme_config: {},
                      interactive_elements: [],
                      media_items: [],
                      allow_media_downloads: true,
                      music_provider: null,
                      music_url: null,
                      track_interactions: false,
                      notify_on_open: false,
                      scheduled_at: payload.scheduled_at,
                      expires_at: null,
                      sent_at: null,
                      updated_at: "2026-12-15T00:00:00Z",
                    },
                    error: null,
                  }),
                }),
              };
            },
          };
        },
      } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

      const saveRes = await createLetter(
        new Request("http://localhost:3000/api/letters", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            origin: "http://localhost:3000",
          },
          body: JSON.stringify({
            action: "send",
            wizardStep: 7,
            clientDraftKey: "77777777-7777-4777-8777-777777777777",
            occasionSlug: "romantic-love",
            occasion: "Romantic & Love",
            creationMode: "custom",
            recipientName: "Elena",
            recipient: "Dear Elena,",
            body: "Hello future",
            closing: "Yours,",
            sender: "Julian",
            scheduledAt: "2099-05-01T10:00",
            senderTimezone: "UTC",
          }),
        })
      );
      expect(saveRes.status).toBe(201);
      expect(capturedPayloads).toHaveLength(1);
      for (const revokedColumn of [
        "delivery_attempts",
        "processing_started_at",
        "delivered_at",
        "failed_at",
        "next_retry_at",
        "last_delivery_error",
        "opened_at",
      ]) {
        expect(capturedPayloads[0]).not.toHaveProperty(revokedColumn);
      }
    });
  });
});
