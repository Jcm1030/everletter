import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CinematicLetterExperience } from "@/components/letter/cinematic-letter-experience";
import { CinematicPreviewTheater } from "@/components/studio/cinematic-preview-theater";
import { LetterComposerPreview } from "@/components/studio/letter-composer-preview";
import {
  DEFAULT_ENVELOPE_STYLE,
  DEFAULT_LETTER_SHEET_STYLE,
} from "@/lib/experiences/artifact";
import { DEFAULT_EXPERIENCE_THEME } from "@/lib/experiences/types";
import {
  sanitizePersonalTemplateInput,
  sanitizeThemeConfig,
} from "@/lib/experiences/validation";
import {
  mapLetterRowToDraftPayload,
  sanitizeGuidedLetterPayload,
} from "@/lib/letters/drafts";
import type { LetterPresentation } from "@/lib/letters/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
  }),
}));

function advanceSteps(count: number) {
  for (let i = 0; i < count; i += 1) {
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
  }
}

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

describe("Editable Envelope & Letter Artifact integration", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    document.body.style.overflow = "";
    stubMatchMedia(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.style.overflow = "";
  });

  it("edits envelope and letter sheet independently in Stage 5, previews live front/back/letter, and restores defaults", () => {
    render(<LetterComposerPreview />);

    // Move to Stage 4 and write custom copy
    advanceSteps(3);
    fireEvent.change(screen.getByLabelText(/your letter/i), {
      target: { value: "Saved stationery note under the olive tree." },
    });

    // Move to Stage 5 (Personalization)
    advanceSteps(1);

    const liveCard = screen.getByLabelText(/live look/i);
    expect(liveCard).toHaveTextContent(
      "Saved stationery note under the olive tree."
    );

    // Focus Envelope tab -> switches live preview to Envelope Back automatically
    fireEvent.click(screen.getByRole("tab", { name: /^envelope$/i }));
    expect(
      liveCard.querySelector('[data-envelope-side="back"]')
    ).toBeInTheDocument();

    // Edit envelope color, texture, seal shape, seal color, and custom monogram emblem
    fireEvent.click(screen.getByRole("button", { name: /^champagne$/i }));
    fireEvent.change(screen.getByLabelText(/envelope texture/i), {
      target: { value: "silk-shimmer" },
    });
    fireEvent.change(screen.getByLabelText(/seal shape/i), {
      target: { value: "scalloped-petal" },
    });
    fireEvent.click(screen.getByRole("button", { name: /deep crimson/i }));
    fireEvent.change(screen.getByLabelText(/seal emblem/i), {
      target: { value: "custom" },
    });
    fireEvent.change(screen.getByLabelText(/initials \/ emblem/i), {
      target: { value: "E&M" },
    });

    const envelopeEl = liveCard.querySelector('[data-envelope-side="back"]');
    expect(envelopeEl).toHaveAttribute("data-envelope-color", "champagne");
    expect(envelopeEl).toHaveAttribute("data-envelope-texture", "silk-shimmer");
    const sealEl = liveCard.querySelector("[data-wax-shape]");
    expect(sealEl).toHaveAttribute("data-wax-shape", "scalloped-petal");
    expect(sealEl).toHaveAttribute("data-wax-color", "crimson");
    expect(liveCard).toHaveTextContent("E&M");

    // Toggle Envelope Front view
    fireEvent.click(screen.getByRole("tab", { name: /envelope front/i }));
    expect(
      liveCard.querySelector('[data-envelope-side="front"]')
    ).toBeInTheDocument();

    // Switch back to Envelope Back and tap wax seal to test 3D flap opening
    fireEvent.click(screen.getByRole("tab", { name: /envelope back/i }));
    fireEvent.click(
      screen.getByRole("button", { name: /tap seal to preview opening/i })
    );
    expect(
      liveCard.querySelector('[data-flap-open="true"]')
    ).toBeInTheDocument();

    // Focus Letter Sheet tab -> switches live preview to Letter Sheet
    fireEvent.click(screen.getByRole("tab", { name: /^letter sheet$/i }));
    fireEvent.change(screen.getByLabelText(/paper texture/i), {
      target: { value: "ruled-stationery" },
    });
    fireEvent.change(screen.getByLabelText(/font size/i), {
      target: { value: "lg" },
    });
    fireEvent.change(screen.getByLabelText(/alignment/i), {
      target: { value: "center" },
    });
    fireEvent.change(screen.getByLabelText(/line spacing/i), {
      target: { value: "airy" },
    });
    fireEvent.change(screen.getByLabelText(/page margins/i), {
      target: { value: "generous" },
    });

    const paperNode = liveCard.querySelector("[data-letter-paper-color]");
    expect(paperNode).toHaveAttribute(
      "data-letter-texture",
      "ruled-stationery"
    );
    expect(paperNode).toHaveAttribute("data-letter-margin", "generous");
    const contentNode = liveCard.querySelector("[data-letter-align]");
    expect(contentNode).toHaveAttribute("data-letter-align", "center");
    expect(contentNode).toHaveAttribute("data-letter-size", "lg");
    expect(contentNode).toHaveAttribute("data-letter-spacing", "airy");

    // Restore default styling resets to warm ivory + blush seal + cotton rag defaults
    fireEvent.click(screen.getByRole("button", { name: /restore defaults/i }));
    fireEvent.click(screen.getByRole("tab", { name: /envelope back/i }));
    const resetEnv = liveCard.querySelector('[data-envelope-side="back"]');
    expect(resetEnv).toHaveAttribute(
      "data-envelope-color",
      DEFAULT_ENVELOPE_STYLE.bodyColor
    );
    const resetSeal = liveCard.querySelector("[data-wax-color]");
    expect(resetSeal).toHaveAttribute(
      "data-wax-color",
      DEFAULT_ENVELOPE_STYLE.waxSeal.color
    );
  });

  it("persists envelope and letter customization across localStorage drafts, templates, and DB payload mapping", () => {
    const customTheme = {
      ...DEFAULT_EXPERIENCE_THEME,
      paperTone: "sage" as const,
      typography: "literary" as const,
      envelopeStyle: {
        ...DEFAULT_ENVELOPE_STYLE,
        bodyColor: "blush" as const,
        texture: "deckled-paper" as const,
        botanicalAccent: "pressed-leaves" as const,
        waxSeal: {
          shape: "heart-medallion" as const,
          color: "champagne" as const,
          emblem: "flower" as const,
          emblemText: "",
        },
      },
      letterStyle: {
        ...DEFAULT_LETTER_SHEET_STYLE,
        paperColor: "sage" as const,
        texture: "handmade-grain" as const,
        fontSize: "lg" as const,
        textAlign: "center" as const,
        signatureAlign: "right" as const,
      },
    };

    const sanitizedTheme = sanitizeThemeConfig(customTheme);
    expect(sanitizedTheme.envelopeStyle?.bodyColor).toBe("blush");
    expect(sanitizedTheme.envelopeStyle?.waxSeal.shape).toBe("heart-medallion");
    expect(sanitizedTheme.envelopeStyle?.waxSeal.emblem).toBe("flower");
    expect(sanitizedTheme.letterStyle?.signatureAlign).toBe("right");

    const guidedPayload = sanitizeGuidedLetterPayload({
      action: "save_draft",
      clientDraftKey: "11111111-1111-4111-8111-111111111111",
      wizardStep: 5,
      occasionSlug: "romantic-love",
      creationMode: "custom",
      recipientName: "Clara",
      recipient: "Dear Clara,",
      body: "Saved letter body",
      closing: "Warmly,",
      sender: "Julian",
      theme: customTheme,
    });
    expect(guidedPayload.valid).toBe(true);
    if (guidedPayload.valid) {
      expect(guidedPayload.data.theme.envelopeStyle?.waxSeal.color).toBe(
        "champagne"
      );
      expect(guidedPayload.data.theme.letterStyle?.textAlign).toBe("center");
    }

    const templateInput = sanitizePersonalTemplateInput({
      name: "Pressed Botanicals Keepsake",
      occasion: "Romantic & Love",
      creationMode: "custom",
      theme: customTheme,
      recipient: "Dear Clara,",
      body: "Template body",
      closing: "Warmly,",
      sender: "Julian",
    });
    expect(templateInput.valid).toBe(true);
    if (templateInput.valid) {
      expect(templateInput.data.theme.envelopeStyle?.botanicalAccent).toBe(
        "pressed-leaves"
      );
    }

    const mappedRow = mapLetterRowToDraftPayload({
      id: "letter-row-1",
      theme_config: customTheme,
      recipient_salutation: "Dear Clara,",
      body: "DB saved body",
      closing_line: "Always,",
      sender_display_name: "Julian",
    });
    expect(mappedRow.theme?.envelopeStyle?.texture).toBe("deckled-paper");
    expect(mappedRow.theme?.letterStyle?.fontSize).toBe("lg");

    // Also confirm reopening localStorage draft restores custom envelope/letter styling
    window.localStorage.setItem(
      "everletter:studio-draft",
      JSON.stringify({
        wizardStep: 5,
        theme: customTheme,
        body: "Reopened draft message",
      })
    );
    render(<LetterComposerPreview />);
    const liveLook = screen.getByLabelText(/live look/i);
    expect(liveLook).toHaveTextContent("Reopened draft message");
    expect(
      liveLook.querySelector("[data-letter-paper-color]")
    ).toHaveAttribute("data-letter-paper-color", "sage");
  });

  it("renders saved envelope and letter customization inside CinematicPreviewTheater and CinematicLetterExperience opening stages", () => {
    vi.useFakeTimers();

    const bespokeLetter: LetterPresentation = {
      id: "letter-bespoke-1",
      occasionName: "Anniversary & Monthsary",
      sender: "Elena",
      recipient: "My dearest Leo,",
      closing: "Forever yours,",
      sentAtLabel: "December 12, 2026",
      paperTone: "parchment",
      body: "Bespoke words tucked inside handmade stationery.",
      theme: {
        paperTone: "parchment",
        accentColor: "champagne",
        typography: "literary",
        backgroundStyle: "warm-parchment",
        illustration: "pressed-botanicals",
        animationStyle: "cinematic-bloom",
        envelopeStyle: {
          bodyColor: "midnight",
          texture: "silk-shimmer",
          borderStyle: "double-filigree",
          botanicalAccent: "constellation-sprig",
          waxSeal: {
            shape: "square-signet",
            color: "champagne",
            emblem: "monogram",
            emblemText: "L&E",
          },
        },
        letterStyle: {
          ...DEFAULT_LETTER_SHEET_STYLE,
          paperColor: "parchment",
          texture: "ruled-stationery",
          textAlign: "center",
          signatureAlign: "right",
        },
      },
    };

    // 1. Check creator CinematicPreviewTheater renders custom midnight envelope + L&E seal
    const { unmount } = render(
      <CinematicPreviewTheater
        letter={bespokeLetter}
        onExitPreview={vi.fn()}
        onBackToEdit={vi.fn()}
      />
    );
    const dialog = screen.getByRole("dialog", {
      name: /cinematic interactive letter preview/i,
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /begin preview/i }));
    const theaterEnv = dialog.querySelector("[data-envelope-color]");
    expect(theaterEnv).toHaveAttribute("data-envelope-color", "midnight");
    expect(within(dialog).getByText("L&E")).toBeInTheDocument();

    for (let i = 0; i < 4; i += 1) {
      fireEvent.click(
        within(dialog).getByRole("button", {
          name: /continue|open seal|unfold letter/i,
        })
      );
    }
    expect(dialog).toHaveAttribute("data-preview-scene", "stage_5_content");
    expect(
      dialog.querySelector("[data-letter-texture]")
    ).toHaveAttribute("data-letter-texture", "ruled-stationery");
    expect(
      dialog.querySelector("[data-signature-align]")
    ).toHaveAttribute("data-signature-align", "right");
    unmount();

    // 2. Check recipient CinematicLetterExperience animates with same saved design
    render(<CinematicLetterExperience letter={bespokeLetter} />);
    const reader = screen.getByRole("region", {
      name: /full-screen letter reading experience/i,
    });
    act(() => {
      vi.advanceTimersByTime(1300);
    });
    expect(reader).toHaveAttribute("data-stage", "arrival");
    expect(
      reader.querySelector("[data-envelope-color]")
    ).toHaveAttribute("data-envelope-color", "midnight");
    expect(within(reader).getByText("L&E")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1700);
    });
    expect(reader).toHaveAttribute("data-stage", "opening");
    expect(
      reader.querySelector('[data-flap-open="true"]')
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1400);
    });
    expect(reader).toHaveAttribute("data-stage", "emergence");
    expect(
      reader.querySelector('[data-animation-phase="unfold"]')
    ).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1400);
    });
    expect(reader).toHaveAttribute("data-stage", "revealed");
    expect(
      within(reader).getByText(
        "Bespoke words tucked inside handmade stationery."
      )
    ).toBeInTheDocument();
  });
});
