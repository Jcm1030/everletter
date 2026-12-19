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

  it("plays YouTube as background music from intro before opening and preserves the exact iframe node into revealed card", () => {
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

    const { unmount } = render(<CinematicLetterExperience letter={letter} />);

    // Mounted immediately during intro (before opening) with autoplay=1
    const soundtrackSection = screen.getByLabelText(/letter soundtrack/i);
    expect(soundtrackSection).toHaveAttribute(
      "data-music-variant",
      "envelope-button"
    );
    const introIframe = screen.getByTitle(
      /youtube video player/i
    ) as HTMLIFrameElement;
    expect(introIframe.src).toContain("autoplay=1");
    expect(
      screen.getByRole("button", { name: /pause music/i })
    ).toBeInTheDocument();

    // Advances intro -> arrival -> opening -> emergence -> revealed without remounting iframe
    for (const ms of [1300, 1700, 1400, 1400]) {
      act(() => {
        vi.advanceTimersByTime(ms);
      });
    }

    const revealedIframe = screen.getByTitle(
      /youtube video player/i
    ) as HTMLIFrameElement;
    expect(revealedIframe).toBe(introIframe);
    expect(
      screen.getByLabelText(/letter soundtrack/i)
    ).toHaveAttribute("data-music-variant", "card");
    unmount();

    // Skipping opening also preserves autoplay=1
    window.sessionStorage.clear();
    render(<CinematicLetterExperience letter={letter} />);
    fireEvent.click(screen.getByRole("button", { name: /skip opening/i }));

    const skippedIframe = screen.getByTitle(
      /youtube video player/i
    ) as HTMLIFrameElement;
    expect(skippedIframe.src).toContain("autoplay=1");
  });

  it("shows the Spotify mini-player immediately before opening, pauses envelope auto-open until wax seal is tapped, and keeps iframe continuous on reveal", () => {
    const parsed = parseMusicLink(
      "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT"
    );
    expect(parsed.valid).toBe(true);
    if (!parsed.valid) return;

    const letter: LetterPresentation = {
      id: "music-letter-spotify-1",
      occasionName: "Romantic & Love",
      sender: "Julian",
      recipient: "Elena,",
      closing: "Always,",
      sentAtLabel: "December 10, 2026",
      paperTone: "ivory",
      body: "With Spotify before opening.",
      music: parsed.link,
    };

    render(<CinematicLetterExperience letter={letter} />);

    // Spotify mini-player is visible immediately in intro & arrival before opening
    const spotifyIframeBefore = screen.getByTitle(
      /spotify track player/i
    ) as HTMLIFrameElement;
    expect(
      screen.getByText(/tap play for background music before opening/i)
    ).toBeInTheDocument();

    // Intro -> arrival
    act(() => {
      vi.advanceTimersByTime(1300);
    });
    const region = screen.getByRole("region", {
      name: /full-screen letter reading experience/i,
    });
    expect(region).toHaveAttribute("data-stage", "arrival");

    // Envelope stays sealed on arrival so recipient can press Play on Spotify before opening
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(region).toHaveAttribute("data-stage", "arrival");

    // Tapping the wax seal opens the envelope and keeps the exact same Spotify iframe mounted
    fireEvent.click(
      screen.getByRole("button", { name: /break wax seal and open letter/i })
    );
    for (const ms of [1400, 1400]) {
      act(() => {
        vi.advanceTimersByTime(ms);
      });
    }
    expect(region).toHaveAttribute("data-stage", "revealed");
    const spotifyIframeAfter = screen.getByTitle(
      /spotify track player/i
    ) as HTMLIFrameElement;
    expect(spotifyIframeAfter).toBe(spotifyIframeBefore);
    expect(
      screen.getByLabelText(/letter soundtrack/i)
    ).toHaveAttribute("data-music-variant", "card");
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

    const pauseBtn = screen.getByRole("button", { name: /pause music/i });
    fireEvent.touchStart(pauseBtn);
    fireEvent.pointerDown(pauseBtn);
    fireEvent.click(pauseBtn);

    expect(
      screen.getByRole("button", { name: /play music/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /play music/i }));
    expect(
      screen.getByRole("button", { name: /pause music/i })
    ).toBeInTheDocument();
  });

  it("sends YouTube play, pause, and volume postMessage commands from visible controls when allowAutoplayOnMount is false", () => {
    const parsed = parseMusicLink("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(parsed.valid).toBe(true);
    if (!parsed.valid) return;

    render(<LetterMusicPlayer music={parsed.link} allowAutoplayOnMount={false} />);

    const iframe = screen.getByTitle(/youtube video player/i) as HTMLIFrameElement;
    expect(iframe.src).toContain("autoplay=0");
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
