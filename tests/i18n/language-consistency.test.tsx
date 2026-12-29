import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { SiteFooter } from "@/components/landing/site-footer";
import { SiteHeader } from "@/components/navigation/site-header";
import { CinematicLetterExperience } from "@/components/letter/cinematic-letter-experience";
import { CinematicPreviewTheater } from "@/components/studio/cinematic-preview-theater";
import { LetterComposerPreview } from "@/components/studio/letter-composer-preview";
import type { LetterPresentation } from "@/lib/letters/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/create",
}));

function clearLocaleState() {
  window.localStorage.clear();
  window.sessionStorage.clear();
  document.cookie = "everletter_locale=; path=/; max-age=0";
  document.documentElement.lang = "en";
}

function stubMatchMedia(reduced = false) {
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

describe("Language consistency, English default, and user-content preservation", () => {
  beforeEach(() => {
    clearLocaleState();
    stubMatchMedia(true);
  });

  afterEach(() => {
    clearLocaleState();
  });

  it("defaults to English across custom letter studio without leaking Filipino text", () => {
    render(<LetterComposerPreview />);

    expect(screen.getByText(/step 1 of 7/i)).toBeInTheDocument();
    expect(screen.getByText("Romantic & Love")).toBeInTheDocument();
    expect(screen.queryByText(/romantiko at pag-ibig/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/matalik na kaibigan/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/hakbang/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));

    const recipientInput = screen.getByLabelText(
      /recipient name or nickname/i
    ) as HTMLInputElement;
    expect(recipientInput.placeholder).toBe("e.g. Elena, Alex, Sam");
    expect(recipientInput.placeholder).not.toMatch(/mahal|besh/i);
  });

  it("switches UI chrome between English and Filipino, persists selection, and never overwrites user-authored letter fields", () => {
    render(
      <LocaleProvider initialLocale="en">
        <SiteHeader />
        <LetterComposerPreview />
      </LocaleProvider>
    );

    // Step panel should not render its own duplicate language toggle
    expect(screen.queryByRole("button", { name: "Filipino" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "English" })).not.toBeInTheDocument();

    // Stage 1 -> Stage 2
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));

    const recipientInput = screen.getByLabelText(/recipient name or nickname/i);
    const salutationInput = screen.getByLabelText(/salutation/i);
    const closingInput = screen.getByLabelText(/closing line/i);
    const signatureInput = screen.getByLabelText(/your signature/i);

    fireEvent.change(recipientInput, { target: { value: "Sofia" } });
    fireEvent.change(salutationInput, {
      target: { value: "My dearest Sofia," },
    });
    fireEvent.change(closingInput, { target: { value: "Forever yours," } });
    fireEvent.change(signatureInput, { target: { value: "Marco" } });

    // Advance to Stage 4 and write custom letter body
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));

    const bodyInput = screen.getByLabelText(/your letter/i);
    const customMessage =
      "Thank you for saving the last cinnamon roll for me on rainy mornings.";
    fireEvent.change(bodyInput, { target: { value: customMessage } });

    // Switch UI language to Filipino via header toggle
    fireEvent.click(
      screen.getAllByRole("button", { name: "Header language: Filipino" })[0]
    );

    expect(screen.getByText(/hakbang 4 ng 7/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/iyong liham/i)).toHaveValue(customMessage);
    expect(window.localStorage.getItem("everletter:locale")).toBe("fil");
    expect(document.cookie).toContain("everletter_locale=fil");

    // Step back to Stage 2 and verify recipient/salutation/closing/signature stayed intact
    fireEvent.click(screen.getByRole("button", { name: /^bumalik$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^bumalik$/i }));

    expect(
      screen.getByLabelText(/pangalan o palayaw ng tatanggap/i)
    ).toHaveValue("Sofia");
    expect(screen.getByLabelText(/bati sa simula/i)).toHaveValue(
      "My dearest Sofia,"
    );
    expect(screen.getByLabelText(/pangwakas na linya/i)).toHaveValue(
      "Forever yours,"
    );
    expect(screen.getByLabelText(/iyong lagda/i)).toHaveValue("Marco");

    // Switch back to English and verify UI chrome returns while user content stays identical
    fireEvent.click(
      screen.getAllByRole("button", { name: "Header language: English" })[0]
    );

    expect(screen.getByText(/step 2 of 7/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/recipient name or nickname/i)
    ).toHaveValue("Sofia");
    expect(screen.getByLabelText(/salutation/i)).toHaveValue(
      "My dearest Sofia,"
    );
    expect(window.localStorage.getItem("everletter:locale")).toBe("en");
  });

  it("localizes public chrome, interactive preview theater, and recipient experience while keeping authored content untouched", () => {
    const sampleLetter: LetterPresentation = {
      id: "letter-i18n-1",
      occasionName: "Birthday & Greetings",
      sender: "Clara",
      recipient: "Dear Mateo,",
      closing: "Warmly,",
      sentAtLabel: "December 11, 2026",
      paperTone: "ivory",
      body: "Happy birthday, Mateo. Here is to another bright year.",
      interactiveElements: [
        {
          id: "msg-1",
          type: "interactive_message",
          title: "Birthday Wish",
          prompt: "Open wish",
          message: "Check your desk drawer tonight!",
        },
      ],
    };

    const { unmount } = render(
      <LocaleProvider initialLocale="en">
        <SiteHeader />
        <SiteFooter />
      </LocaleProvider>
    );

    expect(
      screen.getAllByRole("link", { name: /create a letter/i }).length
    ).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByRole("button", { name: "Filipino" }));
    expect(
      screen.getAllByRole("link", { name: /sumulat ng liham/i }).length
    ).toBeGreaterThanOrEqual(2);
    unmount();

    // Preview theater honors Filipino when explicitly selected without changing letter content
    render(
      <LocaleProvider initialLocale="fil">
        <CinematicPreviewTheater
          letter={sampleLetter}
          onExitPreview={vi.fn()}
          onBackToEdit={vi.fn()}
        />
      </LocaleProvider>
    );

    fireEvent.click(
      screen.getByRole("button", { name: /simulan ang preview/i })
    );
    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(
        screen.getByRole("button", {
          name: /magpatuloy|buksan ang selyo|buklatin ang liham/i,
        })
      );
    }

    expect(
      screen.getByText("Happy birthday, Mateo. Here is to another bright year.")
    ).toBeInTheDocument();
    expect(screen.getByText("Kaarawan at Pagbati")).toBeInTheDocument();
  });

  it("switches recipient reading controls in CinematicLetterExperience cleanly", () => {
    const sampleLetter: LetterPresentation = {
      id: "letter-i18n-2",
      occasionName: "Just Because",
      sender: "Elena",
      recipient: "Dear Sam,",
      closing: "Always,",
      sentAtLabel: "December 11, 2026",
      paperTone: "ivory",
      body: "Just thinking of you today.",
    };

    render(
      <LocaleProvider initialLocale="en">
        <CinematicLetterExperience letter={sampleLetter} />
      </LocaleProvider>
    );

    expect(screen.getByRole("button", { name: /^return$/i })).toBeInTheDocument();
    expect(screen.getByText("Just thinking of you today.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Filipino" }));
    expect(screen.getByRole("button", { name: /^bumalik$/i })).toBeInTheDocument();
    expect(screen.getByText("Just thinking of you today.")).toBeInTheDocument();
    expect(screen.getByText("Walang Okasyon")).toBeInTheDocument();
  });
});
