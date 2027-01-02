import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppreciationExperience } from "@/components/appreciation/appreciation-experience";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/navigation/site-header";
import { GET as getPublicAppreciation } from "@/app/api/appreciation/route";
import { POST as createDeveloperInvite } from "@/app/api/appreciation/invite/route";
import {
  POST as bootstrapOwnProfile,
  PATCH as patchOwnProfile,
} from "@/app/api/appreciation/profile/route";
import { POST as withdrawParticipation } from "@/app/api/appreciation/withdraw/route";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import {
  generateManageToken,
  hashManageToken,
  validateSupporterAvatarUpload,
} from "@/lib/support/appreciation-server";
import {
  filterQualifiedPublicPortraits,
  sanitizeAppreciationProfilePatch,
  type AppreciationPublicPortrait,
  type SupporterOwnProfile,
} from "@/lib/support/appreciation-types";

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdminClient: vi.fn(),
}));

const mockedGetServer = vi.mocked(getSupabaseServerClient);
const mockedGetAdmin = vi.mocked(getSupabaseAdminClient);

describe("Garden of Appreciation domain rules, upload validation, and privacy", () => {
  it("exposes ONLY manually CONFIRMED, explicitly consented, approved public portraits", () => {
    const filtered = filterQualifiedPublicPortraits([
      {
        id: "11111111-1111-4111-8111-111111111111",
        submissionStatus: "CONFIRMED",
        isPublic: true,
        consentGranted: true,
        publicationStatus: "APPROVED",
        participateAnonymously: false,
        displayUsername: "Elena M.",
        avatarType: "illustrated",
        avatarPreset: "rose-botanist",
        avatarSymbol: "flower",
        monogramText: null,
        hasUploadedAvatar: false,
        frameStyle: "blush-rose",
        verifiedAt: "2026-12-12T00:00:00Z",
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        submissionStatus: "PENDING",
        isPublic: true,
        consentGranted: true,
        publicationStatus: "APPROVED",
        participateAnonymously: false,
        displayUsername: "Pending User",
        avatarType: "symbolic",
        avatarPreset: null,
        avatarSymbol: "heart",
        monogramText: null,
        hasUploadedAvatar: false,
        frameStyle: "champagne-gold",
        verifiedAt: null,
      },
      {
        id: "33333333-3333-4333-8333-333333333333",
        submissionStatus: "CONFIRMED",
        isPublic: false,
        consentGranted: false,
        publicationStatus: "PRIVATE",
        participateAnonymously: false,
        displayUsername: "Private Donor",
        avatarType: "symbolic",
        avatarPreset: null,
        avatarSymbol: "star",
        monogramText: null,
        hasUploadedAvatar: false,
        frameStyle: "sage-botanical",
        verifiedAt: "2026-12-12T00:00:00Z",
      },
      {
        id: "44444444-4444-4444-8444-444444444444",
        submissionStatus: "CONFIRMED",
        isPublic: true,
        consentGranted: true,
        publicationStatus: "WITHDRAWN",
        participateAnonymously: false,
        displayUsername: "Withdrawn User",
        avatarType: "symbolic",
        avatarPreset: null,
        avatarSymbol: "flower",
        monogramText: null,
        hasUploadedAvatar: false,
        frameStyle: "ivory-oval",
        verifiedAt: "2026-12-12T00:00:00Z",
      },
      {
        id: "55555555-5555-4555-8555-555555555555",
        submissionStatus: "CONFIRMED",
        isPublic: true,
        consentGranted: true,
        publicationStatus: "APPROVED",
        participateAnonymously: true,
        displayUsername: "Hidden Real Name",
        avatarType: "uploaded",
        avatarPreset: null,
        avatarSymbol: "flower",
        monogramText: null,
        hasUploadedAvatar: true,
        frameStyle: "ivory-oval",
        verifiedAt: "2026-12-12T01:00:00Z",
      },
    ]);

    expect(filtered).toHaveLength(2);
    expect(filtered[0]?.displayName).toBe("Elena M.");
    expect(filtered[0]?.avatarType).toBe("illustrated");
    expect(filtered[0]?.frameStyle).toBe("blush-rose");

    // Anonymous participation strips custom name & uploaded photo URL
    expect(filtered[1]?.displayName).toBe("Anonymous Bloom");
    expect(filtered[1]?.isAnonymous).toBe(true);
    expect(filtered[1]?.avatarType).toBe("anonymous");
    expect(filtered[1]?.avatarImageUrl).toBeNull();
  });

  it("requires explicit publication consent before public appearance and supports symbolic/illustrated options", () => {
    const withoutConsent = sanitizeAppreciationProfilePatch({
      displayUsername: "Camille",
      isPublic: true,
      consentGranted: false,
      avatarType: "symbolic",
      avatarSymbol: "heart",
      frameStyle: "champagne-gold",
    });
    expect(withoutConsent.valid).toBe(false);

    const monogramProfile = sanitizeAppreciationProfilePatch({
      displayUsername: null,
      isPublic: true,
      consentGranted: true,
      participateAnonymously: false,
      avatarType: "symbolic",
      avatarSymbol: "monogram",
      monogramText: "cr",
      frameStyle: "sage-botanical",
    });
    expect(monogramProfile.valid).toBe(true);
    if (monogramProfile.valid) {
      expect(monogramProfile.data.monogramText).toBe("CR");
      expect(monogramProfile.data.frameStyle).toBe("sage-botanical");
    }
  });

  it("validates image upload magic bytes and size limits strictly", () => {
    const validPng = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    expect(
      validateSupporterAvatarUpload({ bytes: validPng, declaredMime: "image/png" })
        .valid
    ).toBe(true);

    const validJpeg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
    ]);
    expect(
      validateSupporterAvatarUpload({
        bytes: validJpeg,
        declaredMime: "image/jpeg",
      }).valid
    ).toBe(true);

    // Reject spoofed SVG pretending to be PNG
    const svgSpoof = new TextEncoder().encode("<svg onload=alert(1)></svg>");
    expect(
      validateSupporterAvatarUpload({
        bytes: svgSpoof,
        declaredMime: "image/png",
      }).valid
    ).toBe(false);

    // Reject oversized upload (> 2 MB)
    const oversized = new Uint8Array(2 * 1024 * 1024 + 50);
    oversized.set(validPng);
    expect(
      validateSupporterAvatarUpload({
        bytes: oversized,
        declaredMime: "image/png",
      }).valid
    ).toBe(false);
  });
});

