import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CinematicLetterExperience } from "@/components/letter/cinematic-letter-experience";
import { LetterMusicPlayer } from "@/components/letter/letter-music-player";
import { LetterComposerPreview } from "@/components/studio/letter-composer-preview";
import type { LetterPresentation } from "@/lib/letters/types";
import { parseMusicLink } from "@/lib/music/links";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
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

describe("Sender music link studio flow", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("allows adding, validating, previewing, changing, and removing a music link and saves provider/URL", () => {
    render(<LetterComposerPreview />);

    // Advance from Stage 1 -> Stage 5 (Personalization & Media)
    for (let i = 0; i < 4; i += 1) {
      fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    }

    fireEvent.click(
      screen.getByRole("button", { name: /add music \(optional\)/i })
    );

    const input = screen.getByLabelText(/add music \(spotify or youtube\)/i);

    // Unsupported link shows error
    fireEvent.change(input, {
      target: { value: "https://evil.example/song.mp3" },
    });
    expect(screen.getByRole("alert")).toHaveTextContent(/spotify/i);

    // Valid Spotify link identifies platform and previews embed
    fireEvent.change(input, {
      target: {
        value: "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
      },
    });
    expect(screen.getByText(/detected: spotify track/i)).toBeInTheDocument();
    expect(screen.getAllByTitle(/spotify track player/i).length).toBeGreaterThanOrEqual(1);

    const saved = JSON.parse(
      window.localStorage.getItem("everletter:studio-draft") || "{}"
    );
    expect(saved.musicProvider).toBe("spotify");
    expect(saved.musicUrl).toBe(
      "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT"
    );

    // Change to YouTube Music link
    fireEvent.click(screen.getByRole("button", { name: /change/i }));
    fireEvent.change(input, {
      target: { value: "https://music.youtube.com/watch?v=dQw4w9WgXcQ" },
    });
    expect(screen.getByText(/detected: youtube music/i)).toBeInTheDocument();

    // Remove music clears saved provider/URL
    fireEvent.click(screen.getByRole("button", { name: /remove/i }));
    const afterRemove = JSON.parse(
      window.localStorage.getItem("everletter:studio-draft") || "{}"
    );
    expect(afterRemove.musicProvider).toBeNull();
    expect(afterRemove.musicUrl).toBeNull();
  });
});

