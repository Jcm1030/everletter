import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import HomePage from "../../app/page";

describe("EVERLETTER home page", () => {
  it("introduces the brand with its approved tagline", () => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { name: /every feeling deserves a letter/i })).toBeInTheDocument();
  });

  it("offers a clear action to create a letter", () => {
    render(<HomePage />);
    expect(screen.getByRole("link", { name: /create your letter/i })).toHaveAttribute("href", "/sign-up");
  });
});
