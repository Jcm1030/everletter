import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import TemplatesPage from "@/app/(public)/templates/page";
import { OCCASION_CATEGORIES } from "@/lib/occasions";

describe("Templates page", () => {
  it("renders the public template gallery heading, all occasion categories, and ready-made experiences", async () => {
    const page = await TemplatesPage({ searchParams: Promise.resolve({}) });
    render(page);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /heirloom templates for every feeling/i,
      })
    ).toBeInTheDocument();

    for (const category of OCCASION_CATEGORIES) {
      expect(
        screen.getAllByText(category.name).length
      ).toBeGreaterThanOrEqual(1);
    }

    expect(screen.getByText("Blooming Love")).toBeInTheDocument();
    expect(screen.getByText("Our Little Universe")).toBeInTheDocument();
  });

  it("supports occasion filtering from URL query params and falls back gracefully on invalid filters", async () => {
    const filteredPage = await TemplatesPage({
      searchParams: Promise.resolve({ occasion: "romantic-love" }),
    });
    const { unmount } = render(filteredPage);

    expect(screen.getByText("Blooming Love")).toBeInTheDocument();
    expect(screen.queryByText("Birthday Surprise")).not.toBeInTheDocument();
    unmount();

    const invalidPage = await TemplatesPage({
      searchParams: Promise.resolve({ occasion: "nonexistent-occasion" }),
    });
    render(invalidPage);

    expect(
      screen.getByText(/no occasion matched “nonexistent-occasion”/i)
    ).toBeInTheDocument();
    expect(screen.getByText("Birthday Surprise")).toBeInTheDocument();
  });

  it("filters templates interactively via search and occasion buttons and supports resetting empty results", async () => {
    const page = await TemplatesPage({ searchParams: Promise.resolve({}) });
    render(page);

    const searchInput = screen.getByRole("searchbox", {
      name: /search templates or occasions/i,
    });

    fireEvent.change(searchInput, { target: { value: "Time Capsule" } });
    expect(screen.getByText("Time Capsule")).toBeInTheDocument();
    expect(screen.queryByText("Birthday Surprise")).not.toBeInTheDocument();

    // Unmatched search shows empty state with Reset filters button
    fireEvent.change(searchInput, {
      target: { value: "zzzz-no-template-match" },
    });
    expect(
      screen.getByText(/no matching templates found/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /reset filters/i }));
    expect(screen.getByText("Birthday Surprise")).toBeInTheDocument();

    // Occasion button filtering
    fireEvent.click(screen.getByRole("button", { name: /best friends/i }));
    expect(screen.getByText("Open When...")).toBeInTheDocument();
    expect(screen.getByText("Best Friend Memories")).toBeInTheDocument();
    expect(screen.queryByText("Blooming Love")).not.toBeInTheDocument();
  });
});
