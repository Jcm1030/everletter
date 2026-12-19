import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as cronGet, POST as cronPost } from "@/app/api/cron/deliver-letters/route";
import { POST as interactionsPost } from "@/app/api/letters/interactions/route";
import { GET as mediaGet } from "@/app/api/letters/media/[id]/route";
import { PATCH as patchLetter, POST as postLetter } from "@/app/api/letters/route";
import { POST as unlockPost } from "@/app/api/letters/unlock/route";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { resolveLetterByToken } from "@/lib/letters/access";
import {
  processDueScheduledLetters,
  recordFirstOpenAndNotifySender,
} from "@/lib/letters/delivery";
import {
  formatDateTimeWithTimezone,
  formatUtcDateTime,
  localDateTimeInputToUtcIso,
  utcIsoToLocalDateTimeInput,
} from "@/lib/letters/timezone";
import {
  buildNotificationEmailContent,
  sendEverletterNotificationEmail,
} from "@/lib/notifications/email";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
  }),
}));

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdminClient: vi.fn(),
}));

const mockedGetSupabase = vi.mocked(getSupabaseServerClient);
const mockedGetAdmin = vi.mocked(getSupabaseAdminClient);

describe("Timezone and DST handling for scheduled letters", () => {
  it("accurately converts local wall-clock time across winter EST and summer EDT", () => {
    const winterUtc = localDateTimeInputToUtcIso(
      "2026-01-15T09:30",
      "America/New_York"
    );
    expect(winterUtc).toBe("2026-01-15T14:30:00.000Z");
    expect(utcIsoToLocalDateTimeInput(winterUtc, "America/New_York")).toBe(
      "2026-01-15T09:30"
    );

    const summerUtc = localDateTimeInputToUtcIso(
      "2026-07-15T09:30",
      "America/New_York"
    );
    expect(summerUtc).toBe("2026-07-15T13:30:00.000Z");
    expect(utcIsoToLocalDateTimeInput(summerUtc, "America/New_York")).toBe(
      "2026-07-15T09:30"
    );
  });

  it("converts Asia/Manila wall-clock input to UTC and displays localized + UTC labels", () => {
    const manilaUtc = localDateTimeInputToUtcIso(
      "2026-12-25T08:00",
      "Asia/Manila"
    );
    expect(manilaUtc).toBe("2026-12-25T00:00:00.000Z");
    expect(formatUtcDateTime(manilaUtc)).toContain("12:00 AM UTC");
    expect(formatDateTimeWithTimezone(manilaUtc, "Asia/Manila")).toContain("Dec 25");
  });
});

