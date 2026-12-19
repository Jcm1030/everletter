import type {
  CreationMode,
  ExperienceMediaItem,
  ExperienceTheme,
  InteractiveElement,
} from "@/lib/experiences/types";
import {
  sanitizeInteractiveElements,
  sanitizeMediaItems,
  sanitizePlainText,
  sanitizeThemeConfig,
} from "@/lib/experiences/validation";
import {
  isValidTimeZone,
  localDateTimeInputToUtcIso,
} from "@/lib/letters/timezone";
import type {
  LetterDeliveryStatus,
  LetterDraftPayload,
  LetterRecordStatus,
  LetterSummaryRecord,
} from "@/lib/letters/types";
import { parseMusicLink, type MusicProvider } from "@/lib/music/links";
import { isValidNotificationEmail } from "@/lib/notifications/email";
import { OCCASION_CATEGORIES } from "@/lib/occasions";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface GuidedStageDefinition {
  step: number;
  id: string;
  shortTitle: string;
  title: string;
  optional: boolean;
  hint: string;
  tipDetails: string;
}

export const GUIDED_WIZARD_STAGES: GuidedStageDefinition[] = [
  {
    step: 1,
    id: "occasion",
    shortTitle: "Occasion",
    title: "Choose the Occasion",
    optional: false,
    hint: "Choose the occasion that best describes your letter.",
    tipDetails: "Shapes optional prompts and keepsake ideas.",
  },
  {
    step: 2,
    id: "details",
    shortTitle: "Details",
    title: "Recipient & Sender Details",
    optional: false,
    hint: "Use their name or a nickname they love.",
    tipDetails: "Pair a name with a warm greeting, or send anonymously.",
  },
  {
    step: 3,
    id: "experience",
    shortTitle: "Experience",
    title: "Select Your Experience",
    optional: false,
    hint: "Pick a ready-made experience or start from a blank sheet.",
    tipDetails: "Every preset can be edited afterwards.",
  },
  {
    step: 4,
    id: "write",
    shortTitle: "Write",
    title: "Write the Letter",
    optional: false,
    hint: "Write what you want them to feel.",
    tipDetails: "Even a few honest sentences carry lasting weight.",
  },
  {
    step: 5,
    id: "personalize",
    shortTitle: "Media & Look",
    title: "Personalization & Media",
    optional: true,
    hint: "Optional: customize paper look, photos, voice, or music.",
    tipDetails: "Music only plays after your recipient opens the letter.",
  },
  {
    step: 6,
    id: "moments",
    shortTitle: "Moments",
    title: "Interactive Moments",
    optional: true,
    hint: "Optional: add interactive keepsakes to uncover.",
    tipDetails: "Add flowers, scratch cards, gifts, or skip straight to preview.",
  },
  {
    step: 7,
    id: "preview-send",
    shortTitle: "Preview & Send",
    title: "Preview, Delivery & Sending",
    optional: false,
    hint: "Preview your letter and choose delivery settings.",
    tipDetails: "Previewing never sends or records anything.",
  },
];

const FIL_WIZARD_STAGES: GuidedStageDefinition[] = [
  {
    step: 1,
    id: "occasion",
    shortTitle: "Okasyon",
    title: "Piliin ang Okasyon",
    optional: false,
    hint: "Piliin ang okasyong pinakaangkop sa iyong liham.",
    tipDetails: "Nagmumungkahi ito ng angkop na ideya.",
  },
  {
    step: 2,
    id: "details",
    shortTitle: "Detalye",
    title: "Tatanggap at Nagpadala",
    optional: false,
    hint: "Ilagay ang kanilang pangalan o palayaw.",
    tipDetails: "Maaari ring magpadala nang hindi nagpapakilala.",
  },
  {
    step: 3,
    id: "experience",
    shortTitle: "Karanasan",
    title: "Piliin ang Karanasan",
    optional: false,
    hint: "Pumili ng handang karanasan o blangkong papel.",
    tipDetails: "Maaaring baguhin ang bawat detalye pagkatapos.",
  },
  {
    step: 4,
    id: "write",
    shortTitle: "Sumulat",
    title: "Isulat ang Liham",
    optional: false,
    hint: "Isulat ang nais mong iparamdam sa kanila.",
    tipDetails: "Kahit ilang tapat na pangungusap ay sapat na.",
  },
  {
    step: 5,
    id: "personalize",
    shortTitle: "Disenyo at Media",
    title: "Personalisasyon at Media",
    optional: true,
    hint: "Opsyonal: iayon ang papel, larawan, boses, o musika.",
    tipDetails: "Tumutugtog lang ang musika kapag binuksan na ng tatanggap.",
  },
  {
    step: 6,
    id: "moments",
    shortTitle: "Mga Sandali",
    title: "Mga Interaktibong Sandali",
    optional: true,
    hint: "Opsyonal: magdagdag ng mga keepsake na bubuksan.",
    tipDetails: "Puwedeng laktawan direkta sa preview.",
  },
  {
    step: 7,
    id: "preview-send",
    shortTitle: "Preview at Ipadala",
    title: "Preview, Paghahatid at Pagpapadala",
    optional: false,
    hint: "Suriin ang preview at itakda ang paghahatid.",
    tipDetails: "Hindi nagpapadala ang pagbubukas ng preview.",
  },
];

