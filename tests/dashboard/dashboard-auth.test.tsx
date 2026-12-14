import { beforeEach, describe, expect, it, vi } from "vitest";
import DashboardLayout from "@/app/dashboard/layout";
import DashboardPage from "@/app/dashboard/page";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const redirectMock = vi.fn((url: string): never => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirectMock(url),
}));

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(),
}));

describe("Dashboard authentication guard", () => {
  beforeEach(() => {
    redirectMock.mockClear();
    vi.mocked(getSupabaseServerClient).mockReset();
  });

  it("redirects unauthenticated visitors from dashboard layout to /sign-in when Supabase is unconfigured", async () => {
    vi.mocked(getSupabaseServerClient).mockResolvedValue(null);

    await expect(
      DashboardLayout({ children: <div>Private</div> })
    ).rejects.toThrow("NEXT_REDIRECT:/sign-in");
    expect(redirectMock).toHaveBeenCalledWith("/sign-in");
  });

  it("redirects unauthenticated visitors from dashboard page to /sign-in when no user session exists", async () => {
    const mockClient = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null } }),
      },
    };
    vi.mocked(getSupabaseServerClient).mockResolvedValue(
      mockClient as unknown as Awaited<
        ReturnType<typeof getSupabaseServerClient>
      >
    );

    await expect(DashboardPage()).rejects.toThrow("NEXT_REDIRECT:/sign-in");
    expect(redirectMock).toHaveBeenCalledWith("/sign-in");
  });
});
