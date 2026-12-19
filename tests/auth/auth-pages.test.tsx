import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SignInPage from "@/app/(auth)/sign-in/page";
import SignUpPage from "@/app/(auth)/sign-up/page";
import { AuthForm } from "@/components/auth/auth-form";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
  usePathname: () => "/sign-in",
}));

vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: vi.fn(),
}));

const mockedCreateClient = vi.mocked(createSupabaseBrowserClient);

describe("Authentication pages & UX", () => {
  beforeEach(() => {
    pushMock.mockReset();
    refreshMock.mockReset();
    mockedCreateClient.mockReset();
    mockedCreateClient.mockReturnValue(null);
  });

  afterEach(() => {
    window.history.replaceState({}, "", "/");
    vi.unstubAllEnvs();
  });

  it("renders the sign-in form with email, password, and Google OAuth controls", async () => {
    const page = await SignInPage({ searchParams: Promise.resolve({}) });
    render(page);

    expect(
      screen.getByRole("heading", { level: 1, name: /sign in to everletter/i })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/^password$/i, { selector: "input" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /sign in with email/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /continue with google/i })
    ).toBeInTheDocument();
  });

  it("renders the sign-up form with display name, email, password, and Google OAuth controls", () => {
    render(<SignUpPage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /begin your keepsake archive/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/display name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/^password$/i, { selector: "input" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /create free account/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /continue with google/i })
    ).toBeInTheDocument();
  });

  it("toggles password visibility with accessible pressed state and button label", () => {
    render(<AuthForm mode="sign-in" isConfigured />);

    const passwordInput = screen.getByLabelText(/^password$/i, {
      selector: "input",
    }) as HTMLInputElement;
    const toggleBtn = screen.getByRole("button", { name: /show password/i });

    expect(passwordInput.type).toBe("password");
    expect(toggleBtn).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(toggleBtn);
    expect(passwordInput.type).toBe("text");
    expect(
      screen.getByRole("button", { name: /hide password/i })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("supports forgot-password recovery flow via Supabase Auth without enumerating accounts", async () => {
    const resetPasswordForEmail = vi.fn().mockResolvedValue({ error: null });
    mockedCreateClient.mockReturnValue({
      auth: {
        resetPasswordForEmail,
      },
    } as unknown as ReturnType<typeof createSupabaseBrowserClient>);

    render(<AuthForm mode="sign-in" isConfigured />);

    fireEvent.click(screen.getByRole("button", { name: /forgot password\?/i }));
    expect(
      screen.getByRole("heading", { level: 1, name: /reset your password/i })
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "elena@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /send reset link/i }));

    await waitFor(() => {
      expect(resetPasswordForEmail).toHaveBeenCalledWith("elena@example.com", {
        redirectTo: `${window.location.origin}/auth/callback?next=%2Freset-password`,
      });
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      /if an account matches that email address/i
    );

    fireEvent.click(screen.getByRole("button", { name: /back to sign in/i }));
    expect(
      screen.getByRole("heading", { level: 1, name: /sign in to everletter/i })
    ).toBeInTheDocument();
  });

  it("preserves safe internal ?next= and ?redirect= destinations through email, sign-up, and Google OAuth, and rejects external URLs", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "public-anon-key");

    const signInWithPassword = vi.fn().mockResolvedValue({ error: null });
    const signInWithOAuth = vi.fn().mockResolvedValue({ error: null });
    const signUp = vi.fn().mockResolvedValue({
      data: { session: null },
      error: null,
    });

    mockedCreateClient.mockReturnValue({
      auth: {
        signInWithPassword,
        signInWithOAuth,
        signUp,
      },
    } as unknown as ReturnType<typeof createSupabaseBrowserClient>);

    // 1. Safe ?next=/create on SignInPage
    const createPage = await SignInPage({
      searchParams: Promise.resolve({ next: "/create?occasion=romantic-love" }),
    });
    const { unmount } = render(createPage);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "sender@example.com" },
    });
    fireEvent.change(
      screen.getByLabelText(/^password$/i, { selector: "input" }),
      { target: { value: "secretpass123" } }
    );
    fireEvent.click(
      screen.getByRole("button", { name: /sign in with email/i })
    );

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/create?occasion=romantic-love");
    });

    fireEvent.click(
      screen.getByRole("button", { name: /continue with google/i })
    );
    await waitFor(() => {
      expect(signInWithOAuth).toHaveBeenCalledWith({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            "/create?occasion=romantic-love"
          )}`,
        },
      });
    });
    unmount();

    // 2. Malicious external ?redirect=https://evil.com is rejected to /dashboard
    pushMock.mockReset();
    const evilPage = await SignInPage({
      searchParams: Promise.resolve({ redirect: "https://evil.com/phish" }),
    });
    const { unmount: unmountEvil } = render(evilPage);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "sender@example.com" },
    });
    fireEvent.change(
      screen.getByLabelText(/^password$/i, { selector: "input" }),
      { target: { value: "secretpass123" } }
    );
    fireEvent.click(
      screen.getByRole("button", { name: /sign in with email/i })
    );

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/dashboard");
    });
    unmountEvil();

    // 3. Safe ?redirect=/appreciation on SignUp preserves callback next param
    window.history.replaceState({}, "", "/sign-up?redirect=/appreciation");
    render(<AuthForm mode="sign-up" isConfigured />);

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "supporter@example.com" },
    });
    fireEvent.change(
      screen.getByLabelText(/^password$/i, { selector: "input" }),
      { target: { value: "secretpass123" } }
    );
    fireEvent.click(
      screen.getByRole("button", { name: /create free account/i })
    );

    await waitFor(() => {
      expect(signUp).toHaveBeenCalledWith(
        expect.objectContaining({
          options: expect.objectContaining({
            emailRedirectTo: `${window.location.origin}/auth/callback?next=%2Fappreciation`,
          }),
        })
      );
    });
  });

  it("validates password updates inside ResetPasswordForm", async () => {
    const updateUser = vi.fn().mockResolvedValue({ error: null });
    mockedCreateClient.mockReturnValue({
      auth: {
        updateUser,
      },
    } as unknown as ReturnType<typeof createSupabaseBrowserClient>);

    render(<ResetPasswordForm isConfigured />);

    fireEvent.change(screen.getByLabelText(/^new password$/i), {
      target: { value: "newpassword99" },
    });
    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: "differentpass" },
    });
    fireEvent.click(screen.getByRole("button", { name: /update password/i }));

    expect(screen.getByRole("alert")).toHaveTextContent(/do not match/i);
    expect(updateUser).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/confirm new password/i), {
      target: { value: "newpassword99" },
    });
    fireEvent.click(screen.getByRole("button", { name: /update password/i }));

    await waitFor(() => {
      expect(updateUser).toHaveBeenCalledWith({ password: "newpassword99" });
    });
    expect(pushMock).toHaveBeenCalledWith("/dashboard");
  });
});
