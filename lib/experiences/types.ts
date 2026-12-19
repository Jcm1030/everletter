import type { LetterMusic } from "@/lib/letters/types";
import type { MusicProvider } from "@/lib/music/links";

export type CreationMode = "preset" | "custom";

export type ExperiencePaperTone =
  | "ivory"
  | "blush"
  | "parchment"
  | "sage"
  | "midnight";

export type ExperienceAccentColor = "rose" | "champagne" | "sage" | "plum";

export type ExperienceTypography =
  | "serif"
  | "sans"
  | "editorial"
  | "literary"
  | "script"
  | "handwritten"
  | "typewriter"
  | "poetic";

export type ExperienceBackgroundStyle =
  | "watercolor-garden"
  | "starry-dusk"
  | "warm-parchment"
  | "botanical-mist";

export type ExperienceIllustration =
  | "roses"
  | "constellations"
  | "pressed-botanicals"
  | "wax-seal-minimal";

export type ExperienceAnimationStyle =
  | "cinematic-bloom"
  | "gentle-fade"
  | "starlight-drift"
  | "none";

import type {
  EnvelopeCustomization,
  LetterSheetCustomization,
} from "@/lib/experiences/artifact";
import type {
  DeskMovableObjectId,
  DeskObjectTransform,
  WritingRoomEnvironment,
} from "@/lib/experiences/writing-room";

export interface ExperienceTheme {
  paperTone: ExperiencePaperTone;
  accentColor: ExperienceAccentColor;
  typography: ExperienceTypography;
  backgroundStyle: ExperienceBackgroundStyle;
  illustration: ExperienceIllustration;
  animationStyle: ExperienceAnimationStyle;
  envelopeStyle?: EnvelopeCustomization;
  letterStyle?: LetterSheetCustomization;
  roomEnvironment?: WritingRoomEnvironment;
  deskObjects?: Partial<Record<DeskMovableObjectId, DeskObjectTransform>>;
}

export type MediaAttachmentKind = "photo" | "video" | "audio";

export interface ExperienceMediaItem {
  id: string;
  kind: MediaAttachmentKind;
  url: string;
  caption?: string;
  mediaId?: string;
  mimeType?: string;
  byteSize?: number;
  fileName?: string;
}

export type InteractiveElementType =
  | "interactive_message"
  | "question"
  | "scratch_card"
  | "flip_card"
  | "blooming_flower"
  | "gift"
  | "treasure_hunt";

export interface InteractiveMessageElement {
  id: string;
  type: "interactive_message";
  title: string;
  prompt: string;
  message: string;
}

export interface QuestionElement {
  id: string;
  type: "question";
  title: string;
  question: string;
  options: string[];
  allowCustomReply: boolean;
}

export interface ScratchCardElement {
  id: string;
  type: "scratch_card";
  title: string;
  prompt: string;
  hiddenReveal: string;
}

export interface FlipCardElement {
  id: string;
  type: "flip_card";
  title: string;
  frontLabel: string;
  backMessage: string;
}

export type RoseColorTheme =
  | "blush-pink"
  | "ivory"
  | "deep-red"
  | "champagne"
  | "plum-rose"
  | "custom";

export type RoseInteractionMode = "tap" | "hold";
export type RosePlacement = "before-letter" | "inside-letter";
export type RoseSoundEffect = "none" | "soft-chime" | "harp-bloom";

export interface BloomingFlowerElement {
  id: string;
  type: "blooming_flower";
  title: string;
  flowerLabel: string;
  petalNote: string;
  roseColor?: RoseColorTheme;
  customRoseHex?: string;
  bloomDurationMs?: number;
  dedication?: string;
  closingSignature?: string;
  secondMessage?: string;
  interactionMode?: RoseInteractionMode;
  placement?: RosePlacement;
  soundEffect?: RoseSoundEffect;
  showDewDrops?: boolean;
}

export interface GiftElement {
  id: string;
  type: "gift";
  title: string;
  giftTitle: string;
  giftMessage: string;
  giftLinkUrl?: string;
}

export interface TreasureClue {
  id: string;
  hint: string;
  answer: string;
}

export interface TreasureHuntElement {
  id: string;
  type: "treasure_hunt";
  title: string;
  clues: TreasureClue[];
  finalReward: string;
}

export type InteractiveElement =
  | InteractiveMessageElement
  | QuestionElement
  | ScratchCardElement
  | FlipCardElement
  | BloomingFlowerElement
  | GiftElement
  | TreasureHuntElement;

export interface ExperiencePreset {
  slug: string;
  name: string;
  occasion: string;
  summary: string;
  theme: ExperienceTheme;
  recipient: string;
  body: string;
  closing: string;
  sender: string;
  interactiveElements: InteractiveElement[];
}

export interface PersonalTemplateRecord {
  id: string;
  name: string;
  occasion: string;
  creationMode: CreationMode;
  presetSlug: string | null;
  theme: ExperienceTheme;
  recipient: string;
  body: string;
  closing: string;
  sender: string;
  interactiveElements: InteractiveElement[];
  mediaItems: ExperienceMediaItem[];
  musicProvider: MusicProvider | null;
  musicUrl: string | null;
  trackInteractions: boolean;
  updatedAt: string;
}

export interface RecipientInteractionEvent {
  id: string;
  letterId: string;
  elementId: string;
  elementType: InteractiveElementType | "letter";
  interactionKind: string;
  responseText?: string;
  createdAt: string;
}

