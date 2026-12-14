import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { InteractiveElementsRenderer } from "@/components/letter/interactive-elements-renderer";
import { LetterComposerPreview } from "@/components/studio/letter-composer-preview";
import {
  DEFAULT_EXPERIENCE_THEME,
  type InteractiveElement,
} from "@/lib/experiences/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    back: vi.fn(),
  }),
}));

function advanceSteps(count: number) {
  for (let i = 0; i < count; i += 1) {
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
  }
}

describe("Two-path studio customization, builder CRUD, and personal templates", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("allows selecting a preset, customizing text, switching to blank without forced elements, and adding/reordering/duplicating/deleting elements", () => {
    render(<LetterComposerPreview />);

    // Advance from Stage 1 (Occasion) -> Stage 2 (Details) -> Stage 3 (Experience)
    advanceSteps(2);

    // Select Secret Adventure preset in Stage 3
    fireEvent.click(screen.getByRole("button", { name: /secret adventure/i }));

    // Advance to Stage 4 (Write) and customize salutation
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    const salutation = screen.getByLabelText(/salutation/i) as HTMLInputElement;
    expect(salutation.value).toContain("Dear Adventurer");

    fireEvent.change(salutation, { target: { value: "Dear Maya," } });
    expect(salutation.value).toBe("Dear Maya,");

    // Go back to Stage 3 and switch to blank letter canvas (no forced interactive elements)
    fireEvent.click(screen.getByRole("button", { name: /^back$/i }));
    fireEvent.click(
      screen.getByRole("button", { name: /start from blank letter/i })
    );

    // Move to Stage 6 (Interactive Moments): Write -> Media -> Moments
    advanceSteps(3);
    expect(
      screen.getByText(/no interactive elements added yet/i)
    ).toBeInTheDocument();

    // Add two optional interactive elements
    fireEvent.click(screen.getByRole("button", { name: /^flip card$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^gift$/i }));

    expect(screen.getByText(/1\. keepsake flip card/i)).toBeInTheDocument();
    expect(screen.getByText(/2\. wrapped gift/i)).toBeInTheDocument();

    // Move Gift up so it becomes #1
    fireEvent.click(
      screen.getByRole("button", { name: /move wrapped gift up/i })
    );
    expect(screen.getByText(/1\. wrapped gift/i)).toBeInTheDocument();

    // Duplicate Wrapped Gift
    fireEvent.click(
      screen.getByRole("button", { name: /duplicate wrapped gift/i })
    );
    expect(
      screen.getAllByText(/wrapped gift \(copy\)/i).length
    ).toBeGreaterThanOrEqual(1);

    // Delete the duplicate
    fireEvent.click(
      screen.getByRole("button", { name: /delete wrapped gift \(copy\)/i })
    );
    expect(
      screen.queryByText(/wrapped gift \(copy\)/i)
    ).not.toBeInTheDocument();
  });

  it("saves a personal creation as a private reusable template and reloads it", async () => {
    render(<LetterComposerPreview />);

    // Stage 1 -> Stage 2 -> Stage 3
    advanceSteps(2);

    fireEvent.click(
      screen.getByRole("button", { name: /start from blank letter/i })
    );

    // Step back to Stage 2 to customize salutation, then forward to Stage 3 to save template
    fireEvent.click(screen.getByRole("button", { name: /^back$/i }));
    fireEvent.change(screen.getByLabelText(/salutation/i), {
      target: { value: "Dear Custom Friend," },
    });
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));

    fireEvent.change(screen.getByLabelText(/template name/i), {
      target: { value: "Sunday Tea Template" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /save as personal template/i })
    );

    expect(await screen.findByText("Sunday Tea Template")).toBeInTheDocument();

    // Change salutation in Stage 2 then reload saved template in Stage 3
    fireEvent.click(screen.getByRole("button", { name: /^back$/i }));
    fireEvent.change(screen.getByLabelText(/salutation/i), {
      target: { value: "Changed Salutation" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.click(
      await screen.findByRole("button", { name: /^load$/i })
    );

    fireEvent.click(screen.getByRole("button", { name: /^back$/i }));
    expect(
      (screen.getByLabelText(/salutation/i) as HTMLInputElement).value
    ).toBe("Dear Custom Friend,");
  });

  it("shows live paper preview while writing, supports new font choices, restores previous writing, and resets drafts", () => {
    render(<LetterComposerPreview />);

    // Stage 1 -> Stage 2 -> Stage 3 -> Stage 4 (Write)
    advanceSteps(3);
    const livePreview = screen.getByLabelText(/live look/i);
    expect(livePreview).toBeInTheDocument();

    const bodyInput = screen.getByLabelText(/your letter/i);
    fireEvent.change(bodyInput, {
      target: { value: "My handwritten memory for tonight." },
    });
    expect(livePreview).toHaveTextContent("My handwritten memory for tonight.");

    // Go back to Stage 3, apply another preset, then restore custom writing
    fireEvent.click(screen.getByRole("button", { name: /^back$/i }));
    fireEvent.click(screen.getByRole("button", { name: /birthday surprise/i }));
    fireEvent.click(screen.getByRole("button", { name: /restore my words/i }));
    advanceSteps(1);
    expect((screen.getByLabelText(/your letter/i) as HTMLTextAreaElement).value).toBe(
      "My handwritten memory for tonight."
    );

    // Stage 5: select a newly added font specimen (Calligraphy Script)
    advanceSteps(1);
    const scriptBtn = screen.getByRole("button", { name: /calligraphy script/i });
    fireEvent.click(scriptBtn);
    expect(scriptBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText(/live look/i).innerHTML).toContain(
      "font-letter-script"
    );

    // Stage 6: Treasure hunt add/remove clues
    advanceSteps(1);
    fireEvent.click(screen.getByRole("button", { name: /^treasure hunt$/i }));
    fireEvent.click(screen.getByRole("button", { name: /add clue/i }));
    expect(screen.getByRole("button", { name: /remove clue 3/i })).toBeInTheDocument();

    // New letter two-step reset confirmation
    fireEvent.click(screen.getByRole("button", { name: /new letter/i }));
    fireEvent.click(screen.getByRole("button", { name: /clear draft\?/i }));
    expect(screen.getByText(/step 1 of 7/i)).toBeInTheDocument();
  });
});

