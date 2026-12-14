import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PublicLayout from "@/app/(public)/layout";
import HomePage from "@/app/(public)/page";

describe("Landing page", () => {
  it("renders the EVERLETTER brand and approved tagline", async () => {
    const page = await HomePage({ searchParams: Promise.resolve({}) });
    render(<PublicLayout>{page}</PublicLayout>);

    expect(screen.getAllByText("EVERLETTER").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/private digital letters/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/luxury digital correspondence/i)
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /every feeling deserves a letter\./i,
      })
    ).toBeInTheDocument();
  });

  it("includes working sign-up links pointing to /sign-up", async () => {
    const page = await HomePage({ searchParams: Promise.resolve({}) });
    render(<PublicLayout>{page}</PublicLayout>);

    const signUpLinks = screen.getAllByRole("link", { name: /sign up/i });
    expect(signUpLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of signUpLinks) {
      expect(link).toHaveAttribute("href", "/sign-up");
    }
  });

  it("renders minimal luxury navigation and hero CTAs", async () => {
    const page = await HomePage({ searchParams: Promise.resolve({}) });
    render(<PublicLayout>{page}</PublicLayout>);

    expect(
      screen.getAllByRole("link", { name: /^home$/i }).length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByRole("link", { name: /^experiences$/i }).length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByRole("link", { name: /^templates$/i }).length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByRole("link", { name: /^about$/i }).length
    ).toBeGreaterThanOrEqual(1);

    const createYourLetterLinks = screen.getAllByRole("link", {
      name: /create your letter/i,
    });
    expect(createYourLetterLinks.length).toBeGreaterThanOrEqual(2);
    for (const link of createYourLetterLinks) {
      expect(link).toHaveAttribute("href", "/create");
    }

    const exploreExperiencesLink = screen.getByRole("link", {
      name: /explore experiences/i,
    });
    expect(exploreExperiencesLink).toHaveAttribute("href", "/#experiences");
  });

  it("renders all luxury editorial sections, interactive stationery preview, occasions, steps, final CTA, and footer links", async () => {
    const page = await HomePage({ searchParams: Promise.resolve({}) });
    render(<PublicLayout>{page}</PublicLayout>);

    // Brand story & Beyond Ordinary sections
    expect(screen.getByText(/our philosophy/i)).toBeInTheDocument();
    expect(screen.getByText(/beyond ordinary letters/i)).toBeInTheDocument();
    expect(
      screen.getByText(/full-screen cinematic letter openings/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/blooming flowers and hidden surprises/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/time capsules and treasure hunts/i)
    ).toBeInTheDocument();

    // Personalize interactive stationery switcher
    expect(screen.getByText(/photos & video memories/i)).toBeInTheDocument();
    expect(
      screen.getByText(/spotify & youtube music links/i)
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /preview blush rose stationery/i })
    );
    expect(screen.getByText(/Paper Finish · Blush Rose/i)).toBeInTheDocument();

    // 7 Occasions
    expect(screen.getByText(/romantic & love/i)).toBeInTheDocument();
    expect(screen.getByText(/birthday & greetings/i)).toBeInTheDocument();
    expect(screen.getByText(/anniversary & monthsary/i)).toBeInTheDocument();
    expect(screen.getByText(/best friends/i)).toBeInTheDocument();
    expect(screen.getByText(/apology & appreciation/i)).toBeInTheDocument();
    expect(screen.getByText(/just because/i)).toBeInTheDocument();
    expect(screen.getByText(/friendship & family/i)).toBeInTheDocument();

    // How it works (3 steps)
    expect(
      screen.getByText(/create something meaningful/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/personalize your experience/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/send your letter privately/i)
    ).toBeInTheDocument();

    // EVERLETTER Garden appreciation wall
    expect(
      screen.getByRole("heading", { level: 2, name: /everletter garden/i })
    ).toBeInTheDocument();

    // Final CTA & Footer
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: /some feelings deserve more than a message\./i,
      })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /privacy/i })).toHaveAttribute(
      "href",
      "/privacy"
    );
    expect(screen.getByRole("link", { name: /terms/i })).toHaveAttribute(
      "href",
      "/terms"
    );
  });
});
