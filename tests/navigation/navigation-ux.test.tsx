import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { isRouteActive, SiteHeader } from "@/components/navigation/site-header";

let mockPathname = "/";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => mockPathname,
}));

describe("Navigation & MobileMenu UX", () => {
  beforeEach(() => {
    mockPathname = "/";
    document.body.style.overflow = "";
    window.localStorage.clear();
    document.cookie = "everletter_locale=; path=/; max-age=0";
  });

  it("matches active routes accurately without false positives on nested paths", () => {
    expect(isRouteActive("/", "/")).toBe(true);
    expect(isRouteActive("/templates", "/")).toBe(false);
    expect(isRouteActive("/templates", "/templates")).toBe(true);
    expect(isRouteActive("/templates/romantic", "/templates")).toBe(true);
    expect(isRouteActive("/appreciation", "/appreciation")).toBe(true);
    expect(isRouteActive("/dashboard", "/dashboard")).toBe(true);
    expect(isRouteActive("/dashboard/support", "/dashboard")).toBe(true);
    expect(isRouteActive("/appreciation", "/#experiences")).toBe(false);
  });

  it("renders active route indicator, header EN/FIL toggle, and account-aware navigation cleanly", () => {
    mockPathname = "/templates";
    const { rerender } = render(
      <LocaleProvider initialLocale="en">
        <SiteHeader initialAuthenticated={false} />
      </LocaleProvider>
    );

    expect(screen.getByRole("link", { name: "Templates" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute(
      "aria-current"
    );
    expect(screen.getByRole("link", { name: "Sign In" })).toHaveAttribute(
      "href",
      "/sign-in"
    );

    // Switch to Filipino via header toggle
    const filButtons = screen.getAllByRole("button", {
      name: /header language: filipino/i,
    });
    fireEvent.click(filButtons[0]);
    expect(
      screen.getByRole("link", { name: /sumulat ng liham/i })
    ).toBeInTheDocument();

    // Authenticated state shows My Memories shortcut and never private account info
    mockPathname = "/dashboard";
    rerender(
      <LocaleProvider initialLocale="en">
        <SiteHeader initialAuthenticated={true} />
      </LocaleProvider>
    );
    expect(
      screen.getByRole("link", { name: /my memories|aking mga alaala/i })
    ).toHaveAttribute("href", "/dashboard");
    expect(
      screen.queryByRole("link", { name: /^sign in$/i })
    ).not.toBeInTheDocument();
  });

  it("opens mobile drawer with backdrop scrim, scroll lock, Escape/backdrop dismissal, focus restoration, and >=44px controls", () => {
    render(
      <LocaleProvider initialLocale="en">
        <SiteHeader initialAuthenticated={false} />
      </LocaleProvider>
    );

    const openBtn = screen.getByRole("button", {
      name: /open navigation menu/i,
    });
    expect(openBtn.className).toContain("min-h-[44px]");
    expect(openBtn.className).toContain("min-w-[44px]");

    fireEvent.click(openBtn);

    const dialog = screen.getByRole("dialog", {
      name: /mobile navigation drawer/i,
    });
    expect(dialog).toBeInTheDocument();
    expect(document.body.style.overflow).toBe("hidden");

    // Backdrop click closes menu and restores body scroll & trigger focus
    const backdrop = screen.getByTestId("mobile-menu-backdrop");
    fireEvent.click(backdrop);

    expect(
      screen.queryByRole("dialog", { name: /mobile navigation drawer/i })
    ).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(openBtn);

    // Re-open and close with Escape key
    fireEvent.click(openBtn);
    expect(
      screen.getByRole("dialog", { name: /mobile navigation drawer/i })
    ).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });

    expect(
      screen.queryByRole("dialog", { name: /mobile navigation drawer/i })
    ).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
    expect(document.activeElement).toBe(openBtn);
  });

  it("renders authenticated My Memories shortcut and language toggle inside mobile drawer", () => {
    render(
      <LocaleProvider initialLocale="en">
        <SiteHeader initialAuthenticated={true} />
      </LocaleProvider>
    );

    fireEvent.click(
      screen.getByRole("button", { name: /open navigation menu/i })
    );

    const dialog = screen.getByRole("dialog", {
      name: /mobile navigation drawer/i,
    });
    expect(dialog).toHaveTextContent("My Memories");
    expect(dialog).not.toHaveTextContent("Sign up");

    const mobileFilBtn = screen.getByRole("button", {
      name: /mobile language: filipino/i,
    });
    fireEvent.click(mobileFilBtn);
    expect(dialog).toHaveTextContent("Aking mga Alaala");
  });
});