describe("Garden of Appreciation API routes & authorization", () => {
  beforeEach(() => {
    mockedGetServer.mockReset();
    mockedGetAdmin.mockReset();
  });

  it("returns public portraits without payment amounts or references on GET /api/appreciation", async () => {
    mockedGetServer.mockResolvedValue({
      from: (table: string) => {
        expect(table).toBe("appreciation_garden_public");
        return {
          select: () => ({
            order: () => ({
              limit: async () => ({
                data: [
                  {
                    id: "11111111-1111-4111-8111-111111111111",
                    display_name: "Mateo V.",
                    is_anonymous: false,
                    avatar_type: "symbolic",
                    avatar_preset: null,
                    avatar_symbol: "star",
                    monogram_text: null,
                    has_uploaded_avatar: false,
                    frame_style: "champagne-gold",
                    verified_at: "2026-12-12T03:00:00Z",
                  },
                ],
                error: null,
              }),
            }),
          }),
        };
      },
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const res = await getPublicAppreciation();
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      portraits: AppreciationPublicPortrait[];
    };
    expect(json.portraits).toHaveLength(1);
    expect(json.portraits[0]?.displayName).toBe("Mateo V.");
    expect(JSON.stringify(json)).not.toMatch(/amount|maya|reference|phone/i);
  });

  it("denies unauthorized profile updates and allows token-verified update & withdrawal", async () => {
    mockedGetServer.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: null }, error: null }) },
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);
    mockedGetAdmin.mockReturnValue(null);

    const unauthPatch = await patchOwnProfile(
      new Request("http://localhost:3000/api/appreciation/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: true, consentGranted: true }),
      })
    );
    expect(unauthPatch.status).toBe(401);

    const rawToken = generateManageToken();
    const tokenHash = hashManageToken(rawToken);

    const baseRow = {
      id: "66666666-6666-4666-8666-666666666666",
      submission_id: "77777777-7777-4777-8777-777777777777",
      user_id: null,
      manage_token_hash: tokenHash,
      display_username: "Aria",
      participate_anonymously: false,
      is_public: false,
      consent_granted: false,
      publication_status: "PRIVATE",
      avatar_type: "symbolic",
      avatar_preset: null,
      avatar_symbol: "flower",
      monogram_text: null,
      avatar_image_path: null,
      frame_style: "champagne-gold",
      updated_at: "2026-12-12T04:00:00Z",
    };

    const updateSpy = vi.fn().mockImplementation((patch: Record<string, unknown>) => ({
      eq: () => ({
        select: () => ({
          maybeSingle: async () => ({
            data: { ...baseRow, ...patch },
            error: null,
          }),
        }),
      }),
    }));

    mockedGetAdmin.mockReturnValue({
      from: (table: string) => {
        if (table === "supporter_profiles") {
          return {
            select: () => ({
              eq: () => ({
                maybeSingle: async () => ({ data: baseRow, error: null }),
              }),
            }),
            update: updateSpy,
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
    } as unknown as ReturnType<typeof getSupabaseAdminClient>);

    const ownRes = await bootstrapOwnProfile(
      new Request("http://localhost:3000/api/appreciation/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ manageToken: rawToken }),
      })
    );
    expect(ownRes.status).toBe(200);
    expect(ownRes.headers.get("set-cookie")).toContain("HttpOnly");
    expect(ownRes.headers.get("set-cookie")).toContain("Path=/api/appreciation");
    const ownJson = (await ownRes.json()) as { profile: SupporterOwnProfile };
    expect(ownJson.profile.verificationStatus).toBe("CONFIRMED");

    const patchRes = await patchOwnProfile(
      new Request("http://localhost:3000/api/appreciation/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-supporter-token": rawToken,
        },
        body: JSON.stringify({
          displayUsername: "Aria L.",
          isPublic: true,
          consentGranted: true,
          avatarType: "illustrated",
          avatarPreset: "ivory-poet",
          avatarSymbol: "flower",
          frameStyle: "ivory-oval",
        }),
      })
    );
    expect(patchRes.status).toBe(200);
    const patchJson = (await patchRes.json()) as { profile: SupporterOwnProfile };
    expect(patchJson.profile.isPublic).toBe(true);
    expect(patchJson.profile.publicationStatus).toBe("APPROVED");
    expect(patchJson.profile.frameStyle).toBe("ivory-oval");

    const withdrawRes = await withdrawParticipation(
      new Request("http://localhost:3000/api/appreciation/withdraw", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-supporter-token": rawToken,
        },
        body: JSON.stringify({}),
      })
    );
    expect(withdrawRes.status).toBe(200);
    const withdrawJson = (await withdrawRes.json()) as {
      withdrawn: boolean;
      profile: SupporterOwnProfile;
    };
    expect(withdrawJson.withdrawn).toBe(true);
    expect(withdrawJson.profile.isPublic).toBe(false);
    expect(withdrawJson.profile.publicationStatus).toBe("WITHDRAWN");
  });

  it("restricts developer invitation link generation to CONFIRMED submissions by verified developer", async () => {
    process.env.EVERLETTER_DEVELOPER_EMAIL = "dev@everletter.test";
    mockedGetServer.mockResolvedValue({
      auth: {
        getUser: async () => ({
          data: {
            user: {
              id: "user-regular",
              email: "regular@everletter.test",
              email_confirmed_at: "2026-01-01T00:00:00Z",
            },
          },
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

    const forbidden = await createDeveloperInvite(
      new Request("http://localhost:3000/api/appreciation/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: "11111111-1111-4111-8111-111111111111",
        }),
      })
    );
    expect(forbidden.status).toBe(403);
  });
});