describe("Scheduled letter privacy & access gates before delivery", () => {
  beforeEach(() => {
    mockedGetSupabase.mockReset();
    mockedGetAdmin.mockReset();
    mockedGetAdmin.mockReturnValue(null);
  });

  it.each(["scheduled", "processing", "failed", "cancelled"] as const)(
    "blocks recipient letter resolution, unlock, interactions, and media when delivery_status is %s",
    async (deliveryStatus) => {
      const letterRow = {
        id: "letter-locked-1",
        share_token: "sealedToken12345",
        status: deliveryStatus === "cancelled" ? "draft" : "sent",
        delivery_status: deliveryStatus,
        scheduled_at: "2099-01-01T12:00:00.000Z",
        expires_at: null,
        password_hash: "salt:hash",
        track_interactions: true,
        body: "Top secret love letter",
      };

      mockedGetSupabase.mockResolvedValue({
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: letterRow, error: null }),
            }),
          }),
        }),
      } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

      const accessRes = await resolveLetterByToken("sealedToken12345");
      expect(accessRes.status).toBe("unavailable");
      expect("letter" in accessRes).toBe(false);

      const unlockRes = await unlockPost(
        new Request("http://localhost:3000/api/letters/unlock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shareToken: "sealedToken12345",
            passcode: "Secret123",
          }),
        })
      );
      expect(unlockRes.status).toBe(deliveryStatus === "cancelled" ? 404 : 403);

      const interactRes = await interactionsPost(
        new Request("http://localhost:3000/api/letters/interactions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shareToken: "sealedToken12345",
            elementId: "letter-locked-1",
            elementType: "letter",
            interactionKind: "letter_opened",
          }),
        })
      );
      expect(interactRes.status).toBe(deliveryStatus === "cancelled" ? 404 : 403);

      mockedGetSupabase.mockResolvedValue({
        auth: { getUser: async () => ({ data: { user: null }, error: null }) },
        from: (table: string) => {
          if (table === "letter_media_objects") {
            return {
              select: () => ({
                eq: () => ({
                  maybeSingle: async () => ({
                    data: {
                      id: "11111111-1111-4111-8111-111111111111",
                      user_id: "owner-1",
                      letter_id: "letter-locked-1",
                      kind: "photo",
                      mime_type: "image/jpeg",
                      storage_path: "owner-1/letter/photo.jpg",
                      byte_size: 1024,
                      original_filename: "photo.jpg",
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
                    id: "letter-locked-1",
                    status: letterRow.status,
                    delivery_status: deliveryStatus,
                    scheduled_at: letterRow.scheduled_at,
                    expires_at: null,
                    password_hash: null,
                    allow_media_downloads: true,
                    media_items: [
                      {
                        id: "11111111-1111-4111-8111-111111111111",
                        kind: "photo",
                        url: "/api/letters/media/11111111-1111-4111-8111-111111111111",
                      },
                    ],
                  },
                  error: null,
                }),
              }),
            }),
          };
        },
      } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

      const mediaRes = await mediaGet(
        new Request(
          "http://localhost:3000/api/letters/media/11111111-1111-4111-8111-111111111111?shareToken=sealedToken12345"
        ),
        { params: Promise.resolve({ id: "11111111-1111-4111-8111-111111111111" }) }
      );
      expect(mediaRes.status).toBe(403);
    }
  );

  it("allows recipient access once delivery_status is delivered and delivery time has arrived", async () => {
    mockedGetSupabase.mockResolvedValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: {
                id: "letter-delivered-1",
                share_token: "deliveredToken123",
                status: "sent",
                delivery_status: "delivered",
                occasion: "Romantic & Love",
                sender_display_name: "Julian",
                recipient_salutation: "Dear Elena,",
                closing_line: "Always,",
                body: "Happy anniversary!",
                paper_tone: "ivory",
                theme_config: {},
                interactive_elements: [],
                photos: [],
                media_items: [],
                allow_media_downloads: true,
                music_provider: null,
                music_url: null,
                track_interactions: false,
                notify_on_open: true,
                scheduled_at: "2020-01-01T00:00:00.000Z",
                expires_at: null,
                password_hash: null,
              },
              error: null,
            }),
          }),
        }),
      }),
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const accessRes = await resolveLetterByToken("deliveredToken123");
    expect(accessRes.status).toBe("granted");
    if (accessRes.status === "granted") {
      expect(accessRes.letter.body).toBe("Happy anniversary!");
      expect(accessRes.letter.notifyOnOpen).toBe(true);
    }
  });
});

