import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as submitSupport } from "@/app/api/support/route";
import { GET as getGardenEntries } from "@/app/api/support/garden/route";
import {
  GET as getSupportSubmissions,
  PATCH as verifySupportSubmission,
} from "@/app/api/support/verify/route";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { getMayaSupportConfig, MAYA_QR_ASSET_PATH } from "@/lib/support/config";
import {
  sanitizeSupportSubmission,
  sanitizeVerificationAction,
} from "@/lib/support/validation";

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(),
}));

const mockedGetSupabase = vi.mocked(getSupabaseServerClient);
const originalDeveloperEmail = process.env.EVERLETTER_DEVELOPER_EMAIL;
const originalMayaName = process.env.NEXT_PUBLIC_MAYA_ACCOUNT_NAME;

describe("Maya support config & validation", () => {
  afterEach(() => {
    process.env.NEXT_PUBLIC_MAYA_ACCOUNT_NAME = originalMayaName;
  });

  it("exposes configurable Maya QR path and account display name config", () => {
    expect(MAYA_QR_ASSET_PATH).toBe(
      "/assets/aistudio/IMG_20261213_210725_44ee85cf.jpg"
    );
    delete process.env.NEXT_PUBLIC_MAYA_ACCOUNT_NAME;
    const unconfigured = getMayaSupportConfig();
    expect(unconfigured.isAccountNameConfigured).toBe(false);
    expect(unconfigured.accountDisplayName).toBeNull();

    process.env.NEXT_PUBLIC_MAYA_ACCOUNT_NAME = "Juan Dela Cruz";
    const configured = getMayaSupportConfig();
    expect(configured.isAccountNameConfigured).toBe(true);
    expect(configured.accountDisplayName).toBe("Juan Dela Cruz");
  });

  it("accepts submissions without amount or transactionReference and always sets them to null", () => {
    const privateSupport = sanitizeSupportSubmission({
      submissionKey: "11111111-1111-4111-8111-111111111111",
      amount: "150.5",
      transactionReference: "MAYA-IGNORED",
      showInGarden: false,
      gardenDisplayName: "Ignored When Private",
    });
    expect(privateSupport.valid).toBe(true);
    if (privateSupport.valid) {
      expect(privateSupport.data.amountPhp).toBeNull();
      expect(privateSupport.data.transactionReference).toBeNull();
      expect(privateSupport.data.showInGarden).toBe(false);
      expect(privateSupport.data.gardenDisplayName).toBeNull();
    }

    const missingKey = sanitizeSupportSubmission({});
    expect(missingKey.valid).toBe(false);

    const minimalSupport = sanitizeSupportSubmission({
      submissionKey: "11111111-1111-4111-8111-111111111111",
    });
    expect(minimalSupport.valid).toBe(true);
    if (minimalSupport.valid) {
      expect(minimalSupport.data.submissionKey).toBe(
        "11111111-1111-4111-8111-111111111111"
      );
      expect(minimalSupport.data.amountPhp).toBeNull();
      expect(minimalSupport.data.transactionReference).toBeNull();
      expect(minimalSupport.data.showInGarden).toBe(false);
    }

    const publicSupport = sanitizeSupportSubmission({
      submissionKey: "11111111-1111-4111-8111-111111111111",
      showInGarden: true,
      gardenDisplayName: "  Camille R. ",
    });
    expect(publicSupport.valid).toBe(true);
    if (publicSupport.valid) {
      expect(publicSupport.data.amountPhp).toBeNull();
      expect(publicSupport.data.transactionReference).toBeNull();
      expect(publicSupport.data.showInGarden).toBe(true);
      expect(publicSupport.data.gardenDisplayName).toBe("Camille R.");
    }

    const missingGardenName = sanitizeSupportSubmission({
      submissionKey: "11111111-1111-4111-8111-111111111111",
      showInGarden: true,
      gardenDisplayName: " ",
    });
    expect(missingGardenName.valid).toBe(false);

    const unsafeGardenName = sanitizeSupportSubmission({
      submissionKey: "11111111-1111-4111-8111-111111111111",
      showInGarden: true,
      gardenDisplayName: "camille@example.com",
    });
    expect(unsafeGardenName.valid).toBe(false);

    const badSubmissionKey = sanitizeSupportSubmission({
      submissionKey: "not-a-uuid",
    });
    expect(badSubmissionKey.valid).toBe(false);
  });

  it("validates developer verification decisions", () => {
    const badDecision = sanitizeVerificationAction({
      submissionId: "11111111-1111-4111-8111-111111111111",
      decision: "PAID",
    });
    expect(badDecision.valid).toBe(false);

    const goodDecision = sanitizeVerificationAction({
      submissionId: "11111111-1111-4111-8111-111111111111",
      decision: "CONFIRMED",
      verificationNote: "Matched Maya receipt",
    });
    expect(goodDecision.valid).toBe(true);
  });
});