export function getGuidedWizardStages(
  locale: "en" | "fil" = "en"
): GuidedStageDefinition[] {
  return locale === "fil" ? FIL_WIZARD_STAGES : GUIDED_WIZARD_STAGES;
}

export interface SmartMomentSuggestion {
  id: string;
  label: string;
  description: string;
  element: InteractiveElement;
}

export function getSmartMomentSuggestions(
  occasionSlug: string,
  presetSlug: string | null,
  locale: "en" | "fil" = "en"
): SmartMomentSuggestion[] {
  if (locale === "fil") {
    const filByOccasion: Record<string, SmartMomentSuggestion[]> = {
      "birthday-greetings": [
        {
          id: "sug-bday-gift",
          label: "Sorpresang Regalo",
          description: "Isang regalong puwede nilang buksan sa loob ng liham.",
          element: {
            id: "sug-bday-gift-el",
            type: "gift",
            title: "Regalo sa Kaarawan",
            giftTitle: "Buksan ang sorpresa",
            giftMessage: "Piliin ang paborito mong kainan—libre ko ngayong linggo!",
          },
        },
        {
          id: "sug-bday-wishes",
          label: "Pagbati sa Kaarawan",
          description: "Gintong scratch card na may espesyal na hiling.",
          element: {
            id: "sug-bday-wishes-el",
            type: "scratch_card",
            title: "Hiling sa Kaarawan",
            prompt: "Kuskusin para makita ang hiling ko",
            hiddenReveal: "Nawa'y mapuno ang taong ito ng payapa at saya.",
          },
        },
        {
          id: "sug-bday-memories",
          label: "Card ng Alaala",
          description: "Flip card ng paborito ninyong selebrasyon.",
          element: {
            id: "sug-bday-memories-el",
            type: "flip_card",
            title: "Alaala ng Kaarawan",
            frontLabel: "Baligtarin para sa isang alaala",
            backMessage: "Natatawa pa rin ako sa gabi ng selebrasyon natin noon.",
          },
        },
      ],
      "anniversary-monthsary": [
        {
          id: "sug-anniv-timeline",
          label: "Card ng Pinagmulan",
          description: "Flip card mula sa unang araw ninyo hanggang ngayon.",
          element: {
            id: "sug-anniv-timeline-el",
            type: "flip_card",
            title: "Ating Kuwento",
            frontLabel: "Baligtarin para balikan ang simula",
            backMessage: "Mula unang pagkikita hanggang sa mga tahimik na Linggo ngayon.",
          },
        },
        {
          id: "sug-anniv-reasons",
          label: "Mga Dahilan ng Pagmamahal",
          description: "Rosas na may nakatagong tala ng pagpapahalaga.",
          element: {
            id: "sug-anniv-reasons-el",
            type: "blooming_flower",
            title: "Mga Dahilan",
            flowerLabel: "Pindutin para mamukadkad",
            petalNote: "Ang pasensya mo, tawa mo, at tahimik mong pag-aaruga.",
          },
        },
        {
          id: "sug-anniv-special",
          label: "Espesyal na Tala",
          description: "Selyadong postscript para sa mahalagang alaala.",
          element: {
            id: "sug-anniv-special-el",
            type: "interactive_message",
            title: "Espesyal na Alaala",
            prompt: "Buksan ang espesyal na tala",
            message: "Salamat sa pagpili sa akin araw-araw.",
          },
        },
      ],
      "best-friends": [
        {
          id: "sug-bff-memories",
          label: "Alaala ng Pagkakaibigan",
          description: "Flip card para sa matagal ninyong tawanan.",
          element: {
            id: "sug-bff-memories-el",
            type: "flip_card",
            title: "Alaala ng Barkada",
            frontLabel: "Baligtarin para sa throwback",
            backMessage: "Laging nauuwi sa mahabang kuwentuhan ang mabilis na kape.",
          },
        },
        {
          id: "sug-bff-jokes",
          label: "Inside Joke",
          description: "Scratch card na may biro ninyong dalawa.",
          element: {
            id: "sug-bff-jokes-el",
            type: "scratch_card",
            title: "Inside Joke",
            prompt: "Kuskusin para sa biro natin",
            hiddenReveal: "Tandaan: tayo lang ang makakaintindi ng kuwentong iyon!",
          },
        },
        {
          id: "sug-bff-question",
          label: "Tanong sa Susunod na Lakad",
          description: "Tanong para makapili sila ng susunod ninyong bonding.",
          element: {
            id: "sug-bff-question-el",
            type: "question",
            title: "Susunod na Lakad",
            question: "Ano ang susunod nating gagawin?",
            options: ["Kape at kuwentuhan", "Food trip", "Movie night"],
            allowCustomReply: true,
          },
        },
      ],
      "just-because": [
        {
          id: "sug-jb-secret",
          label: "Lihim na Mensahe",
          description: "Maikling tala na mabubuksan sa isang pindot.",
          element: {
            id: "sug-jb-secret-el",
            type: "interactive_message",
            title: "Lihim na Mensahe",
            prompt: "Buksan ang lihim na tala",
            message: "Sumagi ka sa isip ko ngayon—sana magaan ang araw mo.",
          },
        },
        {
          id: "sug-jb-flower",
          label: "Namumukadkad na Bulaklak",
          description: "Watercolor na rosas na may magiliw na paalala.",
          element: {
            id: "sug-jb-flower-el",
            type: "blooming_flower",
            title: "Namumukadkad na Bulaklak",
            flowerLabel: "Pindutin para mamukadkad",
            petalNote: "Hangad ko ang kapayapaan at ngiti sa araw mo.",
          },
        },
        {
          id: "sug-jb-bouquet",
          label: "Sorpresang Scratch Card",
          description: "Munting pampagaan ng loob ngayong hapon.",
          element: {
            id: "sug-jb-bouquet-el",
            type: "scratch_card",
            title: "Sorpresa Ngayong Araw",
            prompt: "Kuskusin para sa munting paalala",
            hiddenReveal: "Huminga nang malalim—may nagdadasal para sa iyo.",
          },
        },
      ],
    };

    if (filByOccasion[occasionSlug]) {
      return filByOccasion[occasionSlug];
    }

    if (occasionSlug === "romantic-love" || presetSlug === "blooming-love") {
      return [
        {
          id: "sug-rom-rose",
          label: "Namumukadkad na Rosas",
          description: "Rosas na nagtatago ng taos-pusong mensahe.",
          element: {
            id: "sug-rom-rose-el",
            type: "blooming_flower",
            title: "Namumukadkad na Rosas",
            flowerLabel: "Pindutin para mamukadkad",
            petalNote: "Sa piling mo, bawat karaniwang araw ay mahalaga.",
          },
        },
        {
          id: "sug-rom-promise",
          label: "Nakatagong Pangako",
          description: "Scratch card na may tahimik na pangako.",
          element: {
            id: "sug-rom-promise-el",
            type: "scratch_card",
            title: "Nakatagong Pangako",
            prompt: "Kuskusin para makita ang pangako",
            hiddenReveal: "Tahimik na umaga sa Linggo na tayong dalawa lang.",
          },
        },
        {
          id: "sug-rom-whisper",
          label: "Selyadong Bulong",
          description: "Dagdag na mensahe pagkatapos basahin ang liham.",
          element: {
            id: "sug-rom-whisper-el",
            type: "interactive_message",
            title: "Selyadong Bulong",
            prompt: "Buksan ang P.S.",
            message: "Basahin ito kapag kailangan mo ng paalala kung gaano ka kamahal.",
          },
        },
      ];
    }

    return [
      {
        id: "sug-gen-flower",
        label: "Namumukadkad na Bulaklak",
        description: "Bulaklak na may nakatagong mensahe.",
        element: {
          id: "sug-gen-flower-el",
          type: "blooming_flower",
          title: "Namumukadkad na Bulaklak",
          flowerLabel: "Pindutin para mamukadkad",
          petalNote: "Salamat sa lahat ng kabutihang dala mo.",
        },
      },
      {
        id: "sug-gen-flip",
        label: "Flip Card ng Alaala",
        description: "Card na may personal na alaala sa likod.",
        element: {
          id: "sug-gen-flip-el",
          type: "flip_card",
          title: "Alaalang Iniingatan",
          frontLabel: "Baligtarin para mabasa",
          backMessage: "Lagi akong magpapasalamat sa kabutihan mo.",
        },
      },
      {
        id: "sug-gen-question",
        label: "Tanong ng Pagninilay",
        description: "Tanong upang makapagbahagi sila ng sagot pabalik.",
        element: {
          id: "sug-gen-question-el",
          type: "question",
          title: "Munting Tanong",
          question: "Anong munting bagay ang nagbibigay sa iyo ng payapa?",
          options: ["Tahimik na lakad", "Magandang awitin", "Oras sa pamilya"],
          allowCustomReply: true,
        },
      },
    ];
  }

  const baseByOccasion: Record<string, SmartMomentSuggestion[]> = {
    "birthday-greetings": [
      {
        id: "sug-bday-gift",
        label: "Surprise Gift",
        description: "A birthday treat they can unwrap inside the letter.",
        element: {
          id: "sug-bday-gift-el",
          type: "gift",
          title: "Birthday Gift",
          giftTitle: "Unwrap your birthday surprise",
          giftMessage: "Pick your favorite café or dinner spot—my treat this week!",
        },
      },
      {
        id: "sug-bday-wishes",
        label: "Birthday Wishes",
        description: "A gold scratch card revealing a toast for their year ahead.",
        element: {
          id: "sug-bday-wishes-el",
          type: "scratch_card",
          title: "Birthday Wishes",
          prompt: "Scratch to reveal my birthday wish for you",
          hiddenReveal: "May this year bring gentle mornings, brave adventures, and quiet joy.",
        },
      },
      {
        id: "sug-bday-memories",
        label: "Memory Cards",
        description: "A keepsake flip card recalling a favorite birthday moment.",
        element: {
          id: "sug-bday-memories-el",
          type: "flip_card",
          title: "Birthday Memory Card",
          frontLabel: "Flip to open a favorite memory",
          backMessage: "Still laughing about the year we celebrated late into the night.",
        },
      },
    ],
    "anniversary-monthsary": [
      {
        id: "sug-anniv-timeline",
        label: "Milestone Timeline Card",
        description: "A flip card capturing how far you have come since day one.",
        element: {
          id: "sug-anniv-timeline-el",
          type: "flip_card",
          title: "Our Timeline",
          frontLabel: "Flip to revisit where we began",
          backMessage: "From our first nervous hello to every quiet Sunday ritual today.",
        },
      },
      {
        id: "sug-anniv-reasons",
        label: "Reasons I Love You",
        description: "A blooming rose hiding heartfelt reasons you cherish them.",
        element: {
          id: "sug-anniv-reasons-el",
          type: "blooming_flower",
          title: "Reasons I Love You",
          flowerLabel: "Tap to bloom a note of love",
          petalNote: "Your patience, your laugh across the room, and the kindness you show effortlessly.",
        },
      },
      {
        id: "sug-anniv-special",
        label: "Special Memories Note",
        description: "A sealed postscript highlighting a milestone memory.",
        element: {
          id: "sug-anniv-special-el",
          type: "interactive_message",
          title: "Special Memory",
          prompt: "Unseal our milestone note",
          message: "Thank you for choosing me in big decisions and tiny ordinary Tuesdays.",
        },
      },
    ],
    "best-friends": [
      {
        id: "sug-bff-memories",
        label: "Friendship Memories",
        description: "A throwback flip card celebrating loyalty and laughter.",
        element: {
          id: "sug-bff-memories-el",
          type: "flip_card",
          title: "Friendship Memory",
          frontLabel: "Flip for a throwback moment",
          backMessage: "Somehow every quick coffee catch-up turns into a three-hour therapy session.",
        },
      },
      {
        id: "sug-bff-jokes",
        label: "Inside Jokes",
        description: "A scratch card tucked with a joke only you two get.",
        element: {
          id: "sug-bff-jokes-el",
          type: "scratch_card",
          title: "Inside Joke",
          prompt: "Scratch for our classic inside joke",
          hiddenReveal: "Remember: nobody else would have survived that detour with us!",
        },
      },
      {
        id: "sug-bff-question",
        label: "Friend Check-In Question",
        description: "A quick vote on your next hangout.",
        element: {
          id: "sug-bff-question-el",
          type: "question",
          title: "Next Hangout Question",
          question: "What should our next overdue hangout be?",
          options: ["Coffee & catch-up", "Food trip", "Movie marathon"],
          allowCustomReply: true,
        },
      },
    ],
    "just-because": [
      {
        id: "sug-jb-secret",
        label: "Secret Message",
        description: "A quiet tucked-in note ready to unfold at a tap.",
        element: {
          id: "sug-jb-secret-el",
          type: "interactive_message",
          title: "Secret Message",
          prompt: "Tap to open a secret note",
          message: "You crossed my mind today, and I just wanted you to feel cared for.",
        },
      },
      {
        id: "sug-jb-flower",
        label: "Blooming Flower",
        description: "A watercolor rose that opens with an encouraging note.",
        element: {
          id: "sug-jb-flower-el",
          type: "blooming_flower",
          title: "Blooming Flower",
          flowerLabel: "Tap to bloom this flower",
          petalNote: "Wishing you gentleness and bright pockets of calm today.",
        },
      },
      {
        id: "sug-jb-bouquet",
        label: "Digital Bouquet Rose",
        description: "A scratch surprise for a bright afternoon.",
        element: {
          id: "sug-jb-bouquet-el",
          type: "scratch_card",
          title: "Afternoon Bouquet Surprise",
          prompt: "Scratch for a small pick-me-up",
          hiddenReveal: "Take a breath today—someone is quietly cheering you on.",
        },
      },
    ],
  };

  if (baseByOccasion[occasionSlug]) {
    return baseByOccasion[occasionSlug];
  }

  if (occasionSlug === "romantic-love" || presetSlug === "blooming-love") {
    return [
      {
        id: "sug-rom-rose",
        label: "Blooming Rose",
        description: "A rose that unfolds a quiet expression of devotion.",
        element: {
          id: "sug-rom-rose-el",
          type: "blooming_flower",
          title: "Blooming Rose",
          flowerLabel: "Tap to bloom this rose",
          petalNote: "With you, even ordinary days feel worth keeping forever.",
        },
      },
      {
        id: "sug-rom-promise",
        label: "Hidden Promise",
        description: "A gold scratch card hiding a sweet plan or reassurance.",
        element: {
          id: "sug-rom-promise-el",
          type: "scratch_card",
          title: "Hidden Promise",
          prompt: "Scratch to uncover a quiet promise",
          hiddenReveal: "A slow weekend morning together, phones away, coffee warm.",
        },
      },
      {
        id: "sug-rom-whisper",
        label: "Sealed Whisper",
        description: "An extra heartfelt postscript to unseal after reading.",
        element: {
          id: "sug-rom-whisper-el",
          type: "interactive_message",
          title: "Sealed Whisper",
          prompt: "Open P.S. whisper",
          message: "Read this whenever you want a reminder of how loved you are.",
        },
      },
    ];
  }

  return [
    {
      id: "sug-gen-flower",
      label: "Blooming Flower",
      description: "A botanical blossom hiding an uplifting message.",
      element: {
        id: "sug-gen-flower-el",
        type: "blooming_flower",
        title: "Blooming Flower",
        flowerLabel: "Tap to bloom this flower",
        petalNote: "Thank you for everything you bring into my life.",
      },
    },
    {
      id: "sug-gen-flip",
      label: "Memory Flip Card",
      description: "A keepsake card with a personal memory on the back.",
      element: {
        id: "sug-gen-flip-el",
        type: "flip_card",
        title: "Keepsake Memory",
        frontLabel: "Flip to read a cherished memory",
        backMessage: "I will always be grateful for the kindness you gave me.",
      },
    },
    {
      id: "sug-gen-question",
      label: "Reflection Question",
      description: "A gentle prompt inviting your recipient to reply.",
      element: {
        id: "sug-gen-question-el",
        type: "question",
        title: "Gentle Question",
        question: "What small thing has brought you peace lately?",
        options: ["A quiet walk", "A good song", "Time with loved ones"],
        allowCustomReply: true,
      },
    },
  ];
}

