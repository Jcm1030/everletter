import {
  DEFAULT_ENVELOPE_STYLE,
  DEFAULT_LETTER_SHEET_STYLE,
  DEFAULT_WAX_SEAL_STYLE,
  ENVELOPE_BODY_COLOR_IDS,
  ENVELOPE_BORDER_STYLE_IDS,
  ENVELOPE_BOTANICAL_IDS,
  ENVELOPE_TEXTURE_IDS,
  LETTER_BORDER_STYLE_IDS,
  LETTER_CORNER_ILLUSTRATION_IDS,
  LETTER_DATE_STYLE_IDS,
  LETTER_FONT_SIZE_IDS,
  LETTER_FONT_WEIGHT_IDS,
  LETTER_LINE_SPACING_IDS,
  LETTER_MARGIN_SIZE_IDS,
  LETTER_SHEET_COLOR_IDS,
  LETTER_SHEET_TEXTURE_IDS,
  LETTER_SIGNATURE_ALIGN_IDS,
  LETTER_SMALL_DECORATION_IDS,
  LETTER_TEXT_ALIGN_IDS,
  LETTER_TEXT_COLOR_IDS,
  WAX_SEAL_COLOR_IDS,
  WAX_SEAL_EMBLEM_IDS,
  WAX_SEAL_SHAPE_IDS,
  type EnvelopeCustomization,
  type LetterSheetCustomization,
} from "@/lib/experiences/artifact";
import {
  clampDeskObjectTransform,
  DEFAULT_DESK_OBJECT_TRANSFORMS,
  DESK_MOVABLE_OBJECT_IDS,
  WRITING_ROOM_ENVIRONMENT_IDS,
  type DeskMovableObjectId,
  type DeskObjectTransform,
  type WritingRoomEnvironment,
} from "@/lib/experiences/writing-room";
import {
  DEFAULT_EXPERIENCE_THEME,
  type CreationMode,
  type ExperienceAccentColor,
  type ExperienceAnimationStyle,
  type ExperienceBackgroundStyle,
  type ExperienceIllustration,
  type ExperienceMediaItem,
  type ExperiencePaperTone,
  type ExperienceTheme,
  type ExperienceTypography,
  type InteractiveElement,
  type InteractiveElementType,
  type MediaAttachmentKind,
  type PersonalTemplateRecord,
  type RoseColorTheme,
  type RoseInteractionMode,
  type RosePlacement,
  type RoseSoundEffect,
  type TreasureClue,
} from "@/lib/experiences/types";
import { isSafeMediaUrl } from "@/lib/letters/types";
import { parseMusicLink } from "@/lib/music/links";

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_INLINE = /[\u0000-\u001F\u007F]/g;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_MULTILINE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const PAPER_TONES: ReadonlySet<ExperiencePaperTone> = new Set([
  "ivory",
  "blush",
  "parchment",
  "sage",
  "midnight",
]);

const ACCENT_COLORS: ReadonlySet<ExperienceAccentColor> = new Set([
  "rose",
  "champagne",
  "sage",
  "plum",
]);

const TYPOGRAPHY_STYLES: ReadonlySet<ExperienceTypography> = new Set([
  "serif",
  "sans",
  "editorial",
  "literary",
  "script",
  "handwritten",
  "typewriter",
  "poetic",
]);

const BACKGROUND_STYLES: ReadonlySet<ExperienceBackgroundStyle> = new Set([
  "watercolor-garden",
  "starry-dusk",
  "warm-parchment",
  "botanical-mist",
]);

const ILLUSTRATIONS: ReadonlySet<ExperienceIllustration> = new Set([
  "roses",
  "constellations",
  "pressed-botanicals",
  "wax-seal-minimal",
]);

const ANIMATION_STYLES: ReadonlySet<ExperienceAnimationStyle> = new Set([
  "cinematic-bloom",
  "gentle-fade",
  "starlight-drift",
  "none",
]);

const MEDIA_KINDS: ReadonlySet<MediaAttachmentKind> = new Set([
  "photo",
  "video",
  "audio",
]);

