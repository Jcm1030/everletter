import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LetterTokenPage from "@/app/letter/[token]/page";
import { CinematicLetterExperience } from "@/components/letter/cinematic-letter-experience";
import { resolveLetterByToken } from "@/lib/letters/access";
import type { LetterPresentation } from "@/lib/letters/types";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    back: vi.fn(),
  }),
}));

vi.mock("@/lib/letters/access", () => ({
  resolveLetterByToken: vi.fn(),
}));

const SAMPLE_LETTER: LetterPresentation = {
  id: "letter-test-1",
  occasionName: "Romantic & Love",
  sender: "Julian",
  recipient: "Dearest Elena,",
  closing: "Always yours,",
  sentAtLabel: "December 10, 2026",
  paperTone: "ivory",
  body: "First paragraph line.\n\nSecond paragraph line.",
  photos: [
    {
      id: "p1",
      url: "https://images.example.com/keepsake.jpg",
      caption: "Autumn walk",
    },
  ],
};

function stubMatchMedia(reduced: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? reduced : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe("CinematicLetterExperience", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    pushMock.mockClear();
    window.sessionStorage.clear();
    document.body.style.overflow = "";
    stubMatchMedia(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.style.overflow = "";
  });

  it("locks scroll during intro/opening, progresses through all 5 stages, and unlocks scroll on reveal", () => {
    render(
      <CinematicLetterExperience
        letter={SAMPLE_LETTER}
        returnHref="/templates"
      />
    );

    const container = screen.getByRole("region", {
      name: /full-screen letter reading experience/i,
    });
    expect(container).toHaveAttribute("data-stage", "intro");
    expect(document.body.style.overflow).toBe("hidden");

    act(() => {
      vi.advanceTimersByTime(1300);
    });
    expect(container).toHaveAttribute("data-stage", "arrival");

    act(() => {
      vi.advanceTimersByTime(1700);
    });
    expect(container).toHaveAttribute("data-stage", "opening");

    act(() => {
      vi.advanceTimersByTime(1400);
    });
    expect(container).toHaveAttribute("data-stage", "emergence");

    act(() => {
      vi.advanceTimersByTime(1400);
    });
    expect(container).toHaveAttribute("data-stage", "revealed");
    expect(document.body.style.overflow).toBe("");

    expect(screen.getByText("Dearest Elena,")).toBeInTheDocument();
    expect(screen.getByText("Julian")).toBeInTheDocument();
    expect(screen.getByText("December 10, 2026")).toBeInTheDocument();
    expect(screen.getByText(/First paragraph line\./)).toBeInTheDocument();
    expect(screen.getByAltText("Autumn walk")).toBeInTheDocument();
  });

  it("allows skipping the opening sequence immediately and closing back to sanitized returnHref", () => {
    render(
      <CinematicLetterExperience
        letter={SAMPLE_LETTER}
        returnHref="//evil.com"
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /skip opening/i }));

    const container = screen.getByRole("region", {
      name: /full-screen letter reading experience/i,
    });
    expect(container).toHaveAttribute("data-stage", "revealed");
    expect(document.body.style.overflow).toBe("");
    expect(screen.getByText("Julian")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /close letter/i }));
    expect(pushMock).toHaveBeenCalledWith("/templates");
  });

  it("does not replay the opening animation on refresh when sessionStorage marks it opened", () => {
    window.sessionStorage.setItem(
      `everletter:opened:${SAMPLE_LETTER.id}`,
      "1"
    );

    render(<CinematicLetterExperience letter={SAMPLE_LETTER} />);

    const container = screen.getByRole("region", {
      name: /full-screen letter reading experience/i,
    });
    expect(container).toHaveAttribute("data-stage", "revealed");
    expect(
      screen.queryByRole("button", { name: /skip opening/i })
    ).not.toBeInTheDocument();
  });

  it("respects prefers-reduced-motion by revealing the readable letter immediately", () => {
    stubMatchMedia(true);

    render(<CinematicLetterExperience letter={SAMPLE_LETTER} />);

    const container = screen.getByRole("region", {
      name: /full-screen letter reading experience/i,
    });
    expect(container).toHaveAttribute("data-stage", "revealed");
    expect(screen.getByText("Dearest Elena,")).toBeInTheDocument();
  });

  it("presents interactive keepsakes before opening the envelope and letter, then proceeds cleanly into the envelope opening", () => {
    const letterWithInteractives: LetterPresentation = {
      ...SAMPLE_LETTER,
      id: "letter-pre-interactives-1",
      interactiveElements: [
        {
          id: "flower-pre-1",
          type: "blooming_flower",
          title: "Garden Camellia",
          flowerLabel: "Bloom flower",
          petalNote: "Before you read, remember this bloom.",
        },
      ],
    };

    render(<CinematicLetterExperience letter={letterWithInteractives} />);

    const container = screen.getByRole("region", {
      name: /full-screen letter reading experience/i,
    });
    expect(container).toHaveAttribute("data-stage", "intro");

    // Intro advances into pre-opening interactives stage (not envelope arrival yet)
    act(() => {
      vi.advanceTimersByTime(1300);
    });
    expect(container).toHaveAttribute("data-stage", "interactives");
    expect(
      screen.getByText(/before you open the letter/i)
    ).toBeInTheDocument();

    // Waiting does not skip interactives before the recipient is ready
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(container).toHaveAttribute("data-stage", "interactives");

    // Recipient interacts with the keepsake before opening the letter
    fireEvent.click(screen.getByRole("button", { name: /bloom flower/i }));
    expect(
      screen.getByText(/before you read, remember this bloom\./i)
    ).toBeInTheDocument();

    // Recipient clicks Open your letter -> enters envelope arrival, then opens to letter
    fireEvent.click(
      screen.getByRole("button", { name: /open your letter/i })
    );
    expect(container).toHaveAttribute("data-stage", "arrival");

    for (const ms of [1700, 1400, 1400]) {
      act(() => {
        vi.advanceTimersByTime(ms);
      });
    }
    expect(container).toHaveAttribute("data-stage", "revealed");
    expect(screen.getByText("Dearest Elena,")).toBeInTheDocument();
  });
});

describe("LetterTokenPage (/letter/[token])", () => {
  beforeEach(() => {
    vi.mocked(resolveLetterByToken).mockReset();
    stubMatchMedia(false);
  });

  it("renders the full-screen experience without normal site navigation when access is granted", async () => {
    vi.mocked(resolveLetterByToken).mockResolvedValue({
      status: "granted",
      isPreviewShowcase: true,
      letter: SAMPLE_LETTER,
    });

    const page = await LetterTokenPage({
      params: Promise.resolve({ token: "romantic-love" }),
      searchParams: Promise.resolve({ from: "/templates" }),
    });
    render(page);

    expect(
      screen.getByRole("region", {
        name: /full-screen letter reading experience/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: /primary navigation/i })
    ).not.toBeInTheDocument();
  });

  it("hides private letter content completely when access is denied", async () => {
    vi.mocked(resolveLetterByToken).mockResolvedValue({
      status: "unavailable",
      reason: "access_denied",
      message: "This letter is password-protected.",
    });

    const page = await LetterTokenPage({
      params: Promise.resolve({ token: "private-abc" }),
      searchParams: Promise.resolve({}),
    });
    render(page);

    expect(
      screen.getByRole("heading", { name: /private letter unavailable/i })
    ).toBeInTheDocument();
    expect(screen.queryByText("Julian")).not.toBeInTheDocument();
    expect(
      screen.queryByText(/First paragraph line/i)
    ).not.toBeInTheDocument();
  });
});
