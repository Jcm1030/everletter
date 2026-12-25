import { describe, expect, it } from "vitest";
import { getClientIpFromRequest } from "@/lib/security/rate-limit";
import {
  extractManageToken,
  mapSupporterProfileRow,
} from "@/lib/support/appreciation-server";

describe("trusted client IP extraction", () => {
  it("uses the Vercel edge address and validates it", () => {
    const request = new Request("https://everletter.example/api/test", {
      headers: { "x-vercel-forwarded-for": "203.0.113.8, 10.0.0.1" },
    });
    expect(getClientIpFromRequest(request)).toBe("203.0.113.8");
  });

  it("does not trust generic client-supplied forwarding headers", () => {
    const request = new Request("https://everletter.example/api/test", {
      headers: {
        "x-forwarded-for": "198.51.100.25",
        "x-real-ip": "198.51.100.26",
        "cf-connecting-ip": "198.51.100.27",
      },
    });
    expect(getClientIpFromRequest(request)).toBe("unknown");
  });

  it("ignores malformed edge address values", () => {
    const request = new Request("https://everletter.example/api/test", {
      headers: {
        "x-vercel-forwarded-for": "attacker-controlled-value",
        "cf-connecting-ip": "203.0.113.90",
      },
    });
    expect(getClientIpFromRequest(request)).toBe("unknown");
  });
});

describe("supporter management credential transport", () => {
  it("does not accept management credentials from arbitrary API query strings", async () => {
    const request = new Request(
      "https://everletter.example/api/appreciation/avatar/66666666-6666-4666-8666-666666666666?token=some-long-management-token-value"
    );
    await expect(extractManageToken(request)).resolves.toBeNull();
  });
});

describe("supporter avatar URL privacy", () => {
  it("never embeds a management token in the returned avatar URL", () => {
    const profile = mapSupporterProfileRow(
      {
        id: "66666666-6666-4666-8666-666666666666",
        submission_id: "77777777-7777-4777-8777-777777777777",
        avatar_image_path:
          "profile-66666666-6666-4666-8666-666666666666/66666666-6666-4666-8666-666666666666-88888888-8888-4888-8888-888888888888.jpg",
        updated_at: "2026-12-12T04:00:00Z",
      },
      "CONFIRMED",
      "sensitive-management-token-value",
    );

    expect(profile.avatarImageUrl).toBe(
      "/api/appreciation/avatar/66666666-6666-4666-8666-666666666666"
    );
    expect(profile.avatarImageUrl).not.toContain("token=");
  });
});