const ELEMENT_TYPES: ReadonlySet<InteractiveElementType> = new Set([
  "interactive_message",
  "question",
  "scratch_card",
  "flip_card",
  "blooming_flower",
  "gift",
  "treasure_hunt",
]);

const ROSE_COLORS: readonly RoseColorTheme[] = [
  "blush-pink",
  "ivory",
  "deep-red",
  "champagne",
  "plum-rose",
  "custom",
];
const ROSE_INTERACTION_MODES: readonly RoseInteractionMode[] = ["tap", "hold"];
const ROSE_PLACEMENTS: readonly RosePlacement[] = [
  "before-letter",
  "inside-letter",
];
const ROSE_SOUND_EFFECTS: readonly RoseSoundEffect[] = [
  "none",
  "soft-chime",
  "harp-bloom",
];
const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function sanitizePlainText(
  value: unknown,
  maxLength: number,
  options?: { allowNewlines?: boolean; fallback?: string }
): string {
  if (typeof value !== "string") {
    return options?.fallback ?? "";
  }
  const cleaned = value
    .replace(
      options?.allowNewlines ? CONTROL_CHARS_MULTILINE : CONTROL_CHARS_INLINE,
      ""
    )
    .trim();
  if (!cleaned) {
    return options?.fallback ?? "";
  }
  return cleaned.slice(0, maxLength);
}

export function isSafeStudioMediaUrl(
  rawUrl: string,
  allowBlob = false
): boolean {
  if (isSafeMediaUrl(rawUrl)) {
    return true;
  }
  if (!allowBlob || typeof rawUrl !== "string") {
    return false;
  }
  const trimmed = rawUrl.trim();
  return trimmed.startsWith("blob:") && !CONTROL_CHARS_INLINE.test(trimmed);
}

