import { describe, expect, it, vi } from "vitest";
import { resolveLetterByToken } from "@/lib/letters/access";
import { parseMusicLink } from "@/lib/music/links";
import { getSupabaseServerClient } from "@/lib/supabase/server";

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: vi.fn(),
}));

describe("parseMusicLink validation and sanitization", () => {
  it("parses Spotify track, album, playlist, and localized URLs", () => {
    const track = parseMusicLink(
      "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=abc"
    );
    expect(track).toEqual({
      valid: true,
      link: {
        provider: "spotify",
        kind: "track",
        resourceId: "4cOdK2wGLETKBW3PvgPWqT",
        originalUrl:
          "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=abc",
        embedUrl:
          "https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT?utm_source=generator",
        label: "Spotify Track",
      },
    });

    const album = parseMusicLink(
      "https://open.spotify.com/intl-en/album/1ATL5GLyefJaxhQzSPVrLX"
    );
    expect(album.valid).toBe(true);
    if (album.valid) {
      expect(album.link.kind).toBe("album");
      expect(album.link.embedUrl).toBe(
        "https://open.spotify.com/embed/album/1ATL5GLyefJaxhQzSPVrLX?utm_source=generator"
      );
    }

    const playlist = parseMusicLink(
      "https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M"
    );
    expect(playlist.valid).toBe(true);
    if (playlist.valid) {
      expect(playlist.link.kind).toBe("playlist");
    }
  });

  it("parses YouTube video, shortlink, YouTube Music, and playlist URLs", () => {
    const watch = parseMusicLink(
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
    );
    expect(watch.valid).toBe(true);
    if (watch.valid) {
      expect(watch.link.provider).toBe("youtube");
      expect(watch.link.kind).toBe("video");
      expect(watch.link.embedUrl).toContain(
        "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"
      );
    }

    const short = parseMusicLink("https://youtu.be/dQw4w9WgXcQ?t=10");
    expect(short.valid).toBe(true);

    const ytMusic = parseMusicLink(
      "https://music.youtube.com/watch?v=dQw4w9WgXcQ"
    );
    expect(ytMusic.valid).toBe(true);
    if (ytMusic.valid) {
      expect(ytMusic.link.kind).toBe("music");
      expect(ytMusic.link.label).toBe("YouTube Music");
    }

    const playlist = parseMusicLink(
      "https://www.youtube.com/playlist?list=PLFgquLnL59alCl_2TQvOiD5Vgm1hCaGSI"
    );
    expect(playlist.valid).toBe(true);
    if (playlist.valid) {
      expect(playlist.link.kind).toBe("playlist");
      expect(playlist.link.embedUrl).toContain("videoseries?list=");
    }
  });

  it("rejects unsupported domains, non-HTTPS protocols, credentials, and invalid IDs", () => {
    const badUrls = [
      "http://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
      "https://evil-spotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
      "https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ",
      "https://soundcloud.com/artist/song",
      "javascript:alert(1)",
      "https://user:pass@open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT",
      "https://open.spotify.com/user/testuser",
      "https://www.youtube.com/watch?v=short",
      "https://youtu.be/bad\r\n",
      "not-a-url",
    ];

    for (const url of badUrls) {
      expect(parseMusicLink(url).valid).toBe(false);
    }
  });
});

describe("Server-side letter music validation", () => {
  it("maps valid music_url from database letters and drops invalid URLs", async () => {
    const makeClient = (musicProvider: string | null, musicUrl: string | null) =>
      ({
        from: () => ({
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: "letter-music-1",
                  occasion: "Romantic & Love",
                  sender_display_name: "Julian",
                  recipient_salutation: "Elena,",
                  closing_line: "Love,",
                  body: "Hello",
                  paper_tone: "ivory",
                  photos: [],
                  music_provider: musicProvider,
                  music_url: musicUrl,
                  scheduled_at: null,
                  expires_at: null,
                  password_hash: null,
                },
                error: null,
              }),
            }),
          }),
        }),
      }) as unknown as Awaited<ReturnType<typeof getSupabaseServerClient>>;

    vi.mocked(getSupabaseServerClient).mockResolvedValue(
      makeClient(
        "spotify",
        "https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT"
      )
    );

    const validRes = await resolveLetterByToken("valid-music-token");
    expect(validRes.status).toBe("granted");
    if (validRes.status === "granted") {
      expect(validRes.letter.music?.provider).toBe("spotify");
    }

    vi.mocked(getSupabaseServerClient).mockResolvedValue(
      makeClient("youtube", "https://evil.example/malicious")
    );
    const badRes = await resolveLetterByToken("bad-music-token");
    expect(badRes.status).toBe("granted");
    if (badRes.status === "granted") {
      expect(badRes.letter.music).toBeNull();
    }
  });
});
