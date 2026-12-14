import { describe, expect, it } from "vitest";
import { EXPERIENCE_PRESETS, findExperiencePreset } from "@/lib/experiences/presets";
import {
  sanitizeInteractionInput,
  sanitizeInteractiveElements,
  sanitizeMediaItems,
  sanitizeThemeConfig,
} from "@/lib/experiences/validation";
import { resolveLetterByToken } from "@/lib/letters/access";

const EXPECTED_PRESET_NAMES = [
  "Blooming Love",
  "Our Little Universe",
  "Secret Adventure",
  "Time Capsule",
  "Memory Scrapbook",
  "Birthday Surprise",
  "Digital Bouquet",
  "Open When...",
  "Best Friend Memories",
];

describe("Ready-made interactive experience presets", () => {
  it("provides all 9 complete ready-made presets with themes, letter copy, and interactive elements", () => {
    expect(EXPERIENCE_PRESETS).toHaveLength(9);

    const names = EXPERIENCE_PRESETS.map((preset) => preset.name);
    for (const expectedName of EXPECTED_PRESET_NAMES) {
      expect(names).toContain(expectedName);
    }

    for (const preset of EXPERIENCE_PRESETS) {
      expect(preset.slug.length).toBeGreaterThan(2);
      expect(preset.occasion.length).toBeGreaterThan(2);
      expect(preset.recipient.length).toBeGreaterThan(1);
      expect(preset.body.length).toBeGreaterThan(20);
      expect(preset.interactiveElements.length).toBeGreaterThanOrEqual(2);
    }
  });

  it("resolves preset slugs through resolveLetterByToken for full-screen opening", async () => {
    for (const preset of EXPERIENCE_PRESETS) {
      const result = await resolveLetterByToken(preset.slug);
      expect(result.status).toBe("granted");
      if (result.status === "granted") {
        expect(result.isPreviewShowcase).toBe(true);
        expect(result.letter.theme).toEqual(preset.theme);
        expect(result.letter.interactiveElements?.length).toBe(
          preset.interactiveElements.length
        );
      }
    }

    expect(findExperiencePreset("nonexistent-preset")).toBeUndefined();
  });
});

describe("Experience customization & media validation", () => {
  it("sanitizes theme configuration with safe defaults", () => {
    const valid = sanitizeThemeConfig({
      paperTone: "midnight",
      accentColor: "champagne",
      typography: "editorial",
      backgroundStyle: "starry-dusk",
      illustration: "constellations",
      animationStyle: "starlight-drift",
    });
    expect(valid.paperTone).toBe("midnight");
    expect(valid.backgroundStyle).toBe("starry-dusk");

    const fonts = [
      "serif",
      "editorial",
      "sans",
      "literary",
      "script",
      "handwritten",
      "typewriter",
      "poetic",
    ] as const;
    for (const typography of fonts) {
      expect(sanitizeThemeConfig({ typography }).typography).toBe(typography);
    }

    const fallback = sanitizeThemeConfig({
      paperTone: "neon-invalid",
      backgroundStyle: "hacked",
      typography: "comic-unknown",
    });
    expect(fallback.paperTone).toBe("ivory");
    expect(fallback.backgroundStyle).toBe("watercolor-garden");
    expect(fallback.typography).toBe("serif");
  });

  it("filters out unsafe media URLs and enforces blob opt-in only for client preview", () => {
    const raw = [
      { id: "1", kind: "photo", url: "https://cdn.example.com/photo.jpg", caption: "Park" },
      { id: "2", kind: "video", url: "javascript:alert(1)" },
      { id: "3", kind: "audio", url: "http://insecure.example/audio.mp3" },
      { id: "4", kind: "audio", url: "blob:https://localhost:3000/abc-123" },
    ];

    const serverSafe = sanitizeMediaItems(raw, { allowBlob: false });
    expect(serverSafe).toHaveLength(1);
    expect(serverSafe[0]?.url).toBe("https://cdn.example.com/photo.jpg");

    const clientSafe = sanitizeMediaItems(raw, { allowBlob: true });
    expect(clientSafe).toHaveLength(2);
  });

  it("sanitizes all 7 interactive element types and strips unsafe gift links", () => {
    const sanitized = sanitizeInteractiveElements([
      { id: "m1", type: "interactive_message", title: "Note", prompt: "Open", message: "Hi" },
      { id: "q1", type: "question", title: "Q", question: "Tea?", options: ["Green", "Chai"] },
      { id: "s1", type: "scratch_card", title: "S", prompt: "Scratch", hiddenReveal: "Surprise" },
      { id: "f1", type: "flip_card", title: "F", frontLabel: "Front", backMessage: "Back" },
      { id: "b1", type: "blooming_flower", title: "B", flowerLabel: "Bloom", petalNote: "Joy" },
      {
        id: "g1",
        type: "gift",
        title: "G",
        giftTitle: "Gift",
        giftMessage: "Coffee",
        giftLinkUrl: "javascript:alert(1)",
      },
      {
        id: "t1",
        type: "treasure_hunt",
        title: "T",
        clues: [{ id: "c1", hint: "Warm drink", answer: "Tea" }],
        finalReward: "Picnic",
      },
    ]);

    expect(sanitized).toHaveLength(7);
    const gift = sanitized.find((item) => item.type === "gift");
    expect(gift && gift.type === "gift" ? gift.giftLinkUrl : "bad").toBeUndefined();
  });

  it("sanitizes recipient interaction payloads and strips control characters", () => {
    const result = sanitizeInteractionInput({
      shareToken: "abcDEF123456",
      elementId: "q1",
      elementType: "question",
      interactionKind: "question_answered",
      responseText: "  Coffee\u0000 by the pier  ",
    });

    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.data.responseText).toBe("Coffee by the pier");
    }

    const bad = sanitizeInteractionInput({
      shareToken: "../bad",
      elementId: "q1",
      elementType: "question",
      interactionKind: "question_answered",
    });
    expect(bad.valid).toBe(false);
  });
});
