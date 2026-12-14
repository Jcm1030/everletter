import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CinematicPreviewTheater } from "@/components/studio/cinematic-preview-theater";
import { LetterComposerPreview } from "@/components/studio/letter-composer-preview";
import type { LetterPresentation } from "@/lib/letters/types";
import { parseMusicLink } from "@/lib/music/links";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
  }),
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

function buildRichPreviewLetter(): LetterPresentation {
  const spotify = parseMusicLink(
    "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT"
  );
  if (!spotify.valid) {
    throw new Error("Expected valid test music link");
  }

  return {
    id: "preview-letter-1",
    occasionName: "Anniversary & Monthsary",
    sender: "Julian",
    recipient: "My dearest Elena,",
    closing: "Always yours,",
    sentAtLabel: "December 11, 2026",
    paperTone: "blush",
    body: "Thank you for every quiet morning and shared smile this year.",
    photos: [
      {
        id: "photo-1",
        url: "https://cdn.example.com/coffee-walk.jpg",
        caption: "Our Sunday walk",
      },
    ],
    mediaItems: [
      {
        id: "vid-1",
        kind: "video",
        url: "https://cdn.example.com/rainy-walk.mp4",
        caption: "Rainy afternoon clip",
      },
      {
        id: "aud-1",
        kind: "audio",
        url: "https://cdn.example.com/voice-wish.mp3",
        caption: "Late night voice note",
      },
    ],
    music: spotify.link,
    theme: {
      paperTone: "blush",
      accentColor: "rose",
      typography: "serif",
      backgroundStyle: "watercolor-garden",
      illustration: "roses",
      animationStyle: "cinematic-bloom",
    },
    interactiveElements: [
      {
        id: "el-msg",
        type: "interactive_message",
        title: "Secret Note",
        prompt: "Unseal note",
        message: "Look in your coat pocket tomorrow morning.",
      },
      {
        id: "el-scratch",
        type: "scratch_card",
        title: "Golden Scratch",
        prompt: "Scratch card now",
        hiddenReveal: "Weekend pastry picnic!",
      },
      {
        id: "el-flip",
        type: "flip_card",
        title: "Memory Timeline",
        frontLabel: "Flip first chapter",
        backMessage: "Oct 14 at the little corner cafe.",
      },
      {
        id: "el-flower",
        type: "blooming_flower",
        title: "Garden Bouquet Rose",
        flowerLabel: "Bloom rose",
        petalNote: "Here is to a hundred more seasons.",
      },
      {
        id: "el-gift",
        type: "gift",
        title: "Surprise Box",
        giftTitle: "Pull ribbon to open",
        giftMessage: "Dinner reservations at 7 PM.",
      },
      {
        id: "el-q",
        type: "question",
        title: "Quick Check-in",
        question: "Favorite tea for Sunday?",
        options: ["Chamomile", "Jasmine"],
        allowCustomReply: true,
      },
      {
        id: "el-hunt",
        type: "treasure_hunt",
        title: "Two-Clue Hunt",
        clues: [{ id: "c1", hint: "First drink?", answer: "Latte" }],
        finalReward: "Keychain waiting by the door!",
      },
    ],
    trackInteractions: false,
  };
}