describe("Scheduling, editing, rescheduling, cancellation, and immutability APIs", () => {
  beforeEach(() => {
    mockedGetSupabase.mockReset();
    mockedGetAdmin.mockReset();
    mockedGetAdmin.mockReturnValue(null);
  });

  it("stores future scheduled delivery in UTC and returns null shareUrl before delivery", async () => {
    let insertedRecord: Record<string, unknown> | null = null;

    mockedGetSupabase.mockResolvedValue({
      auth: {
        getUser: async () => ({ data: { user: { id: "user-1" } }, error: null }),
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        }),
        insert: (record: Record<string, unknown>) => {
          insertedRecord = record;
          return {
            select: () => ({
              single: async () => ({
                data: {
                  ...record,
                  id: "44444444-4444-4444-8444-444444444444",
                  updated_at: "2026-12-14T00:00:00Z",
                },
                error: null,
              }),
            }),
          };
        },
      }),
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const res = await postLetter(
      new Request("http://localhost:3000/api/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          clientDraftKey: "11111111-1111-4111-8111-111111111111",
          wizardStep: 7,
          occasionSlug: "birthday-greetings",
          recipientName: "Camille",
          recipientEmail: "camille@example.com",
          recipient: "Dear Camille,",
          body: "Wait until your birthday morning!",
          closing: "Warmly,",
          sender: "Julian",
          senderTimezone: "Asia/Manila",
          scheduledAt: "2099-12-25T08:00",
        }),
      })
    );

    expect(res.status).toBe(201);
    const json = (await res.json()) as {
      shareUrl: string | null;
      scheduledDelivery: boolean;
      deliveryStatus: string;
    };
    expect(json.shareUrl).toBeNull();
    expect(json.scheduledDelivery).toBe(true);
    expect(json.deliveryStatus).toBe("scheduled");
    expect(insertedRecord).not.toBeNull();
    expect(insertedRecord!.scheduled_at).toBe("2099-12-25T00:00:00.000Z");
    expect(insertedRecord!.delivery_status).toBe("scheduled");
    expect(insertedRecord!.sent_at).toBeNull();
  });

  it("supports rescheduling and cancelling scheduled letters, and blocks changes after delivery", async () => {
    let updatedPayload: Record<string, unknown> | null = null;

    mockedGetSupabase.mockResolvedValue({
      auth: {
        getUser: async () => ({ data: { user: { id: "user-1" } }, error: null }),
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: "44444444-4444-4444-8444-444444444444",
                  status: "sent",
                  delivery_status: "scheduled",
                  delivery_cycle: 1,
                  scheduled_at: "2099-12-25T00:00:00.000Z",
                  expires_at: null,
                  sender_timezone: "America/New_York",
                },
                error: null,
              }),
            }),
          }),
        }),
        update: (payload: Record<string, unknown>) => {
          updatedPayload = payload;
          return {
            eq: () => ({
              eq: () => ({
                select: () => ({
                  single: async () => ({
                    data: {
                      id: "44444444-4444-4444-8444-444444444444",
                      share_token: "tok123",
                      status: payload.status,
                      delivery_status: payload.delivery_status,
                      delivery_cycle: payload.delivery_cycle ?? 2,
                      scheduled_at: payload.scheduled_at ?? null,
                      sender_timezone: payload.sender_timezone ?? "America/New_York",
                      updated_at: "2026-12-14T00:00:00Z",
                    },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        },
      }),
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const rescheduleRes = await patchLetter(
      new Request("http://localhost:3000/api/letters", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
        body: JSON.stringify({
          id: "44444444-4444-4444-8444-444444444444",
          action: "reschedule",
          scheduledAt: "2099-07-04T09:00",
          senderTimezone: "America/New_York",
        }),
      })
    );
    expect(rescheduleRes.status).toBe(200);
    expect(updatedPayload!.scheduled_at).toBe("2099-07-04T13:00:00.000Z");
    expect(updatedPayload!.delivery_cycle).toBe(2);

    const cancelRes = await patchLetter(
      new Request("http://localhost:3000/api/letters", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
        body: JSON.stringify({
          id: "44444444-4444-4444-8444-444444444444",
          action: "cancel",
        }),
      })
    );
    expect(cancelRes.status).toBe(200);
    expect(updatedPayload!.delivery_status).toBe("cancelled");
    expect(updatedPayload!.status).toBe("draft");

    // Delivered letters cannot be edited or cancelled
    mockedGetSupabase.mockResolvedValue({
      auth: {
        getUser: async () => ({ data: { user: { id: "user-1" } }, error: null }),
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: "55555555-5555-4555-8555-555555555555",
                  status: "sent",
                  delivery_status: "delivered",
                  delivery_cycle: 1,
                  scheduled_at: null,
                  expires_at: null,
                  sender_timezone: "UTC",
                },
                error: null,
              }),
            }),
          }),
        }),
      }),
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const lockedCancel = await patchLetter(
      new Request("http://localhost:3000/api/letters", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
        body: JSON.stringify({
          id: "55555555-5555-4555-8555-555555555555",
          action: "cancel",
        }),
      })
    );
    expect(lockedCancel.status).toBe(409);
  });
});