export function validateStepProgression(
  step: number,
  draft: {
    occasionSlug: string;
    recipientName?: string;
    recipient: string;
    sender: string;
    isAnonymous?: boolean;
    body: string;
  },
  locale: "en" | "fil" = "en"
): string | null {
  if (step === 1) {
    if (!draft.occasionSlug.trim()) {
      return locale === "fil"
        ? "Pumili ng okasyon bago magpatuloy."
        : "Select an occasion before continuing.";
    }
    return null;
  }

  if (step === 2) {
    const hasRecipient =
      Boolean(draft.recipientName?.trim()) || Boolean(draft.recipient.trim());
    if (!hasRecipient) {
      return locale === "fil"
        ? "Maglagay ng pangalan o bati para sa tatanggap."
        : "Add a recipient name or salutation.";
    }
    if (!draft.isAnonymous && !draft.sender.trim()) {
      return locale === "fil"
        ? "Ilagay ang iyong lagda, o piliin ang pagpapadala nang hindi nagpapakilala."
        : "Add your sender signature, or choose Send anonymously.";
    }
    return null;
  }

  if (step === 4) {
    if (!draft.body.trim()) {
      return locale === "fil"
        ? "Sumulat ng kahit ilang taos-pusong salita bago magpatuloy."
        : "Write a few heartfelt words before continuing.";
    }
    return null;
  }

  return null;
}

