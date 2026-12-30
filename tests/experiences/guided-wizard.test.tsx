import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as saveOrSendLetter, GET as listLetters } from "@/app/api/letters/route";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { LetterComposerPreview } from "@/components/studio/letter-composer-preview";
import { resolveLetterByToken } from "@/lib/letters/access";
import {
  getSmartMomentSuggestions,
  sanitizeGuidedLetterPayload,
  validateBeforeSending,
} from "@/lib/letters/drafts";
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

const mockedGetSupabase = vi.mocked(getSupabaseServerClient);

describe("Guided 7-stage letter creation wizard UI", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("shows step progress, preserves data across navigation, validates required fields, and skips optional stages", () => {
    render(<LetterComposerPreview />);

    // Step 1: Occasion
    expect(screen.getByText(/step 1 of 7/i)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /birthday & greetings/i })
    );
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));

    // Step 2: Details (blocks empty recipient/sender, preserves values)
    expect(screen.getByText(/step 2 of 7/i)).toBeInTheDocument();
    const recipientInput = screen.getByLabelText(/recipient name or nickname/i);
    const salutationInput = screen.getByLabelText(/salutation/i);
    const senderInput = screen.getByLabelText(/your signature/i);

    fireEvent.change(salutationInput, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/recipient/i);

    fireEvent.change(recipientInput, { target: { value: "Clara" } });
    fireEvent.change(salutationInput, { target: { value: "Dearest Clara," } });
    fireEvent.change(senderInput, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/sender signature/i);

    fireEvent.change(senderInput, { target: { value: "Milo" } });
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));

    // Step 3: Experience Selection -> Continue to Step 4
    expect(screen.getByText(/step 3 of 7/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));

    // Step 4: Write the Letter (blocks empty body)
    expect(screen.getByText(/step 4 of 7/i)).toBeInTheDocument();
    const bodyInput = screen.getByLabelText(/your letter/i);
    fireEvent.change(bodyInput, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/heartfelt words/i);

    fireEvent.change(bodyInput, {
      target: { value: "Happy birthday Clara! Wishing you endless light." },
    });
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));

    // Step 5: Optional Personalization & Media -> Skip
    expect(screen.getByText(/step 5 of 7/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /skip to interactive moments/i })
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /skip to interactive moments/i })
    );

    // Step 6: Optional Interactive Moments -> Smart suggestions tailored to Birthday & not auto-added
    expect(screen.getByText(/step 6 of 7/i)).toBeInTheDocument();
    expect(screen.getByText("Birthday Wishes")).toBeInTheDocument();
    expect(
      screen.getByText(/no interactive elements added yet/i)
    ).toBeInTheDocument();

    // Explicitly accept one suggestion
    const addButtons = screen.getAllByRole("button", { name: /add to letter/i });
    fireEvent.click(addButtons[0]);
    expect(screen.getByText(/1\. birthday gift/i)).toBeInTheDocument();

    // Skip/Continue to Step 7
    fireEvent.click(
      screen.getByRole("button", { name: /skip to preview & send/i })
    );

    // Step 7: Preview, Delivery Settings & Explicit Send Confirmation
    expect(screen.getByText(/step 7 of 7/i)).toBeInTheDocument();
    expect(
      screen.getByText("Happy birthday Clara! Wishing you endless light.")
    ).toBeInTheDocument();

    // Explicit send confirmation required
    fireEvent.click(
      screen.getByRole("button", { name: /seal & send letter/i })
    );
    expect(
      screen.getByText(/confirm sealing & creating your private link/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /confirm & send letter/i })
    ).toBeInTheDocument();

    // Navigating back preserves earlier inputs
    fireEvent.click(screen.getByRole("button", { name: /^back$/i }));
    expect(screen.getByText(/step 6 of 7/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /details/i }));
    expect(
      (screen.getByLabelText(/recipient name or nickname/i) as HTMLInputElement)
        .value
    ).toBe("Clara");
  });

  it("handles contextual hint dismissal without reappearing in session and floating help toggle", () => {
    render(<LetterComposerPreview />);

    expect(
      screen.getByText(/choose the occasion that best describes your letter/i)
    ).toBeInTheDocument();

    // Dismiss hint on Step 1
    fireEvent.click(
      screen.getByRole("button", { name: /dismiss hint for step 1/i })
    );
    expect(
      screen.queryByText(/choose the occasion that best describes your letter/i)
    ).not.toBeInTheDocument();

    // Move to Step 2 and back to Step 1 -> Step 1 hint remains dismissed
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    expect(
      screen.getByText(/use their name or a nickname they love/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^back$/i }));
    expect(
      screen.queryByText(/choose the occasion that best describes your letter/i)
    ).not.toBeInTheDocument();

    // Floating help opens and can restore dismissed hints
    fireEvent.click(
      screen.getByRole("button", { name: /need writing help\?/i })
    );
    expect(
      screen.getByRole("dialog", { name: /letter studio help/i })
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /show dismissed hints again/i })
    );
    fireEvent.click(
      screen.getByRole("button", { name: /close studio guide/i })
    );
    expect(
      screen.getByText(/choose the occasion that best describes your letter/i)
    ).toBeInTheDocument();
  });

  it("persists and restores active wizardStep and entered fields across reloads", () => {
    const { unmount } = render(<LetterComposerPreview />);

    fireEvent.click(screen.getByRole("button", { name: /best friends/i }));
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.change(screen.getByLabelText(/recipient name or nickname/i), {
      target: { value: "Sam" },
    });
    fireEvent.change(screen.getByLabelText(/your signature/i), {
      target: { value: "Alex" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));

    unmount();

    render(<LetterComposerPreview />);
    expect(screen.getByText(/step 3 of 7/i)).toBeInTheDocument();
    const saved = JSON.parse(
      window.localStorage.getItem("everletter:studio-draft") || "{}"
    );
    expect(saved.wizardStep).toBe(3);
    expect(saved.recipientName).toBe("Sam");
    expect(saved.occasionSlug).toBe("best-friends");
  });

  it("defaults to guided 2D studio, warns cleanly on invalid preset query params, supports mobile preview sheet, ThemeCustomizer accordions, categorized keepsakes, and Pre-Send Summary", () => {
    render(<LetterComposerPreview initialPresetSlug="non-existent-preset" />);

    // Guided 2D studio is active by default (no 3D Writing Room forced)
    expect(screen.getByText(/step 1 of 7/i)).toBeInTheDocument();
    expect(
      screen.queryByLabelText(/^full-screen 3d writing room$/i)
    ).not.toBeInTheDocument();

    // Invalid preset parameter displays dismissible status notice
    const statusNotice = screen.getByRole("status");
    expect(statusNotice).toHaveTextContent(/could not find that requested preset/i);
    fireEvent.click(screen.getByRole("button", { name: /^dismiss$/i }));
    expect(
      screen.queryByText(/could not find that requested preset/i)
    ).not.toBeInTheDocument();

    // Advance to Stage 4 (Write) and verify single Live look landmark + Mobile Preview Sheet
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    expect(screen.getByText(/step 4 of 7/i)).toBeInTheDocument();
    expect(screen.getAllByLabelText(/live look/i)).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: /preview sheet/i }));
    expect(
      screen.getByRole("dialog", { name: /live stationery preview/i })
    ).toBeInTheDocument();
    // Still only ONE aside[aria-label="Live look"] landmark in the DOM
    expect(screen.getAllByLabelText(/live look/i)).toHaveLength(1);

    fireEvent.click(
      screen.getByRole("button", { name: /close live stationery preview/i })
    );
    expect(
      screen.queryByRole("dialog", { name: /live stationery preview/i })
    ).not.toBeInTheDocument();

    // Stage 5: 5 ThemeCustomizer accordion groups + Media storage summary note
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    expect(screen.getByText(/step 5 of 7/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /overall style/i })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(screen.getByRole("button", { name: /typography/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /paper & decoration/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /envelope & seal/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /motion & atmosphere/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/device uploads save privately to your account storage/i)
    ).toBeInTheDocument();

    // Toggle an accordion closed and back open
    const typographyBtn = screen.getByRole("button", { name: /typography/i });
    fireEvent.click(typographyBtn);
    expect(typographyBtn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(typographyBtn);
    expect(typographyBtn).toHaveAttribute("aria-expanded", "true");

    // Stage 6: Categorized InteractiveElementsBuilder groups + recipient callout
    fireEvent.click(
      screen.getByRole("button", { name: /skip to interactive moments/i })
    );
    expect(screen.getByText(/step 6 of 7/i)).toBeInTheDocument();
    expect(screen.getByText(/notes & prompts/i)).toBeInTheDocument();
    expect(screen.getByText(/reveals & flowers/i)).toBeInTheDocument();
    expect(screen.getByText(/gifts & adventures/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^flip card$/i }));
    expect(screen.getByText(/what your recipient does:/i)).toBeInTheDocument();

    // Stage 7: Pre-Send Summary Checklist
    fireEvent.click(
      screen.getByRole("button", { name: /skip to preview & send/i })
    );
    expect(screen.getByText(/step 7 of 7/i)).toBeInTheDocument();
    expect(screen.getByText(/pre-send summary/i)).toBeInTheDocument();
    expect(
      screen.getByText(
        /link-only \(no passcode\) · immediate delivery on confirm/i
      )
    ).toBeInTheDocument();
  });
});