describe("Recipient music player & animation coordination", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.sessionStorage.clear();
    stubMatchMedia(false);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders a compact music button below the envelope on arrival, gates autoplay when untouched, and starts immediately when touch is recognized", () => {
    const parsed = parseMusicLink("https://youtu.be/dQw4w9WgXcQ");
    expect(parsed.valid).toBe(true);
    if (!parsed.valid) return;

    const letter: LetterPresentation = {
      id: "music-letter-1",
      occasionName: "Romantic & Love",
      sender: "Julian",
      recipient: "Elena,",
      closing: "Always,",
      sentAtLabel: "December 10, 2026",
      paperTone: "ivory",
      body: "With music.",
      music: parsed.link,
    };

    // Case 1: Intro hides soundtrack; envelope arrival shows compact little button below envelope; auto-reveal without touch keeps autoplay=0
    const { unmount } = render(<CinematicLetterExperience letter={letter} />);
    expect(screen.queryByLabelText(/letter soundtrack/i)).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1300);
    });
    const envelopeSection = screen.getByLabelText(/letter soundtrack/i);
    expect(envelopeSection).toHaveAttribute(
      "data-music-variant",
      "envelope-button"
    );
    expect(
      screen.getByRole("button", { name: /play music/i })
    ).toBeInTheDocument();

    for (const ms of [1700, 1400, 1400]) {
      act(() => {
        vi.advanceTimersByTime(ms);
      });
    }
    const noClickIframe = screen.getByTitle(
      /youtube video player/i
    ) as HTMLIFrameElement;
    expect(noClickIframe.src).toContain("autoplay=0");
    unmount();

    // Case 2: Recognizing touch during envelope arrival starts playback immediately without remounting the iframe on reveal
    window.sessionStorage.clear();
    const { unmount: unmountTouch } = render(
      <CinematicLetterExperience letter={letter} />
    );
    act(() => {
      vi.advanceTimersByTime(1300);
    });

    const iframeBeforeTouch = screen.getByTitle(
      /youtube video player/i
    ) as HTMLIFrameElement;
    expect(iframeBeforeTouch.src).toContain("autoplay=0");

    const mainStage = iframeBeforeTouch.closest("main");
    expect(mainStage).not.toBeNull();
    fireEvent.touchStart(mainStage!);

    expect(iframeBeforeTouch.src).toContain("autoplay=1");
    expect(
      screen.getByRole("button", { name: /pause music/i })
    ).toBeInTheDocument();

    for (const ms of [1700, 1400, 1400]) {
      act(() => {
        vi.advanceTimersByTime(ms);
      });
    }
    const iframeAfterReveal = screen.getByTitle(
      /youtube video player/i
    ) as HTMLIFrameElement;
    expect(iframeAfterReveal).toBe(iframeBeforeTouch);
    expect(
      screen.getByLabelText(/letter soundtrack/i)
    ).toHaveAttribute("data-music-variant", "card");
    unmountTouch();

    // Case 3: Explicit user interaction ("Skip opening") -> autoplay=1 after reveal
    window.sessionStorage.clear();
    render(<CinematicLetterExperience letter={letter} />);
    fireEvent.click(screen.getByRole("button", { name: /skip opening/i }));

    const interactedIframe = screen.getByTitle(
      /youtube video player/i
    ) as HTMLIFrameElement;
    expect(interactedIframe.src).toContain("autoplay=1");
  });

  it("toggles play and pause cleanly when tapping the little music button directly below the envelope", () => {
    const parsed = parseMusicLink("https://youtu.be/dQw4w9WgXcQ");
    expect(parsed.valid).toBe(true);
    if (!parsed.valid) return;

    const letter: LetterPresentation = {
      id: "music-letter-direct-btn",
      occasionName: "Romantic & Love",
      sender: "Julian",
      recipient: "Elena,",
      closing: "Always,",
      sentAtLabel: "December 10, 2026",
      paperTone: "ivory",
      body: "With music.",
      music: parsed.link,
    };

    render(<CinematicLetterExperience letter={letter} />);
    act(() => {
      vi.advanceTimersByTime(1300);
    });

    const playBtn = screen.getByRole("button", { name: /play music/i });
    fireEvent.touchStart(playBtn);
    fireEvent.pointerDown(playBtn);
    fireEvent.click(playBtn);

    expect(
      screen.getByRole("button", { name: /pause music/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /pause music/i }));
    expect(
      screen.getByRole("button", { name: /play music/i })
    ).toBeInTheDocument();
  });

  it("sends YouTube play, pause, and volume postMessage commands from visible controls", () => {
    const parsed = parseMusicLink("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(parsed.valid).toBe(true);
    if (!parsed.valid) return;

    render(<LetterMusicPlayer music={parsed.link} allowAutoplayOnMount={false} />);

    const iframe = screen.getByTitle(/youtube video player/i) as HTMLIFrameElement;
    const postMessageSpy = vi.fn();
    Object.defineProperty(iframe, "contentWindow", {
      value: { postMessage: postMessageSpy },
      configurable: true,
    });

    fireEvent.click(screen.getByRole("button", { name: /play music/i }));
    expect(postMessageSpy).toHaveBeenCalledWith(
      JSON.stringify({ event: "command", func: "playVideo", args: [] }),
      "https://www.youtube-nocookie.com"
    );

    fireEvent.change(screen.getByLabelText(/music volume/i), {
      target: { value: "45" },
    });
    expect(postMessageSpy).toHaveBeenCalledWith(
      JSON.stringify({ event: "command", func: "setVolume", args: [45] }),
      "https://www.youtube-nocookie.com"
    );

    fireEvent.click(screen.getByRole("button", { name: /pause music/i }));
    expect(postMessageSpy).toHaveBeenCalledWith(
      JSON.stringify({ event: "command", func: "pauseVideo", args: [] }),
      "https://www.youtube-nocookie.com"
    );
  });
});