export function validateBeforeSending(
  draft: {
    occasionSlug: string;
    recipientName?: string;
    recipientEmail?: string | null;
    recipient: string;
    sender: string;
    isAnonymous?: boolean;
    body: string;
    mediaItems?: ExperienceMediaItem[];
    scheduledAt?: string | null;
    expiresAt?: string | null;
    letterPassword?: string;
  },
  locale: "en" | "fil" = "en"
): string[] {
  const errors: string[] = [];

  if (!draft.occasionSlug.trim()) {
    errors.push(
      locale === "fil"
        ? "Pumili ng okasyon sa Hakbang 1."
        : "Select an occasion in Step 1."
    );
  }

  if (!draft.recipientName?.trim() && !draft.recipient.trim()) {
    errors.push(
      locale === "fil"
        ? "Maglagay ng pangalan ng tatanggap sa Hakbang 2."
        : "Add a recipient name or salutation in Step 2."
    );
  }

  if (!draft.isAnonymous && !draft.sender.trim()) {
    errors.push(
      locale === "fil"
        ? "Ilagay ang iyong lagda sa Hakbang 2."
        : "Add your sender signature in Step 2."
    );
  }

  if (!draft.body.trim()) {
    errors.push(
      locale === "fil"
        ? "Isulat ang mensahe ng liham sa Hakbang 4."
        : "Write your letter message in Step 4."
    );
  }

  const blobMedia = (draft.mediaItems ?? []).filter((item) =>
    item.url.startsWith("blob:")
  );
  if (blobMedia.length > 0) {
    errors.push(
      locale === "fil"
        ? "Hindi maipapadala ang browser-only audio—palitan ng HTTPS audio link o alisin sa Hakbang 5."
        : "Browser-only voice recordings cannot be sent—replace with an HTTPS audio link or remove in Step 5."
    );
  }

  if (draft.recipientEmail && draft.recipientEmail.trim().length > 0) {
    if (!isValidNotificationEmail(draft.recipientEmail)) {
      errors.push(
        locale === "fil"
          ? "Hindi wasto ang opsyonal na email ng tatanggap."
          : "Optional recipient email address is invalid."
      );
    }
  }

  if (draft.letterPassword && draft.letterPassword.trim().length > 0) {
    const trimmedPwd = draft.letterPassword.trim();
    if (trimmedPwd.length < 8 || trimmedPwd.length > 64) {
      errors.push(
        locale === "fil"
          ? "Ang opsyonal na passcode ay dapat 8 hanggang 64 na karakter."
          : "Optional passcode must be 8 to 64 characters."
      );
    }
  }

  const scheduledTime = draft.scheduledAt ? Date.parse(draft.scheduledAt) : NaN;
  const expiresTime = draft.expiresAt ? Date.parse(draft.expiresAt) : NaN;
  if (draft.scheduledAt && Number.isNaN(scheduledTime)) {
    errors.push(
      locale === "fil"
        ? "Hindi wasto ang itinakdang petsa ng paghahatid."
        : "Scheduled delivery time is invalid."
    );
  }
  if (draft.expiresAt && Number.isNaN(expiresTime)) {
    errors.push(
      locale === "fil"
        ? "Hindi wasto ang petsa ng pag-expire."
        : "Expiration date/time is invalid."
    );
  }
  if (
    draft.scheduledAt &&
    draft.expiresAt &&
    !Number.isNaN(scheduledTime) &&
    !Number.isNaN(expiresTime) &&
    expiresTime <= scheduledTime
  ) {
    errors.push(
      locale === "fil"
        ? "Ang pag-expire ay dapat pagkatapos ng takdang paghahatid."
        : "Expiration date must be after the scheduled delivery date."
    );
  }

  return errors;
}