function pickFromAllowlist<T extends string>(
  value: unknown,
  allowlist: readonly T[],
  fallback: T
): T {
  return typeof value === "string" && (allowlist as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

export function sanitizeEnvelopeStyle(raw: unknown): EnvelopeCustomization {
  if (!raw || typeof raw !== "object") {
    return {
      ...DEFAULT_ENVELOPE_STYLE,
      waxSeal: { ...DEFAULT_WAX_SEAL_STYLE },
    };
  }
  const record = raw as Record<string, unknown>;
  const rawSeal =
    record.waxSeal && typeof record.waxSeal === "object"
      ? (record.waxSeal as Record<string, unknown>)
      : {};

  return {
    bodyColor: pickFromAllowlist(
      record.bodyColor,
      ENVELOPE_BODY_COLOR_IDS,
      DEFAULT_ENVELOPE_STYLE.bodyColor
    ),
    texture: pickFromAllowlist(
      record.texture,
      ENVELOPE_TEXTURE_IDS,
      DEFAULT_ENVELOPE_STYLE.texture
    ),
    borderStyle: pickFromAllowlist(
      record.borderStyle,
      ENVELOPE_BORDER_STYLE_IDS,
      DEFAULT_ENVELOPE_STYLE.borderStyle
    ),
    botanicalAccent: pickFromAllowlist(
      record.botanicalAccent,
      ENVELOPE_BOTANICAL_IDS,
      DEFAULT_ENVELOPE_STYLE.botanicalAccent
    ),
    waxSeal: {
      shape: pickFromAllowlist(
        rawSeal.shape,
        WAX_SEAL_SHAPE_IDS,
        DEFAULT_WAX_SEAL_STYLE.shape
      ),
      color: pickFromAllowlist(
        rawSeal.color,
        WAX_SEAL_COLOR_IDS,
        DEFAULT_WAX_SEAL_STYLE.color
      ),
      emblem: pickFromAllowlist(
        rawSeal.emblem,
        WAX_SEAL_EMBLEM_IDS,
        DEFAULT_WAX_SEAL_STYLE.emblem
      ),
      emblemText: sanitizePlainText(rawSeal.emblemText, 4),
    },
  };
}

export function sanitizeLetterSheetStyle(
  raw: unknown,
  fallbackPaperColor?: ExperiencePaperTone
): LetterSheetCustomization {
  const defaultColor =
    fallbackPaperColor ?? DEFAULT_LETTER_SHEET_STYLE.paperColor;
  if (!raw || typeof raw !== "object") {
    return {
      ...DEFAULT_LETTER_SHEET_STYLE,
      paperColor: defaultColor,
    };
  }
  const record = raw as Record<string, unknown>;

  return {
    paperColor: pickFromAllowlist(
      record.paperColor,
      LETTER_SHEET_COLOR_IDS,
      defaultColor
    ),
    texture: pickFromAllowlist(
      record.texture,
      LETTER_SHEET_TEXTURE_IDS,
      DEFAULT_LETTER_SHEET_STYLE.texture
    ),
    fontSize: pickFromAllowlist(
      record.fontSize,
      LETTER_FONT_SIZE_IDS,
      DEFAULT_LETTER_SHEET_STYLE.fontSize
    ),
    fontWeight: pickFromAllowlist(
      record.fontWeight,
      LETTER_FONT_WEIGHT_IDS,
      DEFAULT_LETTER_SHEET_STYLE.fontWeight
    ),
    textColor: pickFromAllowlist(
      record.textColor,
      LETTER_TEXT_COLOR_IDS,
      DEFAULT_LETTER_SHEET_STYLE.textColor
    ),
    textAlign: pickFromAllowlist(
      record.textAlign,
      LETTER_TEXT_ALIGN_IDS,
      DEFAULT_LETTER_SHEET_STYLE.textAlign
    ),
    lineSpacing: pickFromAllowlist(
      record.lineSpacing,
      LETTER_LINE_SPACING_IDS,
      DEFAULT_LETTER_SHEET_STYLE.lineSpacing
    ),
    marginSize: pickFromAllowlist(
      record.marginSize,
      LETTER_MARGIN_SIZE_IDS,
      DEFAULT_LETTER_SHEET_STYLE.marginSize
    ),
    borderStyle: pickFromAllowlist(
      record.borderStyle,
      LETTER_BORDER_STYLE_IDS,
      DEFAULT_LETTER_SHEET_STYLE.borderStyle
    ),
    cornerIllustration: pickFromAllowlist(
      record.cornerIllustration,
      LETTER_CORNER_ILLUSTRATION_IDS,
      DEFAULT_LETTER_SHEET_STYLE.cornerIllustration
    ),
    smallDecoration: pickFromAllowlist(
      record.smallDecoration,
      LETTER_SMALL_DECORATION_IDS,
      DEFAULT_LETTER_SHEET_STYLE.smallDecoration
    ),
    signatureAlign: pickFromAllowlist(
      record.signatureAlign,
      LETTER_SIGNATURE_ALIGN_IDS,
      DEFAULT_LETTER_SHEET_STYLE.signatureAlign
    ),
    dateStyle: pickFromAllowlist(
      record.dateStyle,
      LETTER_DATE_STYLE_IDS,
      DEFAULT_LETTER_SHEET_STYLE.dateStyle
    ),
  };
}

export function sanitizeThemeConfig(raw: unknown): ExperienceTheme {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_EXPERIENCE_THEME };
  }
  const record = raw as Record<string, unknown>;

  const paperTone =
    typeof record.paperTone === "string" &&
    PAPER_TONES.has(record.paperTone as ExperiencePaperTone)
      ? (record.paperTone as ExperiencePaperTone)
      : DEFAULT_EXPERIENCE_THEME.paperTone;

  const accentColor =
    typeof record.accentColor === "string" &&
    ACCENT_COLORS.has(record.accentColor as ExperienceAccentColor)
      ? (record.accentColor as ExperienceAccentColor)
      : DEFAULT_EXPERIENCE_THEME.accentColor;

  const typography =
    typeof record.typography === "string" &&
    TYPOGRAPHY_STYLES.has(record.typography as ExperienceTypography)
      ? (record.typography as ExperienceTypography)
      : DEFAULT_EXPERIENCE_THEME.typography;

  const backgroundStyle =
    typeof record.backgroundStyle === "string" &&
    BACKGROUND_STYLES.has(record.backgroundStyle as ExperienceBackgroundStyle)
      ? (record.backgroundStyle as ExperienceBackgroundStyle)
      : DEFAULT_EXPERIENCE_THEME.backgroundStyle;

  const illustration =
    typeof record.illustration === "string" &&
    ILLUSTRATIONS.has(record.illustration as ExperienceIllustration)
      ? (record.illustration as ExperienceIllustration)
      : DEFAULT_EXPERIENCE_THEME.illustration;

  const animationStyle =
    typeof record.animationStyle === "string" &&
    ANIMATION_STYLES.has(record.animationStyle as ExperienceAnimationStyle)
      ? (record.animationStyle as ExperienceAnimationStyle)
      : DEFAULT_EXPERIENCE_THEME.animationStyle;

  const envelopeStyle =
    record.envelopeStyle && typeof record.envelopeStyle === "object"
      ? sanitizeEnvelopeStyle(record.envelopeStyle)
      : undefined;

  const letterStyle =
    record.letterStyle && typeof record.letterStyle === "object"
      ? sanitizeLetterSheetStyle(record.letterStyle, paperTone)
      : undefined;

  const roomEnvironment =
    typeof record.roomEnvironment === "string" &&
    WRITING_ROOM_ENVIRONMENT_IDS.includes(
      record.roomEnvironment as WritingRoomEnvironment
    )
      ? (record.roomEnvironment as WritingRoomEnvironment)
      : undefined;

  let deskObjects:
    | Partial<Record<DeskMovableObjectId, DeskObjectTransform>>
    | undefined;
  if (record.deskObjects && typeof record.deskObjects === "object") {
    const rawDesk = record.deskObjects as Record<string, unknown>;
    const sanitizedDesk: Partial<
      Record<DeskMovableObjectId, DeskObjectTransform>
    > = {};
    let hasAny = false;
    for (const objectId of DESK_MOVABLE_OBJECT_IDS) {
      const entry = rawDesk[objectId];
      if (entry && typeof entry === "object") {
        sanitizedDesk[objectId] = clampDeskObjectTransform(
          entry as Partial<DeskObjectTransform>,
          DEFAULT_DESK_OBJECT_TRANSFORMS[objectId]
        );
        hasAny = true;
      }
    }
    if (hasAny) {
      deskObjects = sanitizedDesk;
    }
  }

  return {
    paperTone,
    accentColor,
    typography,
    backgroundStyle,
    illustration,
    animationStyle,
    ...(envelopeStyle ? { envelopeStyle } : {}),
    ...(letterStyle ? { letterStyle } : {}),
    ...(roomEnvironment ? { roomEnvironment } : {}),
    ...(deskObjects ? { deskObjects } : {}),
  };
}