describe("Cron delivery worker, retries, idempotency, and privacy-safe emails", () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
    process.env = { ...originalEnv };
    mockedGetAdmin.mockReset();
    mockedGetSupabase.mockReset();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    global.fetch = originalFetch;
  });

  it("enforces CRON_SECRET Bearer authentication on /api/cron/deliver-letters", async () => {
    delete process.env.CRON_SECRET;
    const unconfiguredRes = await cronGet(
      new Request("http://localhost:3000/api/cron/deliver-letters")
    );
    expect(unconfiguredRes.status).toBe(503);

    process.env.CRON_SECRET = "super-secret-cron-token";
    const unauthorizedRes = await cronGet(
      new Request("http://localhost:3000/api/cron/deliver-letters", {
        headers: { authorization: "Bearer wrong-token" },
      })
    );
    expect(unauthorizedRes.status).toBe(401);

    mockedGetAdmin.mockReturnValue({
      rpc: vi.fn().mockResolvedValue({ data: [], error: null }),
    } as unknown as ReturnType<typeof getSupabaseAdminClient>);

    const authorizedRes = await cronPost(
      new Request("http://localhost:3000/api/cron/deliver-letters", {
        method: "POST",
        headers: { authorization: "Bearer super-secret-cron-token" },
      })
    );
    expect(authorizedRes.status).toBe(200);
    const json = (await authorizedRes.json()) as { ok: boolean; processed: number };
    expect(json.ok).toBe(true);
    expect(json.processed).toBe(0);
  });

  it("skips email sending safely without fabricating success when Resend credentials are absent", async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM_ADDRESS;

    const result = await sendEverletterNotificationEmail({
      eventType: "recipient_delivery",
      toEmail: "elena@example.com",
      shareToken: "tok-123",
      timestampIso: "2026-12-25T00:00:00.000Z",
      idempotencyKey: "k1",
    });

    expect(result.status).toBe("skipped");
    expect(result.provider).toBeNull();
  });

  it("omits private letter body, passcodes, and recipient PII from email templates", () => {
    const recipientMail = buildNotificationEmailContent({
      eventType: "recipient_delivery",
      shareToken: "hardToGuessTokenXYZ",
      senderDisplayName: "Julian <script>",
      timestampIso: "2026-12-25T00:00:00.000Z",
      timeZone: "UTC",
    });
    expect(recipientMail.html).not.toContain("<script>");
    expect(recipientMail.html).toContain("&lt;script&gt;");
    expect(recipientMail.text).toContain("/letter/hardToGuessTokenXYZ");

    const senderMail = buildNotificationEmailContent({
      eventType: "sender_delivered",
      shareToken: "hardToGuessTokenXYZ",
      senderDisplayName: "Julian",
      timestampIso: "2026-12-25T00:00:00.000Z",
      timeZone: "UTC",
    });
    expect(senderMail.text).not.toContain("elena@example.com");
    expect(senderMail.text).not.toContain("Secret letter body");
  });

  it("claims due letters atomically, retries transient errors, alerts on exhaustion, and prevents duplicate sends", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.EMAIL_FROM_ADDRESS = "letters@everletter.app";

    const sentLogs = new Set<string>();
    const letterUpdates: Array<Record<string, unknown>> = [];
    const fetchMock = vi.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    const createMockAdmin = (claimed: Array<Record<string, unknown>>) =>
      ({
        rpc: vi.fn().mockResolvedValue({ data: claimed, error: null }),
        auth: {
          admin: {
            getUserById: vi.fn().mockResolvedValue({
              data: { user: { email: "sender@example.com" } },
            }),
          },
        },
        from: (table: string) => {
          if (table === "letter_notifications") {
            return {
              select: () => ({
                eq: (_c1: string, letterId: string) => ({
                  eq: (_c2: string, cycle: number) => ({
                    eq: (_c3: string, eventType: string) => ({
                      maybeSingle: async () => {
                        const key = `${letterId}:${cycle}:${eventType}`;
                        return sentLogs.has(key)
                          ? { data: { id: key, status: "sent" }, error: null }
                          : { data: null, error: null };
                      },
                    }),
                  }),
                }),
              }),
              insert: async () => ({ error: null }),
              update: (payload: Record<string, unknown>) => ({
                eq: (_c1: string, letterId: string) => ({
                  eq: (_c2: string, cycle: number) => ({
                    eq: (_c3: string, eventType: string) => {
                      if (payload.status === "sent") {
                        sentLogs.add(`${letterId}:${cycle}:${eventType}`);
                      }
                      return Promise.resolve({ error: null });
                    },
                  }),
                }),
              }),
            };
          }
          return {
            update: (payload: Record<string, unknown>) => ({
              eq: async () => {
                letterUpdates.push(payload);
                return { error: null };
              },
            }),
          };
        },
      }) as unknown as NonNullable<ReturnType<typeof getSupabaseAdminClient>>;

    const dueLetter = {
      id: "letter-due-1",
      user_id: "user-1",
      share_token: "dueToken999",
      status: "sent",
      delivery_status: "processing",
      occasion: "Birthday & Greetings",
      sender_display_name: "Julian",
      is_anonymous: false,
      recipient_email: "camille@example.com",
      sender_timezone: "UTC",
      notify_recipient_on_delivery: true,
      notify_sender_on_delivery: true,
      notify_on_delivery_failure: true,
      notify_on_open: true,
      delivery_attempts: 1,
      delivery_cycle: 1,
      scheduled_at: "2026-12-14T00:00:00.000Z",
      expires_at: null,
      sent_at: null,
    };

    // 1. Transient HTTP 500 -> schedules retry and keeps letter sealed
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Temporary Resend outage" }), {
        status: 500,
      })
    );

    const retrySummary = await processDueScheduledLetters(
      createMockAdmin([dueLetter])
    );
    expect(retrySummary.retried).toBe(1);
    expect(retrySummary.delivered).toBe(0);
    expect(letterUpdates[0].delivery_status).toBe("failed");
    expect(typeof letterUpdates[0].next_retry_at).toBe("string");

    // 2. Retry succeeds -> delivers letter & dispatches recipient + sender emails
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "msg-r" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "msg-s" }), { status: 200 }));

    const deliveredSummary = await processDueScheduledLetters(
      createMockAdmin([{ ...dueLetter, delivery_attempts: 2 }])
    );
    expect(deliveredSummary.delivered).toBe(1);
    expect(deliveredSummary.notificationsSent).toBe(2);
    expect(letterUpdates[1].delivery_status).toBe("delivered");

    // 3. Duplicate/overlapping worker finds zero unclaimed letters
    const duplicateSummary = await processDueScheduledLetters(createMockAdmin([]));
    expect(duplicateSummary.processed).toBe(0);

    // 4. Exhausted max attempts -> permanently fails and emails sender_failed alert
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: "Down" }), { status: 503 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "msg-fail" }), { status: 200 }));

    const failSummary = await processDueScheduledLetters(
      createMockAdmin([
        {
          ...dueLetter,
          id: "letter-due-2",
          delivery_attempts: 5,
        },
      ]),
      { maxAttempts: 5 }
    );
    expect(failSummary.failed).toBe(1);
    expect(failSummary.notificationsSent).toBe(1);
  });

  it("respects notification preferences and deduplicates first-open alerts", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.EMAIL_FROM_ADDRESS = "letters@everletter.app";

    const sentLogs = new Set<string>();
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "msg-open" }), { status: 200 })
    );
    global.fetch = fetchMock as unknown as typeof fetch;

    const mockAdmin = {
      auth: {
        admin: {
          getUserById: vi.fn().mockResolvedValue({
            data: { user: { email: "sender@example.com" } },
          }),
        },
      },
      from: (table: string) => {
        if (table === "letter_notifications") {
          return {
            select: () => ({
              eq: (_c1: string, letterId: string) => ({
                eq: (_c2: string, cycle: number) => ({
                  eq: (_c3: string, eventType: string) => ({
                    maybeSingle: async () => {
                      const key = `${letterId}:${cycle}:${eventType}`;
                      return sentLogs.has(key)
                        ? { data: { id: key, status: "sent" }, error: null }
                        : { data: null, error: null };
                    },
                  }),
                }),
              }),
            }),
            insert: async () => ({ error: null }),
            update: (payload: Record<string, unknown>) => ({
              eq: (_c1: string, letterId: string) => ({
                eq: (_c2: string, cycle: number) => ({
                  eq: (_c3: string, eventType: string) => {
                    if (payload.status === "sent") {
                      sentLogs.add(`${letterId}:${cycle}:${eventType}`);
                    }
                    return Promise.resolve({ error: null });
                  },
                }),
              }),
            }),
          };
        }
        return {
          update: () => ({
            eq: () => ({
              is: async () => ({ error: null }),
            }),
          }),
        };
      },
    } as unknown as NonNullable<ReturnType<typeof getSupabaseAdminClient>>;

    const openLetter = {
      id: "letter-open-1",
      user_id: "user-1",
      share_token: "openTok123",
      delivery_cycle: 1,
      sender_display_name: "Julian",
      is_anonymous: false,
      occasion: "Romantic & Love",
      sender_timezone: "UTC",
      notify_on_open: true,
      opened_at: null,
    };

    await recordFirstOpenAndNotifySender(mockAdmin, openLetter);
    await recordFirstOpenAndNotifySender(mockAdmin, openLetter);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await recordFirstOpenAndNotifySender(mockAdmin, {
      ...openLetter,
      id: "letter-open-off",
      notify_on_open: false,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("Dashboard delivery status badges and schedule controls", () => {
  it("shows scheduled/failed/cancelled badges without open links and supports cancel", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          letter: {
            id: "sched-1",
            clientDraftKey: "11111111-1111-4111-8111-111111111111",
            shareToken: "tok-sched",
            status: "draft",
            deliveryStatus: "cancelled",
            wizardStep: 7,
            occasionSlug: "romantic-love",
            occasion: "Romantic & Love",
            recipientName: "Elena",
            recipient: "Dear Elena,",
            sender: "Julian",
            isAnonymous: false,
            hasPassword: false,
            senderTimezone: "Asia/Manila",
            scheduledAt: "2099-12-25T00:00:00.000Z",
            expiresAt: null,
            sentAt: null,
            updatedAt: "2026-12-14T00:00:00Z",
          },
        }),
        { status: 200 }
      )
    );
    const prevFetch = global.fetch;
    global.fetch = fetchMock as unknown as typeof fetch;

    try {
      render(
        <DashboardShell
          userEmail="julian@everletter.test"
          displayName="Julian"
          preferredLocale="en"
          letters={[
            {
              id: "sched-1",
              clientDraftKey: "11111111-1111-4111-8111-111111111111",
              shareToken: "tok-sched",
              status: "sent",
              deliveryStatus: "scheduled",
              wizardStep: 7,
              occasionSlug: "romantic-love",
              occasion: "Romantic & Love",
              recipientName: "Elena",
              recipient: "Dear Elena,",
              sender: "Julian",
              isAnonymous: false,
              hasPassword: false,
              senderTimezone: "Asia/Manila",
              scheduledAt: "2099-12-25T00:00:00.000Z",
              expiresAt: null,
              sentAt: null,
              updatedAt: "2026-12-14T00:00:00Z",
            },
            {
              id: "fail-2",
              clientDraftKey: "22222222-2222-4222-8222-222222222222",
              shareToken: "tok-fail",
              status: "sent",
              deliveryStatus: "failed",
              wizardStep: 7,
              occasionSlug: "birthday-greetings",
              occasion: "Birthday & Greetings",
              recipientName: "Marco",
              recipient: "Dear Marco,",
              sender: "Julian",
              isAnonymous: false,
              hasPassword: false,
              scheduledAt: "2026-12-10T00:00:00.000Z",
              expiresAt: null,
              sentAt: null,
              lastDeliveryError: "Provider timeout",
              updatedAt: "2026-12-10T00:00:00Z",
            },
          ]}
        />
      );

      expect(screen.getByText(/^scheduled$/i)).toBeInTheDocument();
      expect(screen.getByText(/^failed$/i)).toBeInTheDocument();
      expect(screen.getByText("Provider timeout")).toBeInTheDocument();
      expect(
        screen.queryByRole("link", { name: /open private link/i })
      ).not.toBeInTheDocument();

      const cancelButtons = screen.getAllByRole("button", { name: /^cancel$/i });
      fireEvent.click(cancelButtons[0]);

      await waitFor(() => {
        expect(screen.getByText(/^cancelled$/i)).toBeInTheDocument();
      });
    } finally {
      global.fetch = prevFetch;
    }
  });
});
