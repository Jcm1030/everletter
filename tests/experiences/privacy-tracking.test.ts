import { describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/letters/interactions/route";
import { getSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(),
}));

const mockedGetSupabase = vi.mocked(getSupabaseServerClient);

describe("Privacy-gated recipient interaction tracking API", () => {
  it("refuses recording when track_interactions is false", async () => {
    const rpcSpy = vi.fn();
    mockedGetSupabase.mockResolvedValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: {
                id: "letter-uuid-1",
                track_interactions: false,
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

    const req = new Request("http://localhost:3000/api/letters/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shareToken: "privateShareToken123",
        elementId: "flower-1",
        elementType: "blooming_flower",
        interactionKind: "flower_bloomed",
      }),
    });

    const res = await POST(req);
    const json = (await res.json()) as { recorded: boolean; privacyProtected?: boolean };
    expect(res.status).toBe(403);
    expect(json.recorded).toBe(false);
    expect(json.privacyProtected).toBe(true);
    expect(rpcSpy).not.toHaveBeenCalled();
  });

  it("refuses recording when letter is password-locked", async () => {
    const rpcSpy = vi.fn();
    mockedGetSupabase.mockResolvedValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: {
                id: "letter-uuid-2",
                track_interactions: true,
                scheduled_at: null,
                expires_at: null,
                password_hash: "hashed-secret",
              },
              error: null,
            }),
          }),
        }),
      }),
      rpc: rpcSpy,
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const req = new Request("http://localhost:3000/api/letters/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shareToken: "lockedToken12345",
        elementId: "flower-1",
        elementType: "blooming_flower",
        interactionKind: "flower_bloomed",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(403);
    expect(rpcSpy).not.toHaveBeenCalled();
  });

  it("records interaction via RPC when track_interactions is true and letter is accessible", async () => {
    const rpcSpy = vi.fn().mockResolvedValue({ data: true, error: null });
    mockedGetSupabase.mockResolvedValue({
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

    const req = new Request("http://localhost:3000/api/letters/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shareToken: "optedInToken12345",
        elementId: "q-1",
        elementType: "question",
        interactionKind: "question_answered",
        responseText: "Sunset walk",
      }),
    });

    const res = await POST(req);
    const json = (await res.json()) as { recorded: boolean };
    expect(res.status).toBe(201);
    expect(json.recorded).toBe(true);
    expect(rpcSpy).toHaveBeenCalledWith("record_letter_interaction", {
      p_share_token: "optedInToken12345",
      p_element_id: "q-1",
      p_element_type: "question",
      p_interaction_kind: "question_answered",
      p_response_text: "Sunset walk",
    });
  });
});