export interface CustomLetterDraft {
  id: string;
  creationMode: CreationMode;
  presetSlug: string | null;
  occasion: string;
  theme: ExperienceTheme;
  recipient: string;
  body: string;
  closing: string;
  sender: string;
  interactiveElements: InteractiveElement[];
  mediaItems: ExperienceMediaItem[];
  music: LetterMusic | null;
  trackInteractions: boolean;
}

export const DEFAULT_EXPERIENCE_THEME: ExperienceTheme = {
  paperTone: "ivory",
  accentColor: "rose",
  typography: "serif",
  backgroundStyle: "watercolor-garden",
  illustration: "roses",
  animationStyle: "cinematic-bloom",
};

export function createDefaultElement(
  type: InteractiveElementType,
  idSuffix: string,
  locale: "en" | "fil" = "en"
): InteractiveElement {
  const id = `${type}-${idSuffix}`;
  if (locale === "fil") {
    switch (type) {
      case "interactive_message":
        return {
          id,
          type,
          title: "Nakatagong Tala",
          prompt: "Pindutin para buksan ang mensahe",
          message: "Itinabi ko ang dagdag na paalalang ito para lamang sa iyo.",
        };
      case "question":
        return {
          id,
          type,
          title: "Isang Tanong",
          question: "Aling alaala natin ang unang nagpapangiti sa iyo?",
          options: ["Mga lakad natin", "Usapang hatinggabi", "Sabay na tawanan"],
          allowCustomReply: true,
        };
      case "scratch_card":
        return {
          id,
          type,
          title: "Scratch Card",
          prompt: "Kuskusin o pindutin para mabasa",
          hiddenReveal: "Higit pa sa mga salita ang halaga mo sa akin.",
        };
      case "flip_card":
        return {
          id,
          type,
          title: "Flip Card ng Alaala",
          frontLabel: "Pindutin para baligtarin",
          backMessage: "Bawat simpleng sandali kasama ka ay nagiging alaala.",
        };
      case "blooming_flower":
        return {
          id,
          type,
          title: "Rosas na May Lihim",
          flowerLabel: "Pindutin ang rosas upang makita ang lihim sa loob.",
          petalNote: "Nawa'y maghatid ang rosas na ito ng payapa, init, at ngiti.",
          roseColor: "blush-pink",
          bloomDurationMs: 2200,
          interactionMode: "tap",
          placement: "before-letter",
          soundEffect: "none",
          showDewDrops: true,
        };
      case "gift":
        return {
          id,
          type,
          title: "Nakabalot na Regalo",
          giftTitle: "Isang munting sorpresa",
          giftMessage: "Puwede mo itong kunin anumang oras para sa paborito mong kape.",
        };
      case "treasure_hunt":
        return {
          id,
          type,
          title: "Munting Treasure Hunt",
          clues: [
            {
              id: `${id}-clue-1`,
              hint: "Saan tayo madalas uminom ng mainit na kape?",
              answer: "Cafe",
            },
            {
              id: `${id}-clue-2`,
              hint: "Anong buwan tayo unang nagkakilala?",
              answer: "Oktubre",
            },
          ],
          finalReward: "Nabuksan mo ang sorpresa: kain tayo sa labas ngayong linggo!",
        };
    }
  }

  switch (type) {
    case "interactive_message":
      return {
        id,
        type,
        title: "Sealed Whisper",
        prompt: "Tap to unfold a quiet note",
        message: "I kept this extra thought tucked inside just for you.",
      };
    case "question":
      return {
        id,
        type,
        title: "A Question for You",
        question: "Which memory of ours makes you smile first?",
        options: ["Our quiet walks", "Late-night talks", "Shared laughter"],
        allowCustomReply: true,
      };
    case "scratch_card":
      return {
        id,
        type,
        title: "Secret Scratch Card",
        prompt: "Scratch or tap to reveal your hidden message",
        hiddenReveal: "You mean more to me than words on any page.",
      };
    case "flip_card":
      return {
        id,
        type,
        title: "Keepsake Flip Card",
        frontLabel: "Tap to turn this card over",
        backMessage: "Every small moment with you becomes my favorite keepsake.",
      };
    case "blooming_flower":
      return {
        id,
        type,
        title: "Tap to Bloom Rose",
        flowerLabel: "Tap the rose to see what it holds.",
        petalNote:
          "May this rose hold a quiet reminder of how deeply you are appreciated.",
        roseColor: "blush-pink",
        bloomDurationMs: 2200,
        interactionMode: "tap",
        placement: "before-letter",
        soundEffect: "none",
        showDewDrops: true,
      };
    case "gift":
      return {
        id,
        type,
        title: "Wrapped Gift",
        giftTitle: "A small surprise for you",
        giftMessage: "Redeem this anytime for your favorite coffee and an unhurried walk.",
      };
    case "treasure_hunt":
      return {
        id,
        type,
        title: "Mini Treasure Hunt",
        clues: [
          {
            id: `${id}-clue-1`,
            hint: "Where did we share our favorite warm drink?",
            answer: "Corner cafe",
          },
          {
            id: `${id}-clue-2`,
            hint: "What season did we first meet?",
            answer: "Autumn",
          },
        ],
        finalReward: "You unlocked the secret keepsake: dinner on me this weekend!",
      };
  }
}