describe("CinematicPreviewTheater tap-by-tap interactive experience", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.useFakeTimers();
    stubMatchMedia(false);
    document.body.style.overflow = "";
    window.localStorage.clear();
    window.sessionStorage.clear();
    global.fetch = vi.fn().mockRejectedValue(
      new Error("Preview must never call network APIs")
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    global.fetch = originalFetch;
    document.body.style.overflow = "";
  });

  it("guides creator through intro and all 8 stages without auto-advancing, tests every element & media, replays cleanly, and stays strictly isolated", () => {
    const onExitPreview = vi.fn();
    const onBackToEdit = vi.fn();

    render(
      <CinematicPreviewTheater
        letter={buildRichPreviewLetter()}
        letterTitle="One Year Together"
        onExitPreview={onExitPreview}
        onBackToEdit={onBackToEdit}
      />
    );

    const dialog = screen.getByRole("dialog", {
      name: /cinematic interactive letter preview/i,
    });

    // Locks background page scroll immediately
    expect(document.body.style.overflow).toBe("hidden");
    expect(dialog).toHaveAttribute("data-preview-scene", "intro");
    expect(screen.getByText("One Year Together")).toBeInTheDocument();

    // Never auto-advances without user interaction
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(dialog).toHaveAttribute("data-preview-scene", "intro");

    // 0 -> 1: Begin Preview -> Interactive Moments BEFORE envelope & letter opening
    fireEvent.click(screen.getByRole("button", { name: /begin preview/i }));
    expect(dialog).toHaveAttribute("data-preview-scene", "stage_1_interactive");

    // Secret message
    fireEvent.click(screen.getByRole("button", { name: /unseal note/i }));
    expect(
      screen.getByText("Look in your coat pocket tomorrow morning.")
    ).toBeInTheDocument();

    // Scratch card
    fireEvent.click(screen.getByRole("button", { name: /scratch card now/i }));
    expect(screen.getByText("Weekend pastry picnic!")).toBeInTheDocument();

    // Flip card
    fireEvent.click(screen.getByRole("button", { name: /flip first chapter/i }));
    expect(
      screen.getByText("Oct 14 at the little corner cafe.")
    ).toBeInTheDocument();

    // Blooming flower
    fireEvent.click(screen.getByRole("button", { name: /bloom rose/i }));
    expect(
      screen.getByText(/here is to a hundred more seasons/i)
    ).toBeInTheDocument();

    // Gift box / pull ribbon
    fireEvent.click(screen.getByRole("button", { name: /pull ribbon to open/i }));
    expect(screen.getByText("Dinner reservations at 7 PM.")).toBeInTheDocument();

    // Question (simulation-only message)
    fireEvent.click(screen.getByRole("button", { name: "Chamomile" }));
    expect(
      screen.getByText(/preview reply: “chamomile” \(simulation only\)/i)
    ).toBeInTheDocument();

    // Treasure hunt
    fireEvent.change(screen.getByLabelText(/answer for clue 1/i), {
      target: { value: "latte" },
    });
    fireEvent.click(screen.getByRole("button", { name: /check answer/i }));
    expect(
      screen.getByText("Keychain waiting by the door!")
    ).toBeInTheDocument();

    expect(
      screen.getByText(/7 of 7 tested \(simulation only\)/i)
    ).toBeInTheDocument();

    // 1 -> 2: Continue -> Envelope Arrival & flowers bloom
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    expect(dialog).toHaveAttribute("data-preview-scene", "stage_2_bloom");
    expect(
      screen.getByText(/envelope addressed to my dearest elena/i)
    ).toBeInTheDocument();

    // 2 -> 3: Continue -> Tap wax seal prompt
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    expect(dialog).toHaveAttribute("data-preview-scene", "stage_3_seal_prompt");

    // 3 -> 4: Tapping the wax seal dissolves seal and opens flap
    fireEvent.click(
      screen.getByRole("button", {
        name: /tap envelope or wax seal to break seal/i,
      })
    );
    expect(dialog).toHaveAttribute("data-preview-scene", "stage_4_open");
    expect(
      screen.getByText(/wax seal dissolved—flap opened/i)
    ).toBeInTheDocument();

    // Test Previous scene navigation
    fireEvent.click(screen.getByRole("button", { name: /previous scene/i }));
    expect(dialog).toHaveAttribute("data-preview-scene", "stage_3_seal_prompt");
    fireEvent.click(screen.getByRole("button", { name: /open seal/i }));
    expect(dialog).toHaveAttribute("data-preview-scene", "stage_4_open");

    // 4 -> 5: Letter emerges
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    expect(dialog).toHaveAttribute("data-preview-scene", "stage_5_emerge");

    // 5 -> 6: Full letter content revealed with actual content
    fireEvent.click(screen.getByRole("button", { name: /unfold letter/i }));
    expect(dialog).toHaveAttribute("data-preview-scene", "stage_6_content");
    expect(
      screen.getByText(
        "Thank you for every quiet morning and shared smile this year."
      )
    ).toBeInTheDocument();
    expect(screen.getByText("Julian")).toBeInTheDocument();

    // 6 -> 7: Media & Soundtrack Testing (Photo lightbox, video, audio, Spotify)
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    expect(dialog).toHaveAttribute("data-preview-scene", "stage_7_media");

    expect(screen.getByText("Rainy afternoon clip")).toBeInTheDocument();
    expect(screen.getByText("Late night voice note")).toBeInTheDocument();
    expect(screen.getByTitle(/spotify track player/i)).toBeInTheDocument();

    // Inspect photo lightbox & close it with close button
    fireEvent.click(
      screen.getByRole("button", { name: /view photo: our sunday walk/i })
    );
    expect(
      screen.getByRole("dialog", { name: /inspect photo/i })
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /close photo inspection/i })
    );
    expect(
      screen.queryByRole("dialog", { name: /inspect photo/i })
    ).not.toBeInTheDocument();

    // 7 -> 8: Closing Scene
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    expect(dialog).toHaveAttribute("data-preview-scene", "stage_8_closing");
    expect(
      screen.getByText(/end of preview · simulation complete/i)
    ).toBeInTheDocument();

    // Replay from beginning resets scene & keepsake states cleanly
    fireEvent.click(
      screen.getByRole("button", { name: /replay from beginning/i })
    );
    expect(dialog).toHaveAttribute("data-preview-scene", "intro");

    // Zero network requests, zero sessionStorage tracking
    expect(global.fetch).not.toHaveBeenCalled();
    expect(window.sessionStorage.length).toBe(0);

    // Back to Edit and Exit Preview controls work cleanly
    fireEvent.click(screen.getByRole("button", { name: /back to edit/i }));
    expect(onBackToEdit).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onExitPreview).toHaveBeenCalledTimes(1);
  });

  it("supports keyboard stepping, respects prefers-reduced-motion, and integrates directly into the guided wizard", () => {
    stubMatchMedia(true);

    render(<LetterComposerPreview />);

    // Enter Step 2 and fill recipient + sender
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.change(screen.getByLabelText(/recipient name or nickname/i), {
      target: { value: "Nora" },
    });
    fireEvent.change(screen.getByLabelText(/your signature/i), {
      target: { value: "Leo" },
    });

    // Step 3 -> Step 4 (Write)
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));

    fireEvent.change(screen.getByLabelText(/your letter/i), {
      target: { value: "A real message written inside the guided wizard." },
    });

    // Launch Preview directly from Step 4 bottom bar
    fireEvent.click(screen.getByRole("button", { name: /^preview$/i }));
    const dialog = screen.getByRole("dialog", {
      name: /cinematic interactive letter preview/i,
    });
    expect(dialog).toHaveAttribute("data-preview-scene", "intro");
    expect(screen.getByText(/a letter for dear nora/i)).toBeInTheDocument();

    // Keyboard ArrowRight steps forward through scenes even with reduced motion enabled
    for (let s = 1; s <= 5; s += 1) {
      fireEvent.keyDown(window, { key: "ArrowRight" });
    }
    expect(dialog).toHaveAttribute("data-preview-scene", "stage_5_content");
    expect(
      within(dialog).getByText(
        "A real message written inside the guided wizard."
      )
    ).toBeInTheDocument();
    expect(within(dialog).getByText("Leo")).toBeInTheDocument();

    // Exit preview closes modal cleanly back to editor
    fireEvent.click(screen.getByRole("button", { name: /exit preview/i }));
    expect(
      screen.queryByRole("dialog", {
        name: /cinematic interactive letter preview/i,
      })
    ).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe("");
    expect(screen.getByText(/step 4 of 7/i)).toBeInTheDocument();
  });
});