export interface SanitizedGuidedLetterPayload {
  action: "save_draft" | "send";
  letterId: string | null;
  clientDraftKey: string;
  wizardStep: number;
  occasionSlug: string;
  occasion: string;
  creationMode: CreationMode;
  presetSlug: string | null;
  recipientName: string;
  recipientEmail: string | null;
  recipient: string;
  body: string;
  closing: string;
  sender: string;
  isAnonymous: boolean;
  theme: ExperienceTheme;
  interactiveElements: InteractiveElement[];
  mediaItems: ExperienceMediaItem[];
  allowMediaDownloads: boolean;
  musicProvider: MusicProvider | null;
  musicUrl: string | null;
  trackInteractions: boolean;
  notifyOnOpen: boolean;
  notifyRecipientOnDelivery: boolean;
  notifySenderOnDelivery: boolean;
  notifyOnDeliveryFailure: boolean;
  senderTimezone: string;
  scheduledAt: string | null;
  expiresAt: string | null;
  letterPassword: string | null;
  clearPassword: boolean;
}

export function sanitizeGuidedLetterPayload(
  raw: unknown
):
  | { valid: true; data: SanitizedGuidedLetterPayload }
  | { valid: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "Invalid letter payload." };
  }

  const record = raw as Record<string, unknown>;
  const action = record.action === "send" ? "send" : "save_draft";

  let letterId: string | null = null;
  if (typeof record.id === "string" && record.id.trim()) {
    if (!UUID_PATTERN.test(record.id.trim())) {
      return { valid: false, error: "Invalid letter identifier." };
    }
    letterId = record.id.trim().toLowerCase();
  }

  const rawDraftKey =
    typeof record.clientDraftKey === "string"
      ? record.clientDraftKey.trim()
      : "";
  if (!UUID_PATTERN.test(rawDraftKey)) {
    return {
      valid: false,
      error: "Valid clientDraftKey UUID is required to prevent duplicate drafts.",
    };
  }
  const clientDraftKey = rawDraftKey.toLowerCase();

  const rawStep =
    typeof record.wizardStep === "number"
      ? Math.round(record.wizardStep)
      : 1;
  const wizardStep = Math.min(7, Math.max(1, Number.isFinite(rawStep) ? rawStep : 1));

  const rawSlug = sanitizePlainText(record.occasionSlug, 80, {
    fallback: "romantic-love",
  });
  const matchedOccasion =
    OCCASION_CATEGORIES.find((c) => c.slug === rawSlug) ??
    OCCASION_CATEGORIES[0];

  const creationMode: CreationMode =
    record.creationMode === "preset" ? "preset" : "custom";
  const presetSlug = sanitizePlainText(record.presetSlug, 80) || null;
  const recipientName = sanitizePlainText(record.recipientName, 120);
  const recipient = sanitizePlainText(record.recipient, 120);
  const body = sanitizePlainText(record.body, 20000, { allowNewlines: true });
  const closing = sanitizePlainText(record.closing, 120, { fallback: "Warmly," });
  const isAnonymous = Boolean(record.isAnonymous);
  const rawSender = sanitizePlainText(record.sender, 120);
  const sender = isAnonymous
    ? rawSender || "Someone who cares"
    : rawSender;

  let recipientEmail: string | null = null;
  if (typeof record.recipientEmail === "string" && record.recipientEmail.trim()) {
    const trimmedEmail = record.recipientEmail.trim();
    if (!isValidNotificationEmail(trimmedEmail)) {
      return { valid: false, error: "Recipient email address is invalid." };
    }
    recipientEmail = trimmedEmail;
  }

  const rawTimezone =
    typeof record.senderTimezone === "string" ? record.senderTimezone.trim() : "";
  const senderTimezone = isValidTimeZone(rawTimezone) ? rawTimezone : "UTC";

  const theme = sanitizeThemeConfig(record.theme);
  const interactiveElements = sanitizeInteractiveElements(
    record.interactiveElements
  );
  const mediaItems = sanitizeMediaItems(record.mediaItems, {
    allowBlob: false,
  });

  let musicProvider: MusicProvider | null = null;
  let musicUrl: string | null = null;
  if (typeof record.musicUrl === "string" && record.musicUrl.trim()) {
    const parsedMusic = parseMusicLink(record.musicUrl);
    if (!parsedMusic.valid) {
      return { valid: false, error: parsedMusic.error };
    }
    musicProvider = parsedMusic.link.provider;
    musicUrl = parsedMusic.link.originalUrl;
  }

  let scheduledAt: string | null = null;
  if (typeof record.scheduledAt === "string" && record.scheduledAt.trim()) {
    const converted = localDateTimeInputToUtcIso(
      record.scheduledAt.trim(),
      senderTimezone
    );
    if (!converted) {
      return { valid: false, error: "Invalid scheduled delivery date." };
    }
    scheduledAt = converted;
  }

  let expiresAt: string | null = null;
  if (typeof record.expiresAt === "string" && record.expiresAt.trim()) {
    const converted = localDateTimeInputToUtcIso(
      record.expiresAt.trim(),
      senderTimezone
    );
    if (!converted) {
      return { valid: false, error: "Invalid expiration date." };
    }
    expiresAt = converted;
  }

  let letterPassword: string | null = null;
  if (
    typeof record.letterPassword === "string" &&
    record.letterPassword.trim().length > 0
  ) {
    const pwd = record.letterPassword.trim();
    if (pwd.length < 8 || pwd.length > 64) {
      return {
        valid: false,
        error: "Letter password must be between 8 and 64 characters.",
      };
    }
    letterPassword = pwd;
  }

  const clearPassword = record.clearPassword === true;

  if (action === "send") {
    const errors = validateBeforeSending({
      occasionSlug: matchedOccasion.slug,
      recipientName,
      recipientEmail,
      recipient,
      sender,
      isAnonymous,
      body,
      mediaItems,
      scheduledAt,
      expiresAt,
      letterPassword: letterPassword ?? undefined,
    });
    if (errors.length > 0) {
      return { valid: false, error: errors[0] };
    }
  }

  return {
    valid: true,
    data: {
      action,
      letterId,
      clientDraftKey,
      wizardStep,
      occasionSlug: matchedOccasion.slug,
      occasion: matchedOccasion.name,
      creationMode,
      presetSlug,
      recipientName,
      recipientEmail,
      recipient: recipient || (recipientName ? `Dear ${recipientName},` : "Dearest,"),
      body,
      closing,
      sender: sender || "Someone who cares",
      isAnonymous,
      theme,
      interactiveElements,
      mediaItems,
      allowMediaDownloads: record.allowMediaDownloads !== false,
      musicProvider,
      musicUrl,
      trackInteractions: Boolean(record.trackInteractions),
      notifyOnOpen: Boolean(record.notifyOnOpen),
      notifyRecipientOnDelivery: record.notifyRecipientOnDelivery !== false,
      notifySenderOnDelivery: record.notifySenderOnDelivery !== false,
      notifyOnDeliveryFailure: record.notifyOnDeliveryFailure !== false,
      senderTimezone,
      scheduledAt,
      expiresAt,
      letterPassword,
      clearPassword,
    },
  };
}