describe("Smart suggestions, draft validation, API deduplication, and draft privacy", () => {
  beforeEach(() => {
    mockedGetSupabase.mockReset();
  });

  it("adapts suggestions by occasion cleanly", () => {
    const anniv = getSmartMomentSuggestions("anniversary-monthsary", null);
    expect(anniv.map((s) => s.label)).toContain("Reasons I Love You");

    const bff = getSmartMomentSuggestions("best-friends", null);
    expect(bff.map((s) => s.label)).toContain("Inside Jokes");

    const justBecause = getSmartMomentSuggestions("just-because", null);
    expect(justBecause.map((s) => s.label)).toContain("Secret Message");
  });

  it("rejects browser-only blob audio or mismatched expiration dates before sending", () => {
    const errors = validateBeforeSending({
      occasionSlug: "romantic-love",
      recipientName: "Elena",
      recipient: "Dear Elena,",
      sender: "Julian",
      body: "Always thinking of you.",
      mediaItems: [{ id: "m1", kind: "audio", url: "blob:http://localhost/1" }],
      scheduledAt: "2026-12-25T10:00",
      expiresAt: "2026-12-20T10:00",
      letterPassword: "12",
    });

    expect(errors.length).toBeGreaterThanOrEqual(3);
  });

  it("blocks draft letters from public recipient resolution", async () => {
    mockedGetSupabase.mockResolvedValue({
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: {
                id: "draft-1",
                status: "draft",
                body: "Unfinished private draft",
                scheduled_at: null,
                expires_at: null,
                password_hash: null,
              },
              error: null,
            }),
          }),
        }),
      }),
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const res = await resolveLetterByToken("unpublished-draft-token");
    expect(res).toMatchObject({ status: "unavailable", reason: "not_found" });
  });

  it("prevents duplicate draft rows using clientDraftKey and strips password_hash from JSON output", async () => {
    const updateSingle = vi.fn().mockResolvedValue({
      data: {
        id: "33333333-3333-4333-8333-333333333333",
        share_token: "abc123token",
        status: "sent",
        wizard_step: 7,
        client_draft_key: "11111111-1111-4111-8111-111111111111",
        occasion_slug: "romantic-love",
        occasion: "Romantic & Love",
        creation_mode: "custom",
        preset_slug: null,
        recipient_name: "Elena",
        recipient_salutation: "Dear Elena,",
        body: "Sealed with love.",
        closing_line: "Always,",
        sender_display_name: "Julian",
        is_anonymous: false,
        paper_tone: "ivory",
        theme_config: {},
        interactive_elements: [],
        media_items: [],
        music_provider: null,
        music_url: null,
        track_interactions: false,
        notify_on_open: true,
        scheduled_at: null,
        expires_at: null,
        password_hash: "salt:hashed",
        sent_at: "2026-12-10T00:00:00Z",
        updated_at: "2026-12-10T00:00:00Z",
      },
      error: null,
    });

    mockedGetSupabase.mockResolvedValue({
      auth: {
        getUser: async () => ({
          data: { user: { id: "user-1" } },
          error: null,
        }),
      },
      from: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: "33333333-3333-4333-8333-333333333333",
                  share_token: "abc123token",
                  status: "draft",
                  sent_at: null,
                  password_hash: null,
                },
                error: null,
              }),
            }),
          }),
        }),
        update: (payload: Record<string, unknown>) => {
          // Ensure raw password is never stored; hashed instead
          expect(typeof payload.password_hash).toBe("string");
          expect(payload.password_hash).not.toBe("Secret123");
          // authenticated role has INSERT (not UPDATE) grant on immutable client_draft_key
          expect(payload).not.toHaveProperty("client_draft_key");
          return {
            eq: () => ({
              eq: () => ({
                select: () => ({
                  single: updateSingle,
                }),
              }),
            }),
          };
        },
      }),
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);

    const sanitized = sanitizeGuidedLetterPayload({
      action: "send",
      clientDraftKey: "11111111-1111-4111-8111-111111111111",
      wizardStep: 7,
      occasionSlug: "romantic-love",
      recipientName: "Elena",
      recipient: "Dear Elena,",
      body: "Sealed with love.",
      closing: "Always,",
      sender: "Julian",
      letterPassword: "Secret123",
    });
    expect(sanitized.valid).toBe(true);

    const res = await saveOrSendLetter(
      new Request("http://localhost:3000/api/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          clientDraftKey: "11111111-1111-4111-8111-111111111111",
          wizardStep: 7,
          occasionSlug: "romantic-love",
          recipientName: "Elena",
          recipient: "Dear Elena,",
          body: "Sealed with love.",
          closing: "Always,",
          sender: "Julian",
          letterPassword: "Secret123",
        }),
      })
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      shareUrl: string;
      letter: Record<string, unknown>;
    };
    expect(json.shareUrl).toBe("/letter/abc123token");
    expect(json.letter.hasPassword).toBe(true);
    expect("password_hash" in json.letter).toBe(false);

    // Unauthenticated GET returns 401
    mockedGetSupabase.mockResolvedValue({
      auth: {
        getUser: async () => ({ data: { user: null }, error: null }),
      },
    } as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>);
    const unauthGet = await listLetters(
      new Request("http://localhost:3000/api/letters")
    );
    expect(unauthGet.status).toBe(401);
  });

  it("renders saved drafts with resume links and sent letters inside My Memories dashboard", () => {
    act(() => {
      render(
        <DashboardShell
          userEmail="julian@everletter.test"
          displayName="Julian"
          preferredLocale="en"
          letters={[
            {
              id: "draft-123",
              clientDraftKey: "11111111-1111-4111-8111-111111111111",
              shareToken: "tok-draft",
              status: "draft",
              wizardStep: 4,
              occasionSlug: "romantic-love",
              occasion: "Romantic & Love",
              recipientName: "Elena",
              recipient: "Dear Elena,",
              sender: "Julian",
              isAnonymous: false,
              hasPassword: false,
              scheduledAt: null,
              expiresAt: null,
              sentAt: null,
              updatedAt: "2026-12-10T01:00:00Z",
            },
            {
              id: "sent-456",
              clientDraftKey: "22222222-2222-4222-8222-222222222222",
              shareToken: "tok-sent",
              status: "sent",
              wizardStep: 7,
              occasionSlug: "birthday-greetings",
              occasion: "Birthday & Greetings",
              recipientName: "Marco",
              recipient: "Dear Marco,",
              sender: "Julian",
              isAnonymous: false,
              hasPassword: true,
              scheduledAt: null,
              expiresAt: null,
              sentAt: "2026-12-10T02:00:00Z",
              updatedAt: "2026-12-10T02:00:00Z",
            },
          ]}
        />
      );
    });

    expect(screen.getByText(/draft · step 4 of 7/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /resume draft/i })
    ).toHaveAttribute("href", "/create?draft=draft-123");
    expect(
      screen.getByRole("link", { name: /open private link/i })
    ).toHaveAttribute("href", "/letter/tok-sent?from=%2Fdashboard");
  });

  it("ignores and clears a stale delivered draft in localStorage so the Send panel stays visible for the next letter", async () => {
    window.localStorage.setItem(
      "everletter:studio-draft",
      JSON.stringify({
        id: "99999999-9999-4999-8999-999999999999",
        clientDraftKey: "88888888-8888-4888-8888-888888888888",
        wizardStep: 7,
        maxCompletedStep: 7,
        deliveryStatus: "delivered",
        status: "sent",
        occasionSlug: "romantic-love",
        recipientName: "Old Recipient",
        recipient: "Dear Old Recipient,",
        body: "Already sent body.",
        closing: "Warmly,",
        sender: "Sender",
      })
    );

    render(<LetterComposerPreview />);

    await waitFor(() => {
      expect(screen.getByText(/step 1 of 7/i)).toBeInTheDocument();
    });

    // Advance through the wizard to Stage 7 and confirm the Send panel is shown
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.change(screen.getByLabelText(/recipient name or nickname/i), {
      target: { value: "New Recipient" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.change(screen.getByLabelText(/your letter/i), {
      target: { value: "A fresh second letter." },
    });
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));

    expect(screen.getByText(/pre-send summary/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /seal & send letter/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/already been delivered/i)
    ).not.toBeInTheDocument();
  });
});