describe("Support submission, duplicate guard, garden, & developer verification APIs", () => {
  beforeEach(() => {
    mockedGetSupabase.mockReset();
    process.env.EVERLETTER_DEVELOPER_EMAIL = "dev@everletter.test";
  });

  afterEach(() => {
    process.env.EVERLETTER_DEVELOPER_EMAIL = originalDeveloperEmail;
  });

  it("stores supporter submissions without amount or transaction reference strictly as PENDING and handles duplicate clicks idempotently", async () => {
    const insertSpy = vi
      .fn()
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: { code: "23505" } });

    mockedGetSupabase.mockResolvedValue({
      from: (table: string) => {
        expect(table).toBe("support_submissions");
        return { insert: insertSpy };
      },
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const payload = {
      submissionKey: "22222222-2222-4222-8222-222222222222",
      note: "Love the studio!",
      showInGarden: true,
      gardenDisplayName: "Elena M.",
      // Even if a client attempts to pass amount, reference, or PAID status, backend enforces null & PENDING
      transactionReference: "MAYA-2026-XYZ",
      amount: 250,
      status: "PAID",
    };

    const firstRes = await submitSupport(
      new Request("http://localhost:3000/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    );
    const firstJson = (await firstRes.json()) as {
      submitted: boolean;
      status: string;
    };

    expect(firstRes.status).toBe(201);
    expect(firstJson.submitted).toBe(true);
    expect(firstJson.status).toBe("PENDING");
    expect(insertSpy).toHaveBeenCalledWith({
      submission_key: "22222222-2222-4222-8222-222222222222",
      transaction_reference: null,
      amount_php: null,
      supporter_note: "Love the studio!",
      show_in_garden: true,
      garden_display_name: "Elena M.",
    });

    // Duplicate click returns idempotent 200 PENDING without creating duplicate data
    const dupRes = await submitSupport(
      new Request("http://localhost:3000/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
    );
    const dupJson = (await dupRes.json()) as {
      submitted: boolean;
      duplicate?: boolean;
      status: string;
    };
    expect(dupRes.status).toBe(200);
    expect(dupJson.submitted).toBe(true);
    expect(dupJson.duplicate).toBe(true);
    expect(dupJson.status).toBe("PENDING");
  });

  it("exposes ONLY verified consented display names in GET /api/support/garden", async () => {
    mockedGetSupabase.mockResolvedValue({
      from: (table: string) => {
        expect(table).toBe("appreciation_garden_public");
        return {
          select: (columns: string) => {
            expect(columns).toBe("id, display_name, verified_at");
            return {
              order: () => ({
                limit: async () => ({
                  data: [
                    {
                      id: "33333333-3333-4333-8333-333333333333",
                      display_name: "Sofia L.",
                      verified_at: "2026-12-10T02:00:00Z",
                    },
                  ],
                  error: null,
                }),
              }),
            };
          },
        };
      },
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const res = await getGardenEntries();
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      entries: Array<Record<string, unknown>>;
    };
    expect(json.entries).toEqual([
      {
        id: "33333333-3333-4333-8333-333333333333",
        displayName: "Sofia L.",
        verifiedAt: "2026-12-10T02:00:00Z",
      },
    ]);
  });

  it("denies unauthenticated users and non-developer users from viewing or verifying submissions", async () => {
    mockedGetSupabase.mockResolvedValue({
      auth: {
        getUser: async () => ({ data: { user: null }, error: null }),
      },
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const unauthRes = await getSupportSubmissions(
      new Request("http://localhost:3000/api/support/verify")
    );
    expect(unauthRes.status).toBe(401);

    mockedGetSupabase.mockResolvedValue({
      auth: {
        getUser: async () => ({
          data: {
            user: {
              id: "user-regular",
              email: "regular@everletter.test",
              email_confirmed_at: "2026-01-01T00:00:00Z",
            },
          },
          error: null,
        }),
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
      }),
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const forbiddenGet = await getSupportSubmissions(
      new Request("http://localhost:3000/api/support/verify")
    );
    expect(forbiddenGet.status).toBe(403);

    const forbiddenPatch = await verifySupportSubmission(
      new Request("http://localhost:3000/api/support/verify", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: "11111111-1111-4111-8111-111111111111",
          decision: "CONFIRMED",
        }),
      })
    );
    expect(forbiddenPatch.status).toBe(403);
  });

  it("allows verified developer to view and manually confirm a pending submission", async () => {
    mockedGetSupabase.mockResolvedValue({
      auth: {
        getUser: async () => ({
          data: {
            user: {
              id: "user-dev",
              email: "dev@everletter.test",
              email_confirmed_at: "2026-01-01T00:00:00Z",
            },
          },
          error: null,
        }),
      },
      from: () => ({
        select: () => ({
          order: () => ({
            limit: async () => ({
              data: [
                {
                  id: "11111111-1111-4111-8111-111111111111",
                  payment_channel: "maya_personal_qr",
                  transaction_reference: "MAYA123",
                  amount_php: 100,
                  supporter_note: "Warm thanks",
                  show_in_garden: true,
                  garden_display_name: "Camille R.",
                  status: "PENDING",
                  verification_note: null,
                  verified_at: null,
                  created_at: "2026-12-10T00:00:00Z",
                },
              ],
              error: null,
            }),
          }),
        }),
        update: () => ({
          eq: () => ({
            select: () => ({
              maybeSingle: async () => ({
                data: {
                  id: "11111111-1111-4111-8111-111111111111",
                  payment_channel: "maya_personal_qr",
                  transaction_reference: "MAYA123",
                  amount_php: 100,
                  supporter_note: "Warm thanks",
                  show_in_garden: true,
                  garden_display_name: "Camille R.",
                  status: "CONFIRMED",
                  verification_note: "Verified in Maya app",
                  verified_at: "2026-12-10T01:00:00Z",
                  created_at: "2026-12-10T00:00:00Z",
                },
                error: null,
              }),
            }),
          }),
        }),
      }),
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const getRes = await getSupportSubmissions(
      new Request("http://localhost:3000/api/support/verify")
    );
    expect(getRes.status).toBe(200);
    const listJson = (await getRes.json()) as {
      submissions: Array<{
        status: string;
        showInGarden: boolean;
        gardenDisplayName: string | null;
      }>;
    };
    expect(listJson.submissions).toHaveLength(1);
    expect(listJson.submissions[0]?.status).toBe("PENDING");
    expect(listJson.submissions[0]?.showInGarden).toBe(true);
    expect(listJson.submissions[0]?.gardenDisplayName).toBe("Camille R.");

    const patchRes = await verifySupportSubmission(
      new Request("http://localhost:3000/api/support/verify", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
        },
        body: JSON.stringify({
          submissionId: "11111111-1111-4111-8111-111111111111",
          decision: "CONFIRMED",
          verificationNote: "Verified in Maya app",
        }),
      })
    );
    expect(patchRes.status).toBe(200);
    const updatedJson = (await patchRes.json()) as {
      submission: { status: string; verificationNote: string | null };
    };
    expect(updatedJson.submission.status).toBe("CONFIRMED");
    expect(updatedJson.submission.verificationNote).toBe(
      "Verified in Maya app"
    );
  });
});