function resolveRowDeliveryStatus(
  row: Record<string, unknown>,
  status: LetterRecordStatus
): LetterDeliveryStatus {
  const raw = row.delivery_status;
  if (
    raw === "draft" ||
    raw === "scheduled" ||
    raw === "processing" ||
    raw === "delivered" ||
    raw === "failed" ||
    raw === "cancelled"
  ) {
    return raw;
  }
  if (status === "draft") return "draft";
  if (
    typeof row.scheduled_at === "string" &&
    Date.parse(row.scheduled_at) > Date.now()
  ) {
    return "scheduled";
  }
  return "delivered";
}

export function mapLetterRowToDraftPayload(
  row: Record<string, unknown>
): LetterDraftPayload {
  const theme = sanitizeThemeConfig(row.theme_config);
  const musicUrl = typeof row.music_url === "string" ? row.music_url : null;
  const parsedMusic = musicUrl ? parseMusicLink(musicUrl) : null;
  const status: LetterRecordStatus = row.status === "sent" ? "sent" : "draft";
  const deliveryStatus = resolveRowDeliveryStatus(row, status);

  return {
    id: String(row.id),
    clientDraftKey:
      typeof row.client_draft_key === "string" ? row.client_draft_key : undefined,
    wizardStep:
      typeof row.wizard_step === "number" ? row.wizard_step : 1,
    status,
    deliveryStatus,
    shareToken:
      typeof row.share_token === "string" ? row.share_token : null,
    occasionSlug:
      typeof row.occasion_slug === "string" && row.occasion_slug
        ? row.occasion_slug
        : OCCASION_CATEGORIES.find((c) => c.name === row.occasion)?.slug ??
          "romantic-love",
    paperTone: theme.paperTone,
    recipientName:
      typeof row.recipient_name === "string" ? row.recipient_name : "",
    recipientEmail:
      typeof row.recipient_email === "string" ? row.recipient_email : null,
    recipient:
      typeof row.recipient_salutation === "string"
        ? row.recipient_salutation
        : "Dearest,",
    body: typeof row.body === "string" ? row.body : "",
    closing:
      typeof row.closing_line === "string" ? row.closing_line : "Warmly,",
    sender:
      typeof row.sender_display_name === "string"
        ? row.sender_display_name
        : "",
    isAnonymous: Boolean(row.is_anonymous),
    creationMode: row.creation_mode === "preset" ? "preset" : "custom",
    presetSlug: typeof row.preset_slug === "string" ? row.preset_slug : null,
    theme,
    interactiveElements: sanitizeInteractiveElements(row.interactive_elements),
    mediaItems: sanitizeMediaItems(row.media_items, { allowBlob: false }),
    allowMediaDownloads: row.allow_media_downloads !== false,
    musicProvider:
      parsedMusic && parsedMusic.valid ? parsedMusic.link.provider : null,
    musicUrl:
      parsedMusic && parsedMusic.valid ? parsedMusic.link.originalUrl : null,
    trackInteractions: Boolean(row.track_interactions),
    notifyOnOpen: Boolean(row.notify_on_open),
    notifyRecipientOnDelivery: row.notify_recipient_on_delivery !== false,
    notifySenderOnDelivery: row.notify_sender_on_delivery !== false,
    notifyOnDeliveryFailure: row.notify_on_delivery_failure !== false,
    senderTimezone:
      typeof row.sender_timezone === "string" && isValidTimeZone(row.sender_timezone)
        ? row.sender_timezone
        : "UTC",
    scheduledAt: typeof row.scheduled_at === "string" ? row.scheduled_at : null,
    expiresAt: typeof row.expires_at === "string" ? row.expires_at : null,
    deliveredAt: typeof row.delivered_at === "string" ? row.delivered_at : null,
    failedAt: typeof row.failed_at === "string" ? row.failed_at : null,
    cancelledAt: typeof row.cancelled_at === "string" ? row.cancelled_at : null,
    openedAt: typeof row.opened_at === "string" ? row.opened_at : null,
    lastDeliveryError:
      typeof row.last_delivery_error === "string"
        ? row.last_delivery_error
        : null,
    hasPassword: Boolean(row.password_hash),
  };
}