export function sanitizeMediaItems(
  raw: unknown,
  options?: { allowBlob?: boolean; maxItems?: number }
): ExperienceMediaItem[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const maxItems = options?.maxItems ?? 20;
  const allowBlob = Boolean(options?.allowBlob);
  const items: ExperienceMediaItem[] = [];
  const seenKeys = new Set<string>();

  for (let i = 0; i < raw.length && items.length < maxItems; i += 1) {
    const entry = raw[i];
    if (!entry || typeof entry !== "object") {
      continue;
    }
    const record = entry as Record<string, unknown>;
    const kind =
      typeof record.kind === "string" &&
      MEDIA_KINDS.has(record.kind as MediaAttachmentKind)
        ? (record.kind as MediaAttachmentKind)
        : null;
    const rawUrl = typeof record.url === "string" ? record.url.trim() : "";

    if (!kind || !isSafeStudioMediaUrl(rawUrl, allowBlob)) {
      continue;
    }

    // Never persist raw Supabase Storage paths directly
    if (/\/storage\/v1\/object\/(?:public|sign)\/letter-media\//i.test(rawUrl)) {
      continue;
    }

    const managedMatch =
      /^\/api\/letters\/media\/([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})(?:\?.*)?$/i.exec(
        rawUrl
      );
    const mediaId = managedMatch
      ? managedMatch[1].toLowerCase()
      : typeof record.mediaId === "string" &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
            record.mediaId.trim()
          )
        ? record.mediaId.trim().toLowerCase()
        : undefined;

    const url = mediaId ? `/api/letters/media/${mediaId}` : rawUrl;
    const dedupeKey = mediaId ? `managed:${mediaId}` : `${kind}:${url}`;
    if (seenKeys.has(dedupeKey)) {
      continue;
    }
    seenKeys.add(dedupeKey);

    const id = sanitizePlainText(record.id, 80, {
      fallback: mediaId ? `media-${mediaId.slice(0, 8)}` : `media-${i}`,
    });
    const caption = sanitizePlainText(record.caption, 160);
    const mimeType = sanitizePlainText(record.mimeType, 80) || undefined;
    const fileName = sanitizePlainText(record.fileName, 180) || undefined;
    const rawSize = Number(record.byteSize);
    const byteSize =
      Number.isFinite(rawSize) && rawSize > 0 ? Math.round(rawSize) : undefined;

    items.push({
      id,
      kind,
      url,
      caption: caption || undefined,
      ...(mediaId ? { mediaId } : {}),
      ...(mimeType ? { mimeType } : {}),
      ...(byteSize ? { byteSize } : {}),
      ...(fileName ? { fileName } : {}),
    });
  }

  return items;
}