describe("InteractiveElementsRenderer supports all 7 keepsake elements", () => {
  it("triggers interactions for message, question, scratch card, flip card, blooming flower, gift, and treasure hunt", () => {
    const onInteract = vi.fn();
    const elements: InteractiveElement[] = [
      {
        id: "el-msg",
        type: "interactive_message",
        title: "Secret Note",
        prompt: "Open secret",
        message: "You are amazing.",
      },
      {
        id: "el-q",
        type: "question",
        title: "Memory Check",
        question: "Favorite treat?",
        options: ["Croissant", "Matcha"],
        allowCustomReply: true,
      },
      {
        id: "el-scratch",
        type: "scratch_card",
        title: "Gold Foil",
        prompt: "Scratch me",
        hiddenReveal: "Free ice cream!",
      },
      {
        id: "el-flip",
        type: "flip_card",
        title: "Polaroid",
        frontLabel: "Turn card",
        backMessage: "Summer 2025",
      },
      {
        id: "el-flower",
        type: "blooming_flower",
        title: "Garden Rose",
        flowerLabel: "Bloom rose",
        petalNote: "Stay radiant",
      },
      {
        id: "el-gift",
        type: "gift",
        title: "Present",
        giftTitle: "Unwrap present",
        giftMessage: "Dinner voucher",
      },
      {
        id: "el-hunt",
        type: "treasure_hunt",
        title: "Clue Trail",
        clues: [{ id: "c1", hint: "Morning drink?", answer: "Coffee" }],
        finalReward: "Weekend brunch!",
      },
    ];

    render(
      <InteractiveElementsRenderer
        elements={elements}
        theme={DEFAULT_EXPERIENCE_THEME}
        onInteract={onInteract}
      />
    );

    // 1. Interactive message
    fireEvent.click(screen.getByRole("button", { name: /open secret/i }));
    expect(screen.getByText("You are amazing.")).toBeInTheDocument();

    // 2. Question
    fireEvent.click(screen.getByRole("button", { name: "Croissant" }));
    expect(screen.getByText(/saved response: “croissant”/i)).toBeInTheDocument();

    // 3. Scratch card
    fireEvent.click(screen.getByRole("button", { name: /scratch me/i }));
    expect(screen.getByText("Free ice cream!")).toBeInTheDocument();

    // 4. Flip card
    fireEvent.click(screen.getByRole("button", { name: /turn card/i }));
    expect(screen.getByText("Summer 2025")).toBeInTheDocument();

    // 5. Blooming flower
    fireEvent.click(screen.getByRole("button", { name: /bloom rose/i }));
    expect(screen.getByText(/stay radiant/i)).toBeInTheDocument();

    // 6. Gift
    fireEvent.click(screen.getByRole("button", { name: /unwrap present/i }));
    expect(screen.getByText("Dinner voucher")).toBeInTheDocument();

    // 7. Treasure hunt
    fireEvent.change(screen.getByLabelText(/answer for clue 1/i), {
      target: { value: "coffee" },
    });
    fireEvent.click(screen.getByRole("button", { name: /check answer/i }));
    expect(screen.getByText("Weekend brunch!")).toBeInTheDocument();

    expect(onInteract).toHaveBeenCalledTimes(7);
  });
});