export function mapLetterRowToSummary(
  row: Record<string, unknown>
): LetterSummaryRecord {
  const status: LetterRecordStatus = row.status === "sent" ? "sent" : "draft";
  const deliveryStatus = resolveRowDeliveryStatus(row, status);
  return {
    id: String(row.id),
    clientDraftKey:
      typeof row.client_draft_key === "string" ? row.client_draft_key : null,
    shareToken: typeof row.share_token === "string" ? row.share_token : "",
    status,
    deliveryStatus,
    wizardStep: typeof row.wizard_step === "number" ? row.wizard_step : 1,
    occasionSlug:
      typeof row.occasion_slug === "string" ? row.occasion_slug : "romantic-love",
    occasion:
      typeof row.occasion === "string" ? row.occasion : "Romantic & Love",
    recipientName:
      typeof row.recipient_name === "string" ? row.recipient_name : "",
    recipientEmail:
      typeof row.recipient_email === "string" ? row.recipient_email : null,
    recipient:
      typeof row.recipient_salutation === "string"
        ? row.recipient_salutation
        : "Dearest,",
    sender:
      typeof row.sender_display_name === "string"
        ? row.sender_display_name
        : "Someone who cares",
    isAnonymous: Boolean(row.is_anonymous),
    hasPassword: Boolean(row.password_hash),
    senderTimezone:
      typeof row.sender_timezone === "string" && isValidTimeZone(row.sender_timezone)
        ? row.sender_timezone
        : null,
    scheduledAt: typeof row.scheduled_at === "string" ? row.scheduled_at : null,
    expiresAt: typeof row.expires_at === "string" ? row.expires_at : null,
    sentAt: typeof row.sent_at === "string" ? row.sent_at : null,
    deliveredAt: typeof row.delivered_at === "string" ? row.delivered_at : null,
    failedAt: typeof row.failed_at === "string" ? row.failed_at : null,
    cancelledAt: typeof row.cancelled_at === "string" ? row.cancelled_at : null,
    openedAt: typeof row.opened_at === "string" ? row.opened_at : null,
    lastDeliveryError:
      typeof row.last_delivery_error === "string"
        ? row.last_delivery_error
        : null,
    updatedAt:
      typeof row.updated_at === "string"
        ? row.updated_at
        : new Date().toISOString(),
  };
}