export function sanitizeInteractiveElements(raw: unknown): InteractiveElement[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const elements: InteractiveElement[] = [];

  for (let i = 0; i < raw.length && elements.length < 24; i += 1) {
    const entry = raw[i];
    if (!entry || typeof entry !== "object") {
      continue;
    }

    const record = entry as Record<string, unknown>;
    if (
      typeof record.type !== "string" ||
      !ELEMENT_TYPES.has(record.type as InteractiveElementType)
    ) {
      continue;
    }

    const type = record.type as InteractiveElementType;
    const id = sanitizePlainText(record.id, 100, { fallback: `${type}-${i}` });
    const title = sanitizePlainText(record.title, 100, {
      fallback: "Interactive Note",
    });

    switch (type) {
      case "interactive_message": {
        elements.push({
          id,
          type,
          title,
          prompt: sanitizePlainText(record.prompt, 120, {
            fallback: "Tap to reveal",
          }),
          message: sanitizePlainText(record.message, 800, {
            allowNewlines: true,
            fallback: "A quiet note kept just for you.",
          }),
        });
        break;
      }
      case "question": {
        const rawOptions = Array.isArray(record.options) ? record.options : [];
        const options = rawOptions
          .map((opt) => sanitizePlainText(opt, 100))
          .filter((opt) => opt.length > 0)
          .slice(0, 8);
        elements.push({
          id,
          type,
          title,
          question: sanitizePlainText(record.question, 220, {
            fallback: "What memory comes to mind?",
          }),
          options: options.length > 0 ? options : ["Option A", "Option B"],
          allowCustomReply: Boolean(record.allowCustomReply ?? true),
        });
        break;
      }
      case "scratch_card": {
        elements.push({
          id,
          type,
          title,
          prompt: sanitizePlainText(record.prompt, 120, {
            fallback: "Scratch to reveal",
          }),
          hiddenReveal: sanitizePlainText(record.hiddenReveal, 500, {
            allowNewlines: true,
            fallback: "You are deeply appreciated.",
          }),
        });
        break;
      }
      case "flip_card": {
        elements.push({
          id,
          type,
          title,
          frontLabel: sanitizePlainText(record.frontLabel, 120, {
            fallback: "Tap to flip card",
          }),
          backMessage: sanitizePlainText(record.backMessage, 500, {
            allowNewlines: true,
            fallback: "Every memory with you stays bright.",
          }),
        });
        break;
      }
      case "blooming_flower": {
        const roseColor =
          record.roseColor !== undefined
            ? pickFromAllowlist(record.roseColor, ROSE_COLORS, "blush-pink")
            : undefined;
        const rawHex =
          typeof record.customRoseHex === "string"
            ? record.customRoseHex.trim()
            : "";
        const customRoseHex =
          roseColor === "custom" && HEX_COLOR_PATTERN.test(rawHex)
            ? rawHex.toLowerCase()
            : undefined;
        const rawDuration = Number(record.bloomDurationMs);
        const bloomDurationMs =
          Number.isFinite(rawDuration) && rawDuration > 0
            ? Math.min(4000, Math.max(1200, Math.round(rawDuration)))
            : undefined;
        const dedication = sanitizePlainText(record.dedication, 120) || undefined;
        const closingSignature =
          sanitizePlainText(record.closingSignature, 100) || undefined;
        const secondMessage =
          sanitizePlainText(record.secondMessage, 400, {
            allowNewlines: true,
          }) || undefined;
        const interactionMode =
          record.interactionMode !== undefined
            ? pickFromAllowlist(record.interactionMode, ROSE_INTERACTION_MODES, "tap")
            : undefined;
        const placement =
          record.placement !== undefined
            ? pickFromAllowlist(
                record.placement,
                ROSE_PLACEMENTS,
                "before-letter"
              )
            : undefined;
        const soundEffect =
          record.soundEffect !== undefined
            ? pickFromAllowlist(record.soundEffect, ROSE_SOUND_EFFECTS, "none")
            : undefined;
        const showDewDrops =
          typeof record.showDewDrops === "boolean"
            ? record.showDewDrops
            : undefined;

        elements.push({
          id,
          type,
          title,
          flowerLabel: sanitizePlainText(record.flowerLabel, 120, {
            fallback: "Tap the rose to see what it holds.",
          }),
          petalNote: sanitizePlainText(record.petalNote, 500, {
            allowNewlines: true,
            fallback: "Wishing you warmth and joy.",
          }),
          ...(roseColor ? { roseColor } : {}),
          ...(customRoseHex ? { customRoseHex } : {}),
          ...(bloomDurationMs ? { bloomDurationMs } : {}),
          ...(dedication ? { dedication } : {}),
          ...(closingSignature ? { closingSignature } : {}),
          ...(secondMessage ? { secondMessage } : {}),
          ...(interactionMode ? { interactionMode } : {}),
          ...(placement ? { placement } : {}),
          ...(soundEffect ? { soundEffect } : {}),
          ...(showDewDrops !== undefined ? { showDewDrops } : {}),
        });
        break;
      }
      case "gift": {
        const rawLink =
          typeof record.giftLinkUrl === "string"
            ? record.giftLinkUrl.trim()
            : "";
        const safeLink =
          rawLink && isSafeMediaUrl(rawLink) ? rawLink : undefined;
        elements.push({
          id,
          type,
          title,
          giftTitle: sanitizePlainText(record.giftTitle, 120, {
            fallback: "A special gift for you",
          }),
          giftMessage: sanitizePlainText(record.giftMessage, 500, {
            allowNewlines: true,
            fallback: "Unwrap whenever you need a smile.",
          }),
          giftLinkUrl: safeLink,
        });
        break;
      }
      case "treasure_hunt": {
        const rawClues = Array.isArray(record.clues) ? record.clues : [];
        const clues: TreasureClue[] = [];
        for (let c = 0; c < rawClues.length && clues.length < 8; c += 1) {
          const clue = rawClues[c];
          if (!clue || typeof clue !== "object") {
            continue;
          }
          const clueRecord = clue as Record<string, unknown>;
          const hint = sanitizePlainText(clueRecord.hint, 200);
          const answer = sanitizePlainText(clueRecord.answer, 120);
          if (!hint) {
            continue;
          }
          clues.push({
            id: sanitizePlainText(clueRecord.id, 80, {
              fallback: `${id}-clue-${c + 1}`,
            }),
            hint,
            answer: answer || "Surprise",
          });
        }
        elements.push({
          id,
          type,
          title,
          clues:
            clues.length > 0
              ? clues
              : [
                  {
                    id: `${id}-clue-1`,
                    hint: "Tap reveal to unlock the clue",
                    answer: "Right beside you",
                  },
                ],
          finalReward: sanitizePlainText(record.finalReward, 500, {
            allowNewlines: true,
            fallback: "You found the hidden reward!",
          }),
        });
        break;
      }
    }
  }

  return elements;
}

