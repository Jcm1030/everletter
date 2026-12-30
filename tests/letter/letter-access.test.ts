import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveLetterByToken } from "@/lib/letters/access";
import {
  isSafeMediaUrl,
  sanitizeLetterReturnPath,
} from "@/lib/letters/types";
import { getSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(),
}));

describe("Letter return path & media URL security", () => {
  it("sanitizes returnHref and blocks external/protocol-relative redirects", () => {
    expect(sanitizeLetterReturnPath("/templates")).toBe("/templates");
    expect(sanitizeLetterReturnPath("/create?occasion=romantic-love")).toBe(
      "/create?occasion=romantic-love"
    );
    expect(sanitizeLetterReturnPath("//evil.com", "/templates")).toBe(
      "/templates"
    );
    expect(sanitizeLetterReturnPath("/\\evil.com", "/templates")).toBe(
      "/templates"
    );
    expect(sanitizeLetterReturnPath("https://evil.com", "/templates")).toBe(
      "/templates"
    );
    expect(sanitizeLetterReturnPath("/templates\r\n", "/templates")).toBe(
      "/templates"
    );
  });

  it("allows only HTTPS or relative internal image URLs", () => {
    expect(isSafeMediaUrl("https://cdn.example.com/photo.jpg")).toBe(true);
    expect(isSafeMediaUrl("/images/keepsake.jpg")).toBe(true);
    expect(isSafeMediaUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeMediaUrl("data:text/html,<script>alert(1)</script>")).toBe(
      false
    );
    expect(isSafeMediaUrl("http://insecure.example.com/a.jpg")).toBe(false);
    expect(isSafeMediaUrl("//evil.com/a.jpg")).toBe(false);
  });
});

describe("Server-side letter access resolver", () => {
  beforeEach(() => {
    vi.mocked(getSupabaseServerClient).mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("grants curated public showcase tokens", async () => {
    const result = await resolveLetterByToken("romantic-love");
    expect(result.status).toBe("granted");
    if (result.status === "granted") {
      expect(result.isPreviewShowcase).toBe(true);
      expect(result.letter.sender).toBe("Julian");
      expect(result.letter.body).toContain("\n");
    }
  });

  it("rejects malformed or private tokens when backend is unconfigured without exposing content", async () => {
    vi.mocked(getSupabaseServerClient).mockResolvedValue(null);

    const invalid = await resolveLetterByToken("../secret");
    expect(invalid.status).toBe("unavailable");

    const privateUnconfigured = await resolveLetterByToken(
      "private-token-9f8e7d6c"
    );
    expect(privateUnconfigured.status).toBe("unavailable");
  });

  it("blocks scheduled future letters, expired letters, and password-protected letters before exposing content", async () => {
    const futureDate = new Date(Date.now() + 86_400_000).toISOString();
    const pastDate = new Date(Date.now() - 86_400_000).toISOString();

    const makeMockClient = (row: Record<string, unknown>) =>
      ({
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: row, error: null }),
            }),
          }),
        }),
      }) as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>;

    // Scheduled in the future -> hidden
    vi.mocked(getSupabaseServerClient).mockResolvedValue(
      makeMockClient({
        id: "letter-1",
        body: "TOP SECRET FUTURE LETTER",
        scheduled_at: futureDate,
        expires_at: null,
        password_hash: null,
      })
    );
    const scheduledResult = await resolveLetterByToken("secret-token-111");
    expect(scheduledResult).toMatchObject({
      status: "unavailable",
      reason: "scheduled",
    });

    // Expired -> hidden
    vi.mocked(getSupabaseServerClient).mockResolvedValue(
      makeMockClient({
        id: "letter-2",
        body: "EXPIRED PRIVATE LETTER",
        scheduled_at: null,
        expires_at: pastDate,
        password_hash: null,
      })
    );
    const expiredResult = await resolveLetterByToken("secret-token-222");
    expect(expiredResult).toMatchObject({
      status: "unavailable",
      reason: "expired",
    });

    // Password locked -> hidden
    vi.mocked(getSupabaseServerClient).mockResolvedValue(
      makeMockClient({
        id: "letter-3",
        body: "PASSWORD LOCKED LETTER",
        scheduled_at: null,
        expires_at: null,
        password_hash: "$2a$10$hash",
      })
    );
    const passwordResult = await resolveLetterByToken("secret-token-333");
    expect(passwordResult).toMatchObject({
      status: "unavailable",
      reason: "access_denied",
    });
  });

  it("falls back to get_shared_letter_by_token RPC when anon table read fails with 42501", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: [
        {
          id: "letter-rpc-1",
          share_token: "MUAO8DvalidShareToken",
          status: "sent",
          delivery_status: "delivered",
          occasion: "Anniversary & Monthsary",
          sender_display_name: "With my love",
          recipient_salutation: "Dear yannie,",
          closing_line: "Always,",
          body: "Happy anniversary!",
          paper_tone: "ivory",
          theme_config: {},
          interactive_elements: [],
          photos: [],
          media_items: [],
          allow_media_downloads: false,
          music_provider: null,
          music_url: null,
          track_interactions: false,
          notify_on_open: false,
          scheduled_at: null,
          expires_at: null,
          has_password: false,
        },
      ],
      error: null,
    });

    vi.mocked(getSupabaseServerClient).mockResolvedValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: null,
              error: {
                code: "42501",
                message: "permission denied for table letters",
              },
            }),
          }),
        }),
      }),
      rpc,
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const result = await resolveLetterByToken("MUAO8DvalidShareToken");
    expect(rpc).toHaveBeenCalledWith("get_shared_letter_by_token", {
      p_share_token: "MUAO8DvalidShareToken",
    });
    expect(result.status).toBe("granted");
    if (result.status === "granted") {
      expect(result.letter.body).toBe("Happy anniversary!");
    }
  });
});
