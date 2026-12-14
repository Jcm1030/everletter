import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { CinematicLetterExperience } from "@/components/letter/cinematic-letter-experience";
import { TapToBloomRose } from "@/components/letter/tap-to-bloom-rose";
import { CinematicPreviewTheater } from "@/components/studio/cinematic-preview-theater";
import { InteractiveElementsBuilder } from "@/components/studio/interactive-elements-builder";
import { LetterComposerPreview } from "@/components/studio/letter-composer-preview";
import {
  createDefaultElement,
  DEFAULT_EXPERIENCE_THEME,
  type BloomingFlowerElement,
  type InteractiveElement,
} from "@/lib/experiences/types";
import { sanitizeInteractiveElements } from "@/lib/experiences/validation";
import { getRecipientCopy } from "@/lib/i18n-copy";
import type { LetterPresentation, LetterSummaryRecord } from "@/lib/letters/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
  }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: vi.fn(),
}));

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

function makeRoseElement(
  overrides: Partial<BloomingFlowerElement> = {}
): BloomingFlowerElement {
  return {
    id: "rose-secret-1",
    type: "blooming_flower",
    title: "Crimson Secret Rose",
    flowerLabel: "Tap the rose to see what it holds.",
    petalNote: "You have always been my favorite chapter.",
    roseColor: "deep-red",
    bloomDurationMs: 2000,
    interactionMode: "tap",
    placement: "before-letter",
    soundEffect: "soft-chime",
    showDewDrops: true,
    dedication: "For Clara",
    closingSignature: "Forever, Julian",
    secondMessage: "Check the back of our printed photo too.",
    ...overrides,
  };
}

