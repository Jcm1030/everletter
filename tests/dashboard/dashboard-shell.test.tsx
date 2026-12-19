import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: vi.fn(),
}));

describe("DashboardShell sign-out behavior", () => {
  beforeEach(() => {
    pushMock.mockClear();
    refreshMock.mockClear();
    vi.mocked(createSupabaseBrowserClient).mockReset();
  });

  it("displays an error alert and does not redirect when signOut returns an error", async () => {
    vi.mocked(createSupabaseBrowserClient).mockReturnValue({
      auth: {
        signOut: vi.fn().mockResolvedValue({
          error: { message: "Session revocation failed" },
        }),
      },
    } as unknown as ReturnType<typeof createSupabaseBrowserClient>);

    render(
      <DashboardShell
        userEmail="sender@everletter.test"
        displayName="Sender"
        preferredLocale="en"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /sign out/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Session revocation failed"
      );
    });
    expect(pushMock).not.toHaveBeenCalled();
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("displays an error alert and does not redirect when signOut throws", async () => {
    vi.mocked(createSupabaseBrowserClient).mockReturnValue({
      auth: {
        signOut: vi.fn().mockRejectedValue(new Error("Network down")),
      },
    } as unknown as ReturnType<typeof createSupabaseBrowserClient>);

    render(
      <DashboardShell
        userEmail="sender@everletter.test"
        displayName="Sender"
        preferredLocale="en"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /sign out/i }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/sign-out failed/i);
    });
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("redirects to / only when signOut succeeds", async () => {
    vi.mocked(createSupabaseBrowserClient).mockReturnValue({
      auth: {
        signOut: vi.fn().mockResolvedValue({ error: null }),
      },
    } as unknown as ReturnType<typeof createSupabaseBrowserClient>);

    render(
      <DashboardShell
        userEmail="sender@everletter.test"
        displayName="Sender"
        preferredLocale="en"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /sign out/i }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/");
    });
    expect(refreshMock).toHaveBeenCalled();
  });
});

describe("DashboardShell My Memories archival library, filtering, templates & activity", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.mocked(createSupabaseBrowserClient).mockReturnValue({
      auth: {
        signOut: vi.fn().mockResolvedValue({ error: null }),
      },
    } as unknown as ReturnType<typeof createSupabaseBrowserClient>);

    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/api/letters/interactions")) {
        return new Response(
          JSON.stringify({
            events: [
              {
                id: "int-1",
                letterId: "let-delivered",
                elementId: "q-1",
                elementType: "question",
                interactionKind: "question_answered",
                responseText: "See you Friday!",
                createdAt: "2026-12-01T09:20:00Z",
              },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ deleted: true }), { status: 200 });
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("filters letters by status tab and search, expands localized activity timeline, and manages personal templates", async () => {
    render(
      <DashboardShell
        userEmail="sender@everletter.test"
        displayName="Sender"
        preferredLocale="en"
        letters={[
          {
            id: "let-delivered",
            clientDraftKey: "11111111-1111-4111-8111-111111111111",
            shareToken: "share-elena",
            status: "sent",
            deliveryStatus: "delivered",
            wizardStep: 7,
            occasionSlug: "birthday-greetings",
            occasion: "Birthday & Greetings",
            recipientName: "Elena",
            recipientEmail: null,
            recipient: "Dear Elena,",
            sender: "Camille",
            isAnonymous: false,
            hasPassword: false,
            scheduledAt: null,
            expiresAt: null,
            sentAt: "2026-12-01T08:00:00Z",
            deliveredAt: "2026-12-01T08:00:00Z",
            openedAt: "2026-12-01T09:15:00Z",
            updatedAt: "2026-12-01T09:15:00Z",
            lastDeliveryError: null,
          },
          {
            id: "let-scheduled",
            clientDraftKey: "22222222-2222-4222-8222-222222222222",
            shareToken: "share-marco",
            status: "sent",
            deliveryStatus: "scheduled",
            wizardStep: 7,
            occasionSlug: "anniversary-monthsary",
            occasion: "Anniversary & Monthsary",
            recipientName: "Marco",
            recipientEmail: "marco@example.com",
            recipient: "Dear Marco,",
            sender: "Camille",
            isAnonymous: false,
            hasPassword: false,
            scheduledAt: "2026-12-31T16:00:00Z",
            expiresAt: null,
            sentAt: null,
            deliveredAt: null,
            openedAt: null,
            updatedAt: "2026-12-10T10:00:00Z",
            lastDeliveryError: null,
          },
        ]}
        initialTemplates={[
          {
            id: "tpl-1",
            name: "Warm Rose Note",
            occasion: "Anniversary & Monthsary",
            creationMode: "custom",
            presetSlug: null,
            theme: {
              paperTone: "ivory",
              typography: "editorial",
              backgroundStyle: "botanical-mist",
              illustration: "roses",
              accentColor: "rose",
              animationStyle: "gentle-fade",
            },
            recipient: "My love,",
            body: "Always remembering this evening.",
            closing: "Forever,",
            sender: "Camille",
            interactiveElements: [],
            mediaItems: [],
            musicProvider: null,
            musicUrl: null,
            trackInteractions: true,
            updatedAt: "2026-12-12T10:00:00Z",
          },
        ]}
      />
    );

    // Cross-page stationery links exist in desktop and mobile navigation
    expect(
      screen.getAllByRole("link", { name: "Templates" })[0]
    ).toHaveAttribute("href", "/templates");
    expect(
      screen.getAllByRole("link", { name: "Garden" })[0]
    ).toHaveAttribute("href", "/appreciation");

    // Search filters visible letters
    const searchInput = screen.getByLabelText("Search by recipient or occasion");
    fireEvent.change(searchInput, { target: { value: "Marco" } });
    expect(screen.getByText("To Marco")).toBeInTheDocument();
    expect(screen.queryByText("To Elena")).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: "" } });

    // Status tab filters Scheduled vs Delivered
    fireEvent.click(screen.getByRole("tab", { name: /Scheduled/i }));
    expect(screen.getByText("To Marco")).toBeInTheDocument();
    expect(screen.queryByText("To Elena")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /^All/i }));

    // Expand Letter Activity timeline and verify localized label & quoted response
    fireEvent.click(
      screen.getByRole("button", { name: /Letter Activity/i })
    );
    await waitFor(() => {
      expect(screen.getByText("Question answered")).toBeInTheDocument();
    });
    expect(screen.getByText(/See you Friday!/)).toBeInTheDocument();

    // Switch to Personal Templates tab, verify /create?template= link & delete
    fireEvent.click(screen.getByRole("tab", { name: /Personal Templates/i }));
    const useTemplateLink = screen.getByRole("link", { name: /Use template/i });
    expect(useTemplateLink).toHaveAttribute("href", "/create?template=tpl-1");

    fireEvent.click(
      screen.getByRole("button", { name: /Delete template Warm Rose Note/i })
    );
    await waitFor(() => {
      expect(screen.queryByText("Warm Rose Note")).not.toBeInTheDocument();
    });
  });
});