describe("Garden of Appreciation 3D/2D UI, Profile Editor & Navigation", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        portraits: [
          {
            id: "11111111-1111-4111-8111-111111111111",
            displayName: "Camille R.",
            isAnonymous: false,
            avatarType: "illustrated",
            avatarPreset: "rose-botanist",
            avatarSymbol: "flower",
            monogramText: null,
            avatarImageUrl: null,
            frameStyle: "blush-rose",
            verifiedAt: "2026-12-12T02:00:00Z",
          },
        ],
        profile: {
          id: "11111111-1111-4111-8111-111111111111",
          submissionId: "99999999-9999-4999-8999-999999999999",
          verificationStatus: "CONFIRMED",
          displayUsername: "Camille R.",
          participateAnonymously: false,
          isPublic: false,
          consentGranted: false,
          publicationStatus: "PRIVATE",
          avatarType: "illustrated",
          avatarPreset: "rose-botanist",
          avatarSymbol: "flower",
          monogramText: null,
          hasUploadedAvatar: false,
          avatarImageUrl: null,
          frameStyle: "blush-rose",
          updatedAt: "2026-12-12T02:00:00Z",
        },
      }),
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("renders Garden 2D fallback when WebGL is unavailable, inspects portraits, and edits/withdraws profile safely", async () => {
    render(
      <AppreciationExperience
        initialPortraits={[
          {
            id: "11111111-1111-4111-8111-111111111111",
            displayName: "Camille R.",
            isAnonymous: false,
            avatarType: "illustrated",
            avatarPreset: "rose-botanist",
            avatarSymbol: "flower",
            monogramText: null,
            avatarImageUrl: null,
            frameStyle: "blush-rose",
            verifiedAt: "2026-12-12T02:00:00Z",
          },
        ]}
        initialOwnProfile={{
          id: "11111111-1111-4111-8111-111111111111",
          submissionId: "99999999-9999-4999-8999-999999999999",
          verificationStatus: "CONFIRMED",
          displayUsername: "Camille R.",
          participateAnonymously: false,
          isPublic: true,
          consentGranted: true,
          publicationStatus: "APPROVED",
          avatarType: "illustrated",
          avatarPreset: "rose-botanist",
          avatarSymbol: "flower",
          monogramText: null,
          hasUploadedAvatar: false,
          avatarImageUrl: null,
          frameStyle: "blush-rose",
          updatedAt: "2026-12-12T02:00:00Z",
        }}
      />
    );

    // Falls back cleanly to 2D Appreciation Wall in non-WebGL environment
    await waitFor(() => {
      expect(screen.getByTestId("garden-2d-fallback")).toBeInTheDocument();
    });

    // Clear Return to main website navigation link exists
    const returnLink = screen.getByRole("link", {
      name: /return to main website/i,
    });
    expect(returnLink).toHaveAttribute("href", "/");

    // Tap supporter portrait medallion to view inspection card
    fireEvent.click(screen.getByRole("button", { name: /camille r\./i }));
    expect(
      screen.getByRole("dialog", { name: /portrait details for camille r\./i })
    ).toBeInTheDocument();
    expect(screen.queryByText(/PHP|MAYA/i)).not.toBeInTheDocument();

    // Return to overview closes the inspection card cleanly
    fireEvent.click(screen.getByRole("button", { name: /return to overview/i }));
    expect(
      screen.queryByRole("dialog", { name: /portrait details for camille r\./i })
    ).not.toBeInTheDocument();

    // Open Portraits directory drawer and close cleanly via Escape
    fireEvent.click(screen.getByRole("button", { name: /portraits \(1\)/i }));
    expect(
      screen.getByLabelText("Garden portrait directory")
    ).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(
      screen.queryByLabelText("Garden portrait directory")
    ).not.toBeInTheDocument();

    // Open Supporter Portrait Studio editor
    fireEvent.click(screen.getByRole("button", { name: /customize portrait/i }));
    expect(screen.getByText("Supporter Portrait Studio")).toBeInTheDocument();
    expect(screen.getByText("Live Garden Preview")).toBeInTheDocument();

    // Withdraw public participation
    fireEvent.click(
      screen.getByRole("button", { name: /withdraw public participation/i })
    );
    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/withdrawn/i);
    });
  });

  it("includes Garden of Appreciation links in site header and footer navigation", () => {
    render(
      <>
        <SiteHeader locale="en" />
        <SiteFooter locale="en" />
      </>
    );

    const headerLink = screen.getByRole("link", { name: "Appreciation" });
    expect(headerLink).toHaveAttribute("href", "/appreciation");

    const footerLink = screen.getByRole("link", {
      name: "Garden of Appreciation",
    });
    expect(footerLink).toHaveAttribute("href", "/appreciation");
  });
});