describe("Tap to Bloom – A Rose That Holds a Secret", () => {
  const copy = getRecipientCopy("en");
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.useFakeTimers();
    stubMatchMedia(false);
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    global.fetch = originalFetch;
    document.body.style.overflow = "";
  });

  it("keeps secret message hidden before tap, unfolds layers on tap, supports second-tap message, and deduplicates analytics on replay", () => {
    const onFirstBloom = vi.fn();
    const onBloomCompleted = vi.fn();
    const onSecondMessageReveal = vi.fn();
    const element = makeRoseElement();

    const { container } = render(
      <TapToBloomRose
        element={element}
        copy={copy}
        isDark={false}
        accentColor="#9b3b54"
        onFirstBloom={onFirstBloom}
        onBloomCompleted={onBloomCompleted}
        onSecondMessageReveal={onSecondMessageReveal}
      />
    );

    // Strictly hidden before tap
    expect(
      screen.queryByText(/you have always been my favorite chapter/i)
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/for clara/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/forever, julian/i)).not.toBeInTheDocument();
    expect(
      screen.queryByText(/check the back of our printed photo too/i)
    ).not.toBeInTheDocument();

    // Multi-layered SVG botanical petals & stem present
    expect(container.querySelectorAll(".tap-bloom-petal").length).toBeGreaterThanOrEqual(8);

    // Tap to bloom
    fireEvent.click(
      screen.getByRole("button", { name: /tap the rose to see what it holds/i })
    );

    expect(onFirstBloom).toHaveBeenCalledTimes(1);
    expect(onBloomCompleted).not.toHaveBeenCalled();

    // Message revealed along with optional dedication and closing signature
    expect(
      screen.getByText(/you have always been my favorite chapter/i)
    ).toBeInTheDocument();
    expect(screen.getByText("For Clara")).toBeInTheDocument();
    expect(screen.getByText("— Forever, Julian")).toBeInTheDocument();

    // Advance full bloomDurationMs -> completion fires once
    act(() => {
      vi.advanceTimersByTime(2050);
    });
    expect(onBloomCompleted).toHaveBeenCalledTimes(1);

    // Second-tap reveals bonus secret message (either tapping the rose or the explicit prompt)
    fireEvent.click(
      screen.getAllByRole("button", { name: /tap again for second message/i })[0]
    );
    expect(
      screen.getByText("Check the back of our printed photo too.")
    ).toBeInTheDocument();
    expect(onSecondMessageReveal).toHaveBeenCalledTimes(1);

    // Replay re-runs bloom cleanly without emitting duplicate analytics
    fireEvent.click(screen.getByRole("button", { name: /replay bloom/i }));
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(onFirstBloom).toHaveBeenCalledTimes(1);
    expect(onBloomCompleted).toHaveBeenCalledTimes(1);
  });

  it("supports hold-to-bloom mode with touch-action none and resists premature release", () => {
    const onFirstBloom = vi.fn();
    const element = makeRoseElement({
      interactionMode: "hold",
      flowerLabel: "Press and hold the rose to watch it bloom.",
    });

    render(
      <TapToBloomRose
        element={element}
        copy={copy}
        isDark={false}
        accentColor="#9b3b54"
        onFirstBloom={onFirstBloom}
      />
    );

    const roseBtn = screen.getByRole("button", {
      name: /press and hold the rose to watch it bloom/i,
    });
    expect(roseBtn.style.touchAction).toBe("none");

    // Partial hold (400ms) followed by release does NOT bloom
    fireEvent.pointerDown(roseBtn, { button: 0, pointerType: "touch" });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    fireEvent.pointerUp(roseBtn);
    expect(onFirstBloom).not.toHaveBeenCalled();
    expect(
      screen.queryByText(/you have always been my favorite chapter/i)
    ).not.toBeInTheDocument();

    // Full hold (>= 900ms) blooms and reveals secret
    fireEvent.pointerDown(roseBtn, { button: 0, pointerType: "touch" });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onFirstBloom).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText(/you have always been my favorite chapter/i)
    ).toBeInTheDocument();
  });

  it("gracefully falls back to static full bloom under prefers-reduced-motion", () => {
    const onFirstBloom = vi.fn();
    const onBloomCompleted = vi.fn();

    render(
      <TapToBloomRose
        element={makeRoseElement()}
        copy={copy}
        isDark={true}
        accentColor="#dec49a"
        reducedMotion={true}
        onFirstBloom={onFirstBloom}
        onBloomCompleted={onBloomCompleted}
      />
    );

    fireEvent.keyDown(
      screen.getByRole("button", { name: /tap the rose to see what it holds/i }),
      { key: "Enter" }
    );

    expect(onFirstBloom).toHaveBeenCalledTimes(1);
    expect(onBloomCompleted).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText(/you have always been my favorite chapter/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /replay bloom/i })
    ).not.toBeInTheDocument();
  });

  it("sanitizes Tap to Bloom configurations safely in validation layer", () => {
    const sanitized = sanitizeInteractiveElements([
      {
        id: "rose-val-1",
        type: "blooming_flower",
        title: "Custom Rose",
        flowerLabel: "Tap this rose",
        petalNote: "Secret inside petals",
        roseColor: "custom",
        customRoseHex: "#D1496E",
        bloomDurationMs: 9999,
        interactionMode: "hold",
        placement: "inside-letter",
        soundEffect: "harp-bloom",
        dedication: "To Elena",
        closingSignature: "Yours, Leo",
        secondMessage: "Second whisper",
        showDewDrops: false,
      },
      {
        id: "rose-bad-hex",
        type: "blooming_flower",
        title: "Fallback Rose",
        flowerLabel: "Tap me",
        petalNote: "Fallback",
        roseColor: "custom",
        customRoseHex: "javascript:alert(1)",
        bloomDurationMs: 200,
      },
    ]);

    expect(sanitized).toHaveLength(2);
    const first = sanitized[0] as BloomingFlowerElement;
    expect(first.roseColor).toBe("custom");
    expect(first.customRoseHex).toBe("#d1496e");
    expect(first.bloomDurationMs).toBe(4000);
    expect(first.interactionMode).toBe("hold");
    expect(first.placement).toBe("inside-letter");
    expect(first.soundEffect).toBe("harp-bloom");
    expect(first.showDewDrops).toBe(false);

    const second = sanitized[1] as BloomingFlowerElement;
    expect(second.customRoseHex).toBeUndefined();
    expect(second.bloomDurationMs).toBe(1200);
  });

  it("allows creators to customize Tap to Bloom options, preview inline, and persist draft changes", () => {
    vi.useRealTimers();
    let latest: InteractiveElement[] = [createDefaultElement("blooming_flower", "test")];
    const onChange = vi.fn((next: InteractiveElement[]) => {
      latest = next;
    });

    const { rerender, unmount: unmountBuilder } = render(
      <InteractiveElementsBuilder elements={latest} onChange={onChange} />
    );

    fireEvent.click(screen.getByRole("button", { name: /deep red/i }));
    rerender(<InteractiveElementsBuilder elements={latest} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText(/interaction style/i), {
      target: { value: "hold" },
    });
    rerender(<InteractiveElementsBuilder elements={latest} onChange={onChange} />);

    fireEvent.change(screen.getByLabelText(/layout placement/i), {
      target: { value: "inside-letter" },
    });
    rerender(<InteractiveElementsBuilder elements={latest} onChange={onChange} />);

    const updated = latest[0] as BloomingFlowerElement;
    expect(updated.roseColor).toBe("deep-red");
    expect(updated.interactionMode).toBe("hold");
    expect(updated.placement).toBe("inside-letter");

    // Inline preview works inside builder without leaving page
    fireEvent.click(screen.getByRole("button", { name: /preview rose/i }));
    expect(
      screen.getByRole("button", { name: /hide preview/i })
    ).toBeInTheDocument();
    unmountBuilder();

    // Draft persistence round-trip in LetterComposerPreview
    const { unmount } = render(<LetterComposerPreview />);
    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    }
    fireEvent.click(screen.getByRole("button", { name: /blooming flower/i }));
    fireEvent.click(screen.getByRole("button", { name: /^champagne$/i }));

    const savedJson = window.localStorage.getItem("everletter:studio-draft");
    expect(savedJson).toContain("champagne");
    unmount();

    // Reload studio and advance back to Stage 6 -> verify champagne rose persisted
    render(<LetterComposerPreview />);
    expect(
      screen.getByRole("button", { name: /champagne/i })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("renders inside-letter Tap to Bloom inside LetterPaper in Preview Theater with zero network calls", () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock;

    const previewLetter: LetterPresentation = {
      id: "preview-rose-inside",
      occasionName: "Romantic & Love",
      sender: "Julian",
      recipient: "My love,",
      closing: "Always,",
      sentAtLabel: "December 12, 2026",
      paperTone: "ivory",
      body: "An inside-letter rose waits below.",
      theme: DEFAULT_EXPERIENCE_THEME,
      interactiveElements: [
        makeRoseElement({
          id: "inside-rose-1",
          placement: "inside-letter",
          petalNote: "Kept inside your letter forever.",
        }),
      ],
      trackInteractions: true,
    };

    render(
      <CinematicPreviewTheater
        letter={previewLetter}
        onExitPreview={vi.fn()}
        onBackToEdit={vi.fn()}
      />
    );

    // Since only an inside-letter rose exists, scene jumps intro -> arrival -> seal -> open -> emerge -> content
    fireEvent.click(screen.getByRole("button", { name: /begin preview/i }));
    for (let i = 0; i < 4; i += 1) {
      fireEvent.click(
        screen.getByRole("button", {
          name: /continue|open seal|unfold letter/i,
        })
      );
    }

    fireEvent.click(
      screen.getByRole("button", { name: /tap the rose to see what it holds/i })
    );
    expect(
      screen.getByText(/kept inside your letter forever/i)
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("records flower_bloomed and rose_completed for delivered letters with tracking enabled", () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    global.fetch = fetchMock;

    const deliveredLetter: LetterPresentation = {
      id: "delivered-rose-letter",
      shareToken: "share-token-abc",
      occasionName: "Anniversary & Monthsary",
      sender: "Elena",
      recipient: "Dear Marco,",
      closing: "Forever,",
      sentAtLabel: "December 12, 2026",
      paperTone: "blush",
      body: "Open this when you miss me.",
      theme: { ...DEFAULT_EXPERIENCE_THEME, animationStyle: "none" },
      interactiveElements: [
        makeRoseElement({
          id: "rose-delivered-1",
          placement: "inside-letter",
          petalNote: "Meet me under the cherry tree.",
        }),
      ],
      trackInteractions: true,
    };

    render(<CinematicLetterExperience letter={deliveredLetter} />);

    fireEvent.click(
      screen.getByRole("button", { name: /tap the rose to see what it holds/i })
    );

    expect(
      screen.getByText(/meet me under the cherry tree/i)
    ).toBeInTheDocument();

    const calls = fetchMock.mock.calls.map((c) => JSON.parse(String(c[1]?.body)));
    expect(
      calls.some(
        (payload) =>
          payload.elementId === "rose-delivered-1" &&
          payload.interactionKind === "flower_bloomed"
      )
    ).toBe(true);
    expect(
      calls.some(
        (payload) =>
          payload.elementId === "rose-delivered-1" &&
          payload.interactionKind === "rose_completed"
      )
    ).toBe(true);
  });

  it("displays rose opened state, ID, first timestamp, and completion in sender's Private Letter Activity", async () => {
    vi.useRealTimers();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        events: [
          {
            id: "ev-2",
            letterId: "11111111-1111-4111-8111-111111111111",
            elementId: "rose-secret-1",
            elementType: "blooming_flower",
            interactionKind: "rose_completed",
            createdAt: "2026-12-12T10:05:00.000Z",
          },
          {
            id: "ev-1",
            letterId: "11111111-1111-4111-8111-111111111111",
            elementId: "rose-secret-1",
            elementType: "blooming_flower",
            interactionKind: "flower_bloomed",
            createdAt: "2026-12-12T10:04:58.000Z",
          },
        ],
      }),
    });

    const sentLetters: LetterSummaryRecord[] = [
      {
        id: "11111111-1111-4111-8111-111111111111",
        clientDraftKey: null,
        shareToken: "tok-1",
        status: "sent",
        wizardStep: 7,
        occasionSlug: "romantic-love",
        occasion: "Romantic & Love",
        recipientName: "Clara",
        recipient: "Dearest Clara,",
        sender: "Julian",
        isAnonymous: false,
        hasPassword: false,
        scheduledAt: null,
        expiresAt: null,
        sentAt: "2026-12-12T09:00:00.000Z",
        updatedAt: "2026-12-12T09:00:00.000Z",
      },
    ];

    render(
      <DashboardShell
        userEmail="julian@everletter.test"
        displayName="Julian"
        preferredLocale="en"
        letters={sentLetters}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /letter activity/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/tap to bloom rose \(rose-secret-1\)/i)
      ).toBeInTheDocument();
    });
    expect(screen.getByText("Completed")).toBeInTheDocument();
    expect(screen.getByText(/first interaction:/i)).toBeInTheDocument();
  });
});
