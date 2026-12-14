import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as unlockLetter } from "@/app/api/letters/unlock/route";
import { POST as recordInteraction } from "@/app/api/letters/interactions/route";
import {
  createUnlockCookieValue,
  getUnlockCookieName,
  readUnlockCookie,
  verifyLetterPasscode,
  verifyUnlockCookieValue,
} from "@/lib/letters/passcode";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdminClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

const mockedGetAdmin = vi.mocked(getSupabaseAdminClient);
const mockedGetServer = vi.mocked(getSupabaseServerClient);

function makeScryptHash(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

describe("Letter passcode hashing, unlock cookie signing, and recipient verification", () => {
  beforeEach(() => {
    mockedGetAdmin.mockReset();
    mockedGetServer.mockReset();
    vi.unstubAllEnvs();
  });

  it("verifies scrypt passcodes in constant time and rejects invalid hashes", () => {
    const storedHash = makeScryptHash("Moonlight-2026");

    expect(verifyLetterPasscode("Moonlight-2026", storedHash)).toBe(true);
    expect(verifyLetterPasscode("wrong-passcode", storedHash)).toBe(false);
    expect(verifyLetterPasscode("", storedHash)).toBe(false);
    expect(verifyLetterPasscode("Moonlight-2026", "malformed-hash")).toBe(
      false
    );
  });

  it("signs unlock cookies bound to token + password hash and invalidates tampered or rotated cookies", () => {
    const hashV1 = makeScryptHash("FirstSecret!");
    const hashV2 = makeScryptHash("SecondSecret!");
    const token = "private-token-999";

    const cookieVal = createUnlockCookieValue(token, hashV1);
    expect(cookieVal).toBeTruthy();

    expect(verifyUnlockCookieValue(token, hashV1, cookieVal)).toBe(true);
    expect(verifyUnlockCookieValue("other-token", hashV1, cookieVal)).toBe(
      false
    );
    expect(verifyUnlockCookieValue(token, hashV2, cookieVal)).toBe(false);
    expect(verifyUnlockCookieValue(token, hashV1, `${cookieVal}tamper`)).toBe(
      false
    );
  });

  it("POST /api/letters/unlock rejects wrong passcode and issues HttpOnly cookie on match", async () => {
    const storedHash = makeScryptHash("GardenRose88");

    mockedGetAdmin.mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: {
                id: "letter-locked-1",
                status: "sent",
                scheduled_at: null,
                expires_at: null,
                password_hash: storedHash,
              },
              error: null,
            }),
          }),
        }),
      }),
    } as unknown as ReturnType<typeof getSupabaseAdminClient>);

    const badReq = new Request("http://localhost:3000/api/letters/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shareToken: "lockedShareToken123",
        passcode: "WrongGuess",
      }),
    });
    const badRes = await unlockLetter(badReq);
    expect(badRes.status).toBe(401);

    const goodReq = new Request("http://localhost:3000/api/letters/unlock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shareToken: "lockedShareToken123",
        passcode: "GardenRose88",
      }),
    });
    const goodRes = await unlockLetter(goodReq);
    expect(goodRes.status).toBe(200);
    const setCookieHeader = goodRes.headers.get("set-cookie") ?? "";
    expect(setCookieHeader).toContain(
      getUnlockCookieName("lockedShareToken123")
    );
    expect(setCookieHeader.toLowerCase()).toContain("httponly");
  });

  it("POST /api/letters/interactions records opted-in events for passcode-unlocked recipients via admin client", async () => {
    const storedHash = makeScryptHash("GardenRose88");
    const validCookie = createUnlockCookieValue(
      "lockedShareToken123",
      storedHash
    );
    const { cookies } = await import("next/headers");
    vi.mocked(cookies).mockResolvedValue({
      get: (name: string) =>
        name === getUnlockCookieName("lockedShareToken123") && validCookie
          ? { name, value: validCookie }
          : undefined,
    } as unknown as Awaited<ReturnType<typeof cookies>>);

    expect(await readUnlockCookie("lockedShareToken123")).toBe(validCookie);

    const insertSpy = vi.fn().mockResolvedValue({ error: null });
    mockedGetAdmin.mockReturnValue({
      from: (table: string) => {
        if (table === "letter_interactions") {
          return { insert: insertSpy };
        }
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: "letter-locked-1",
                  status: "sent",
                  track_interactions: true,
                  scheduled_at: null,
                  expires_at: null,
                  password_hash: storedHash,
                },
                error: null,
              }),
            }),
          }),
        };
      },
    } as unknown as ReturnType<typeof getSupabaseAdminClient>);

    const req = new Request("http://localhost:3000/api/letters/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shareToken: "lockedShareToken123",
        elementId: "letter-locked-1",
        elementType: "letter",
        interactionKind: "letter_opened",
      }),
    });

    const res = await recordInteraction(req);
    expect(res.status).toBe(201);
    expect(insertSpy).toHaveBeenCalledWith({
      letter_id: "letter-locked-1",
      element_id: "letter-locked-1",
      element_type: "letter",
      interaction_kind: "letter_opened",
      response_text: null,
    });
  });
});
