import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import TemplatesPage from "@/app/(public)/templates/page";
import { OCCASION_CATEGORIES } from "@/lib/occasions";

describe("Templates page", () => {
  it("renders the public template gallery heading and all occasion categories", async () => {
    const page = await TemplatesPage({ searchParams: Promise.resolve({}) });
    render(page);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /heirloom templates for every feeling/i,
      })
    ).toBeInTheDocument();

    for (const category of OCCASION_CATEGORIES) {
      expect(screen.getAllByText(category.name).length).toBeGreaterThanOrEqual(1);
    }
  });
});
