import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CreatePage from "@/app/(public)/create/page";
import { InteractiveElementsBuilder } from "@/components/studio/interactive-elements-builder";
import { LetterComposerPreview } from "@/components/studio/letter-composer-preview";
import { MediaAttachmentsEditor } from "@/components/studio/media-attachments-editor";
import { ThemeCustomizer } from "@/components/studio/theme-customizer";
import { WizardStepSend } from "@/components/studio/wizard-step-send";
import {
  DEFAULT_EXPERIENCE_THEME,
  type InteractiveElement,
} from "@/lib/experiences/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
  }),
}));

describe("Phase 3 Creation Studio & Mobile Ergonomics", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("defaults /create to guided 2D mode unless ?mode=3d is explicitly set", async () => {
    const defaultTree = await CreatePage({
      searchParams: Promise.resolve({}),
    });
    const { unmount } = render(defaultTree);

    expect(
      screen.getByRole("heading", { name: /create a custom letter/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText(/^full-screen 3d writing room$/i)
    ).not.toBeInTheDocument();
    unmount();

    const mode3dTree = await CreatePage({
      searchParams: Promise.resolve({ mode: "3d" }),
    });
    render(mode3dTree);
    expect(
      screen.getByLabelText(/^full-screen 3d writing room$/i)
    ).toBeInTheDocument();
  });

  it("shows dismissible fallback notice for invalid preset or occasion params without crashing", () => {
    const { unmount } = render(
      <LetterComposerPreview initialPresetSlug="non-existent-preset" />
    );
    const presetNotice = screen.getByRole("status");
    expect(presetNotice).toHaveTextContent(/non-existent-preset/i);
    expect(screen.getByText(/step 1 of 7/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^dismiss$/i }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    unmount();

    window.localStorage.clear();
    render(
      <LetterComposerPreview initialOccasionSlug="unknown-occasion-slug" />
    );
    expect(screen.getByRole("status")).toHaveTextContent(
      /unknown-occasion-slug/i
    );
  });

  it("switches between default 2D studio and optional 3D Writing Room while keeping draft edits", () => {
    render(<LetterComposerPreview />);

    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.change(screen.getByLabelText(/recipient name or nickname/i), {
      target: { value: "Clara" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));

    const bodyInput = screen.getByLabelText(/your letter/i) as HTMLTextAreaElement;
    fireEvent.change(bodyInput, {
      target: { value: "Preserved words across 2D and 3D modes." },
    });

    fireEvent.click(screen.getByRole("button", { name: /3d writing room/i }));
    expect(
      screen.getByLabelText(/^full-screen 3d writing room$/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /2d studio/i }));
    expect(
      screen.queryByLabelText(/^full-screen 3d writing room$/i)
    ).not.toBeInTheDocument();
    expect(
      (screen.getByLabelText(/your letter/i) as HTMLTextAreaElement).value
    ).toBe("Preserved words across 2D and 3D modes.");
  });

  it("opens mobile live stationery preview dialog in Stage 4 and closes with Escape while maintaining a single Live look landmark", () => {
    render(<LetterComposerPreview />);

    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.change(screen.getByLabelText(/recipient name or nickname/i), {
      target: { value: "Clara" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));

    // Single aside landmark for desktop/inline Live look
    expect(screen.getAllByLabelText(/live look/i)).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: /preview sheet/i }));
    const dialog = screen.getByRole("dialog", {
      name: /live stationery preview/i,
    });
    expect(dialog).toBeInTheDocument();
    expect(
      within(dialog).getByRole("tab", { name: /envelope back/i })
    ).toBeInTheDocument();

    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(
      screen.queryByRole("dialog", { name: /live stationery preview/i })
    ).not.toBeInTheDocument();
  });

  it("organizes ThemeCustomizer into 5 collapsible accordion groups with customized status tracking", () => {
    const onChange = vi.fn();
    const customizedTheme = {
      ...DEFAULT_EXPERIENCE_THEME,
      accentColor: "champagne" as const,
      typography: "script" as const,
    };

    const { rerender } = render(
      <ThemeCustomizer theme={DEFAULT_EXPERIENCE_THEME} onChange={onChange} />
    );

    const groupNames = [
      /overall style/i,
      /typography/i,
      /paper & decoration/i,
      /envelope & seal/i,
      /motion & atmosphere/i,
    ];
    for (const pattern of groupNames) {
      const btn = screen.getByRole("button", { name: pattern });
      expect(btn).toHaveAttribute("aria-expanded", "true");
    }

    // Collapse Overall Style and re-open
    const overallBtn = screen.getByRole("button", { name: /overall style/i });
    fireEvent.click(overallBtn);
    expect(overallBtn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText(/paper finish/i)).not.toBeInTheDocument();

    fireEvent.click(overallBtn);
    expect(overallBtn).toHaveAttribute("aria-expanded", "true");

    // Customized status reflects updated theme
    rerender(<ThemeCustomizer theme={customizedTheme} onChange={onChange} />);
    expect(screen.getAllByText(/^customized$/i).length).toBeGreaterThanOrEqual(
      2
    );
  });

  it("categorizes all 7 interactive elements cleanly and explains recipient interactions on added cards", () => {
    let elements: InteractiveElement[] = [];
    const { rerender } = render(
      <InteractiveElementsBuilder
        elements={elements}
        onChange={(next) => {
          elements = next;
        }}
      />
    );

    expect(screen.getByText(/notes & prompts/i)).toBeInTheDocument();
    expect(screen.getByText(/reveals & flowers/i)).toBeInTheDocument();
    expect(screen.getByText(/gifts & adventures/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^flip card$/i }));
    rerender(
      <InteractiveElementsBuilder
        elements={elements}
        onChange={(next) => {
          elements = next;
        }}
      />
    );

    expect(screen.getByText(/what your recipient does:/i)).toBeInTheDocument();
    expect(
      screen.getAllByText(
        /your recipient flips a double-sided keepsake card from front to back/i
      )
    ).toHaveLength(2);
  });

  it("displays private media storage honesty guidance in MediaAttachmentsEditor", () => {
    render(<MediaAttachmentsEditor items={[]} onChange={vi.fn()} />);

    expect(
      screen.getByText(
        /device uploads save privately to your account storage \(sign-in required to send\)/i
      )
    ).toBeInTheDocument();
  });

  it("shows Pre-Send Summary Checklist inside WizardStepSend reflecting security and timing", () => {
    render(
      <WizardStepSend
        occasionSlug="anniversary"
        occasionName="Anniversary"
        recipientName="Clara"
        recipient="Dearest Clara,"
        body="Every year with you shines."
        closing="Forever,"
        sender="Milo"
        isAnonymous={false}
        theme={DEFAULT_EXPERIENCE_THEME}
        interactiveElements={[]}
        mediaItems={[]}
        selectedMusic={null}
        trackInteractions={true}
        onToggleTracking={vi.fn()}
        previewEvents={[]}
        onClearPreviewEvents={vi.fn()}
        onRecordPreviewEvent={vi.fn()}
        notifyOnOpen={true}
        onToggleNotifyOnOpen={vi.fn()}
        allowMediaDownloads={false}
        onToggleAllowMediaDownloads={vi.fn()}
        scheduledAt=""
        onChangeScheduledAt={vi.fn()}
        expiresAt=""
        onChangeExpiresAt={vi.fn()}
        letterPassword="our-secret-passcode"
        onChangeLetterPassword={vi.fn()}
        hasExistingPassword={false}
        clearPassword={false}
        onToggleClearPassword={vi.fn()}
        studioDraft={{
          id: "draft-1",
          creationMode: "custom",
          presetSlug: null,
          occasion: "Anniversary",
          theme: DEFAULT_EXPERIENCE_THEME,
          recipient: "Dearest Clara,",
          body: "Every year with you shines.",
          closing: "Forever,",
          sender: "Milo",
          interactiveElements: [],
          mediaItems: [],
          music: null,
          trackInteractions: true,
        }}
        onApplyTemplate={vi.fn()}
        onJumpToStep={vi.fn()}
        onOpenFullScreen={vi.fn()}
        onSendLetter={vi.fn()}
        sending={false}
        sendError={null}
        requiresAuth={false}
        sentShareUrl={null}
      />
    );

    expect(screen.getByText(/pre-send summary/i)).toBeInTheDocument();
    expect(screen.getByText(/new passcode set/i)).toBeInTheDocument();
    expect(screen.getByText(/immediate delivery on confirm/i)).toBeInTheDocument();
    expect(screen.getByText(/interactions tracked privately/i)).toBeInTheDocument();
    expect(screen.getByText(/media downloads disabled/i)).toBeInTheDocument();
  });
});