export interface SanitizedInteractionInput {
  shareToken: string;
  elementId: string;
  elementType: InteractiveElementType | "letter";
  interactionKind: string;
  responseText: string | null;
}

const TOKEN_PATTERN = /^[a-zA-Z0-9_-]{3,80}$/;

export function sanitizeInteractionInput(
  raw: unknown
): { valid: true; data: SanitizedInteractionInput } | { valid: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { valid: false, error: "Invalid interaction payload." };
  }

  const record = raw as Record<string, unknown>;
  const shareToken = sanitizePlainText(record.shareToken, 80);
  if (!TOKEN_PATTERN.test(shareToken)) {
    return { valid: false, error: "Valid letter share token is required." };
  }

  const elementId = sanitizePlainText(record.elementId, 120);
  if (!elementId) {
    return { valid: false, error: "Element identifier is required." };
  }

  const rawType = record.elementType;
  const elementType =
    rawType === "letter" ||
    (typeof rawType === "string" &&
      ELEMENT_TYPES.has(rawType as InteractiveElementType))
      ? (rawType as InteractiveElementType | "letter")
      : null;

  if (!elementType) {
    return { valid: false, error: "Unsupported element type." };
  }

  const interactionKind = sanitizePlainText(record.interactionKind, 80);
  if (!interactionKind) {
    return { valid: false, error: "Interaction kind is required." };
  }

  const responseText = sanitizePlainText(record.responseText, 500, {
    allowNewlines: true,
  });

  return {
    valid: true,
    data: {
      shareToken,
      elementId,
      elementType,
      interactionKind,
      responseText: responseText || null,
    },
  };
}

