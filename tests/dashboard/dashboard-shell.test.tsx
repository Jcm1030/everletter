import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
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
