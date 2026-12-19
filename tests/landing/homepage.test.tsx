import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PublicLayout from "@/app/(public)/layout";
import HomePage from "@/app/(public)/page";

describe("Landing page", () => {
  it("renders the EVERLETTER brand, hero headline, CTAs, and trust line", async () => {
    const page = await HomePage({ searchParams: Promise.resolve({}) });
    render(<PublicLayout>{page}</PublicLayout>);

    expect(screen.getAllByText("EVERLETTER").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/private digital letters/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /every feeling deserves a letter\./i,
      })
    ).toBeInTheDocument();

    expect(
      screen.getByText(
        /private sharing · optional passcode · no recipient account required/i
      )
    ).toBeInTheDocument();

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

  it("includes working sign-up links pointing to /sign-up and core navigation", async () => {
    const page = await HomePage({ searchParams: Promise.resolve({}) });
    render(<PublicLayout>{page}</PublicLayout>);

    const signUpLinks = screen.getAllByRole("link", { name: /sign up/i });
    expect(signUpLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of signUpLinks) {
      expect(link).toHaveAttribute("href", "/sign-up");
    }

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
  });

  it("lets visitors unseal the Interactive Letter Spotlight and bloom the tucked-in rose", async () => {
    const page = await HomePage({ searchParams: Promise.resolve({}) });
    render(<PublicLayout>{page}</PublicLayout>);

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: /feel how a letter unfolds before you write your own/i,
      })
    ).toBeInTheDocument();

    // Sealed initially; clicking wax seal or skip button opens it
    fireEvent.click(
      screen.getByRole("button", { name: /tap the wax seal to open/i })
    );

    expect(screen.getByText(/hey there,/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /seal envelope again/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /create a similar experience/i })
    ).toHaveAttribute("href", "/create?preset=blooming-love");

    // Interactive tucked-in rose blooms on tap
    const roseButton = screen.getByRole("button", {
      name: /tap the rose to bloom a tucked-in note/i,
    });
    fireEvent.click(roseButton);
    expect(
      screen.getByText(
        /thank you for every quiet moment that made an ordinary week feel unforgettable\./i
      )
    ).toBeInTheDocument();

    // Closing folds the letter back
    fireEvent.click(
      screen.getByRole("button", { name: /seal envelope again/i })
    );
    expect(
      screen.getByRole("button", { name: /open right away/i })
    ).toBeInTheDocument();
  });

  it("renders Beyond Ordinary Bento grid, 6 Ready-Made Experiences, Occasions, Writing Room, How It Works, Privacy, Garden, FAQ, and Final CTA", async () => {
    const page = await HomePage({ searchParams: Promise.resolve({}) });
    render(<PublicLayout>{page}</PublicLayout>);

    // Beyond Ordinary Bento cards & paper switcher
    expect(
      screen.getByText(/everything that turns a note into a keepsake/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/beautiful letter designs & typography/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/envelopes, wax seals & stationery/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/photos, videos & voice messages/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/interactive keepsakes & hidden surprises/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/music atmosphere via spotify & youtube/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/scheduled future delivery/i)
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /preview blush rose stationery/i })
    );
    expect(screen.getByText(/Paper Finish · Blush Rose/i)).toBeInTheDocument();

    // Ready-Made Experiences Showcase (6 presets)
    expect(screen.getByText("Blooming Love")).toBeInTheDocument();
    expect(screen.getByText("Our Little Universe")).toBeInTheDocument();
    expect(screen.getByText("Secret Adventure")).toBeInTheDocument();
    expect(screen.getByText("Time Capsule")).toBeInTheDocument();
    expect(screen.getByText("Memory Scrapbook")).toBeInTheDocument();
    expect(screen.getByText("Birthday Surprise")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /explore all templates/i })
    ).toHaveAttribute("href", "/templates");

    // Occasions linking to /templates?occasion=<slug>
    expect(
      screen.getAllByText(/romantic & love/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText(/birthday & greetings/i).length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole("link", { name: /minimalist & vintage/i })
    ).toHaveAttribute("href", "/templates?occasion=minimalist-vintage");

    // Writing Room 4-atmosphere showcase
    expect(
      screen.getByRole("link", { name: /enter the writing room/i })
    ).toHaveAttribute("href", "/create?mode=3d");
    const moonlitBtn = screen.getByRole("button", {
      name: /moonlit garden/i,
    });
    fireEvent.click(moonlitBtn);
    expect(moonlitBtn).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByText(
        /deep indigo garden night lit softly by candlelight for late-night thoughts\./i
      )
    ).toBeInTheDocument();

    // How it works (3 steps)
    expect(screen.getByText(/choose an experience/i)).toBeInTheDocument();
    expect(screen.getByText(/make it yours/i)).toBeInTheDocument();
    expect(screen.getByText(/send it with feeling/i)).toBeInTheDocument();

    // Privacy & Trust (accurate claims, no false E2E encryption claim)
    expect(screen.getByText(/private letter sharing/i)).toBeInTheDocument();
    expect(
      screen.getByText(/optional passcode protection/i)
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/no recipient account required/i).length
    ).toBeGreaterThanOrEqual(2);
    expect(
      screen.queryByText(/end-to-end encrypted/i)
    ).not.toBeInTheDocument();

    // EVERLETTER Garden appreciation wall
    expect(
      screen.getByRole("heading", { level: 2, name: /everletter garden/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /visit the garden/i })
    ).toHaveAttribute("href", "/appreciation");

    // FAQ Accordion
    const scheduleFaq = screen.getByRole("button", {
      name: /can i schedule a letter\?/i,
    });
    expect(scheduleFaq).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(scheduleFaq);
    expect(scheduleFaq).toHaveAttribute("aria-expanded", "true");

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