export type PersonalTemplateInput = Omit<PersonalTemplateRecord, "id" | "updatedAt">;

export function sanitizePersonalTemplateInput(
  raw: unknown
):
  | { valid: true; data: PersonalTemplateInput }
  | { valid: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { valid: false, error: "Invalid template payload." };
  }

  const record = raw as Record<string, unknown>;
  const name = sanitizePlainText(record.name, 100);
  if (!name) {
    return { valid: false, error: "Please enter a name for your template." };
  }

  const creationMode: CreationMode =
    record.creationMode === "preset" ? "preset" : "custom";
  const presetSlug = sanitizePlainText(record.presetSlug, 80) || null;
  const occasion = sanitizePlainText(record.occasion, 80, {
    fallback: "Romantic & Love",
  });

  const theme = sanitizeThemeConfig(record.theme);
  const recipient = sanitizePlainText(record.recipient, 120, {
    fallback: "Dearest,",
  });
  const body = sanitizePlainText(record.body, 20000, {
    allowNewlines: true,
  });
  const closing = sanitizePlainText(record.closing, 120, {
    fallback: "Warmly,",
  });
  const sender = sanitizePlainText(record.sender, 120, {
    fallback: "Someone who cares",
  });
  const interactiveElements = sanitizeInteractiveElements(
    record.interactiveElements
  );
  const mediaItems = sanitizeMediaItems(record.mediaItems, { allowBlob: false });

  let musicProvider = null;
  let musicUrl = null;
  if (typeof record.musicUrl === "string" && record.musicUrl.trim()) {
    const parsedMusic = parseMusicLink(record.musicUrl);
    if (parsedMusic.valid) {
      musicProvider = parsedMusic.link.provider;
      musicUrl = parsedMusic.link.originalUrl;
    }
  }

  return {
    valid: true,
    data: {
      name,
      occasion,
      creationMode,
      presetSlug,
      theme,
      recipient,
      body,
      closing,
      sender,
      interactiveElements,
      mediaItems,
      musicProvider,
      musicUrl,
      trackInteractions: Boolean(record.trackInteractions),
    },
  };
}
