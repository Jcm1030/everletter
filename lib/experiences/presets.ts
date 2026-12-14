import type { ExperiencePreset } from "@/lib/experiences/types";

export const EXPERIENCE_PRESETS: ExperiencePreset[] = [
  {
    slug: "blooming-love",
    name: "Blooming Love",
    occasion: "Romantic & Love",
    summary:
      "A watercolor rose letter with a blooming flower, hidden scratch note, and sweet P.S.",
    theme: {
      paperTone: "blush",
      accentColor: "rose",
      typography: "serif",
      backgroundStyle: "watercolor-garden",
      illustration: "roses",
      animationStyle: "cinematic-bloom",
    },
    recipient: "My love,",
    body: `Every day feels a little softer and brighter with you around.

I wanted to send you something small to open tonight—just a quiet reminder of how much you mean to me, not only on big days, but right in the middle of an ordinary week.`,
    closing: "Always yours,",
    sender: "With all my love",
    interactiveElements: [
      {
        id: "blooming-love-flower",
        type: "blooming_flower",
        title: "First Rosebud",
        flowerLabel: "Tap to bloom this rose",
        petalNote: "Thank you for making ordinary nights feel like home.",
      },
      {
        id: "blooming-love-scratch",
        type: "scratch_card",
        title: "Blush Keepsake Reveal",
        prompt: "Scratch to reveal a little promise",
        hiddenReveal: "Next Sunday morning, breakfast and flowers are on me.",
      },
      {
        id: "blooming-love-msg",
        type: "interactive_message",
        title: "Tucked-In Postscript",
        prompt: "Open P.S. note",
        message: "Whenever you doubt how much you matter, come back and read this.",
      },
    ],
  },
  {
    slug: "our-little-universe",
    name: "Our Little Universe",
    occasion: "Anniversary & Monthsary",
    summary:
      "Night-sky stationery with drifting stars, memory flip cards, and a shared question.",
    theme: {
      paperTone: "midnight",
      accentColor: "champagne",
      typography: "editorial",
      backgroundStyle: "starry-dusk",
      illustration: "constellations",
      animationStyle: "starlight-drift",
    },
    recipient: "Hey love,",
    body: `Life gets loud and busy, but what we have always feels like our own calm corner of the world.

Thank you for every shared look across a crowded room, every late-night talk, and every small routine that turned two separate lives into ours.`,
    closing: "Through every season,",
    sender: "Forever yours",
    interactiveElements: [
      {
        id: "universe-flip-1",
        type: "flip_card",
        title: "Chapter One",
        frontLabel: "Flip to remember where we started",
        backMessage:
          "From our very first real conversation, time has always felt different with you.",
      },
      {
        id: "universe-question",
        type: "question",
        title: "Under the Stars",
        question: "Where should our next little getaway take us?",
        options: [
          "Late-night drive & stargazing",
          "Quiet weekend by the water",
          "Cozy cafe & bookstore afternoon",
        ],
        allowCustomReply: true,
      },
    ],
  },
  {
    slug: "secret-adventure",
    name: "Secret Adventure",
    occasion: "Just Because",
    summary:
      "A playful clue trail paired with a scratch-off hint for your next outing.",
    theme: {
      paperTone: "parchment",
      accentColor: "champagne",
      typography: "editorial",
      backgroundStyle: "warm-parchment",
      illustration: "pressed-botanicals",
      animationStyle: "gentle-fade",
    },
    recipient: "Dear Adventurer,",
    body: `I planned a little detour from our usual routine—no spoilers yet, just a few clues waiting below.

Solve each one when you are ready to see where we are headed.`,
    closing: "Grab your coat & smile,",
    sender: "Your partner in crime",
    interactiveElements: [
      {
        id: "adventure-hunt",
        type: "treasure_hunt",
        title: "Three Clues to Tonight",
        clues: [
          {
            id: "adv-clue-1",
            hint: "Clue 1: What warms us up before every weekend walk?",
            answer: "Coffee",
          },
          {
            id: "adv-clue-2",
            hint: "Clue 2: Where do we always lose track of time browsing?",
            answer: "Bookstore",
          },
          {
            id: "adv-clue-3",
            hint: "Clue 3: Which direction do we face to watch the sunset?",
            answer: "West",
          },
        ],
        finalReward:
          "Meet me by the waterfront at 5:30 PM—warm pastries and sunset waiting!",
      },
      {
        id: "adventure-scratch",
        type: "scratch_card",
        title: "Bonus Clue",
        prompt: "Scratch for a dress-code hint",
        hiddenReveal: "Wear something cozy for an evening breeze.",
      },
    ],
  },
  {
    slug: "time-capsule",
    name: "Time Capsule",
    occasion: "Anniversary & Monthsary",
    summary:
      "Warm parchment stationery holding saved snapshots from today and a note for next year.",
    theme: {
      paperTone: "parchment",
      accentColor: "plum",
      typography: "serif",
      backgroundStyle: "warm-parchment",
      illustration: "wax-seal-minimal",
      animationStyle: "gentle-fade",
    },
    recipient: "To us, a year from now,",
    body: `I wanted to save a snapshot of how things feel right now—before life changes shape again.

Open the notes below, and leave a quick answer for whoever we become next year.`,
    closing: "Saved for later,",
    sender: "With love",
    interactiveElements: [
      {
        id: "capsule-msg-1",
        type: "interactive_message",
        title: "Snapshot of Today",
        prompt: "Open snapshot",
        message:
          "Right now, we still laugh too hard over burnt toast and stay up way past midnight talking about future plans.",
      },
      {
        id: "capsule-question",
        type: "question",
        title: "Note to Next Year",
        question: "What do you hope we remember most about right now?",
        options: [
          "How brave we were",
          "Our slow Sunday mornings",
          "Always cheering each other on",
        ],
        allowCustomReply: true,
      },
    ],
  },
  {
    slug: "memory-scrapbook",
    name: "Memory Scrapbook",
    occasion: "Friendship & Family",
    summary:
      "Soft botanical paper with memory flip cards and a blooming thank-you note.",
    theme: {
      paperTone: "sage",
      accentColor: "sage",
      typography: "serif",
      backgroundStyle: "botanical-mist",
      illustration: "pressed-botanicals",
      animationStyle: "cinematic-bloom",
    },
    recipient: "To the people who made my favorite memories,",
    body: `Years go by fast, and too many good moments end up buried in old phone folders.

So I put together a few reminders of the warmth, laughs, and kindness you have brought into my life.`,
    closing: "So grateful for you,",
    sender: "Always",
    interactiveElements: [
      {
        id: "scrapbook-flip-1",
        type: "flip_card",
        title: "Memory Polaroid I",
        frontLabel: "Turn over memory #1",
        backMessage:
          "Sitting around the kitchen table long after dinner was done because nobody wanted the night to end.",
      },
      {
        id: "scrapbook-flower",
        type: "blooming_flower",
        title: "Pressed Meadow Sprig",
        flowerLabel: "Tap to bloom this sprig",
        petalNote: "Thank you for always being steady ground when things got messy.",
      },
    ],
  },
  {
    slug: "birthday-surprise",
    name: "Birthday Surprise",
    occasion: "Birthday & Greetings",
    summary:
      "Warm ivory & champagne stationery with an unwrapped birthday treat, scratch toast, and flower.",
    theme: {
      paperTone: "ivory",
      accentColor: "champagne",
      typography: "serif",
      backgroundStyle: "watercolor-garden",
      illustration: "roses",
      animationStyle: "cinematic-bloom",
    },
    recipient: "Happy Birthday!",
    body: `Another year older, and somehow you keep making every space you walk into warmer, funnier, and kinder.

I hope this new year brings you slow mornings, good adventures, and everything you have been quietly wishing for.`,
    closing: "Celebrating you today,",
    sender: "With so much love",
    interactiveElements: [
      {
        id: "birthday-gift",
        type: "gift",
        title: "Your Birthday Gift",
        giftTitle: "Unwrap your birthday treat",
        giftMessage:
          "Pick any restaurant or bakery this week—celebration dinner is completely on me!",
      },
      {
        id: "birthday-scratch",
        type: "scratch_card",
        title: "Birthday Wish Scratch Card",
        prompt: "Scratch to uncover your birthday toast",
        hiddenReveal: "Here is to a year of peace, big laughs, and good news!",
      },
      {
        id: "birthday-flower",
        type: "blooming_flower",
        title: "Birthday Blossom",
        flowerLabel: "Tap to bloom a birthday rose",
        petalNote: "You deserve to feel celebrated today and all year.",
      },
    ],
  },
  {
    slug: "digital-bouquet",
    name: "Digital Bouquet",
    occasion: "Apology & Appreciation",
    summary:
      "Three interactive blooming flowers carrying short notes of thanks and care.",
    theme: {
      paperTone: "ivory",
      accentColor: "rose",
      typography: "serif",
      backgroundStyle: "watercolor-garden",
      illustration: "roses",
      animationStyle: "cinematic-bloom",
    },
    recipient: "For you—flowers that stay,",
    body: `Real flowers fade by the end of the week, and sometimes a quick text does not feel like enough.

So I put three blooms here instead—tap each one below to read the note inside.`,
    closing: "With all my thanks,",
    sender: "Warmly",
    interactiveElements: [
      {
        id: "bouquet-flower-1",
        type: "blooming_flower",
        title: "Bloom of Gratitude",
        flowerLabel: "Tap to bloom the first rose",
        petalNote: "Thank you for every patient word when I needed a little grace.",
      },
      {
        id: "bouquet-flower-2",
        type: "blooming_flower",
        title: "Bloom of Joy",
        flowerLabel: "Tap to bloom the second rose",
        petalNote: "Your kindness makes ordinary days so much better.",
      },
      {
        id: "bouquet-flower-3",
        type: "blooming_flower",
        title: "Bloom of Peace",
        flowerLabel: "Tap to bloom the third rose",
        petalNote: "Wishing you real rest, calm days, and good things ahead.",
      },
    ],
  },
  {
    slug: "open-when",
    name: "Open When...",
    occasion: "Best Friends",
    summary:
      "Three tucked-away notes your friend can open whenever they need encouragement or a laugh.",
    theme: {
      paperTone: "blush",
      accentColor: "plum",
      typography: "editorial",
      backgroundStyle: "botanical-mist",
      illustration: "wax-seal-minimal",
      animationStyle: "gentle-fade",
    },
    recipient: "Hey, whenever you need this,",
    body: `Busy weeks and distance cannot stop me from rooting for you.

Keep this letter saved and open whichever note fits the day you are having.`,
    closing: "Only a text away,",
    sender: "Your best friend",
    interactiveElements: [
      {
        id: "open-when-1",
        type: "interactive_message",
        title: "Open when you need courage",
        prompt: "Open courage note",
        message:
          "You have made it through 100% of the days you thought were too hard. Take a breath—you have got this.",
      },
      {
        id: "open-when-2",
        type: "interactive_message",
        title: "Open when you miss me",
        prompt: "Open miss-me note",
        message:
          "Message me right now, even if it is just a photo of your coffee—I am always down to catch up.",
      },
      {
        id: "open-when-3",
        type: "flip_card",
        title: "Open when you need a laugh",
        frontLabel: "Flip for an instant smile",
        backMessage:
          "Reminder: nobody else gets our terrible inside jokes quite like we do.",
      },
    ],
  },
  {
    slug: "best-friend-memories",
    name: "Best Friend Memories",
    occasion: "Best Friends",
    summary:
      "Playful memory flip card, hangout vote question, and a friend IOU gift.",
    theme: {
      paperTone: "sage",
      accentColor: "sage",
      typography: "sans",
      backgroundStyle: "botanical-mist",
      illustration: "pressed-botanicals",
      animationStyle: "cinematic-bloom",
    },
    recipient: "To my day-one friend,",
    body: `We do not need a special day to say thank you—I just appreciate you sticking by me through every phase, questionable haircut, and midnight rant.`,
    closing: "Same team always,",
    sender: "Your favorite troublemaker",
    interactiveElements: [
      {
        id: "bff-flip-1",
        type: "flip_card",
        title: "Throwback Card",
        frontLabel: "Flip to remember our classic chaos",
        backMessage:
          "Somehow every 'quick catch-up' turns into a four-hour conversation.",
      },
      {
        id: "bff-question",
        type: "question",
        title: "Next Catch-Up Vote",
        question: "What are we doing on our next hangout?",
        options: ["Boba & catch-up", "Food trip", "Movie marathon"],
        allowCustomReply: true,
      },
      {
        id: "bff-gift",
        type: "gift",
        title: "Friendship IOU",
        giftTitle: "Open your friend perk",
        giftMessage: "Good for one guilt-free vent session plus snacks on me.",
      },
    ],
  },
];

const FIL_PRESET_OVERLAYS: Record<
  string,
  Partial<
    Pick<
      ExperiencePreset,
      "name" | "summary" | "recipient" | "body" | "closing" | "sender"
    >
  >
> = {
  "blooming-love": {
    name: "Namumukadkad na Pag-ibig",
    summary:
      "Liham na may watercolor na rosas, scratch note, at maikling P.S.",
    recipient: "Mahal ko,",
    body: "Mas nagiging magaan at masaya ang bawat araw kapag kasama kita.\n\nNaisip kong magpadala ng munting sulat ngayong gabi para ipaalala kung gaano ka kahalaga sa akin—hindi lang tuwing may okasyon, kundi kahit sa karaniwang araw.",
    closing: "Laging sa iyo,",
    sender: "Buong pagmamahal",
  },
  "our-little-universe": {
    name: "Ating Munting Sansinukob",
    summary:
      "Disenyong pang-gabi na may bituin, flip card ng alaala, at tanong para sa inyong dalawa.",
    recipient: "Kumusta mahal,",
    body: "Maingay man ang mundo sa labas, payapa ang sarili nating sulok na binuo nating dalawa.\n\nSalamat sa bawat tapat na kuwentuhan, tawanan, at mga simpleng nakasanayan nating magkasama.",
    closing: "Sa bawat panahon,",
    sender: "Laging kasama mo",
  },
  "secret-adventure": {
    name: "Lihim na Paglalakbay",
    summary:
      "Mga pahiwatig na treasure hunt na may sorpresang lakad sa dulo.",
    recipient: "Mahal kong kasama,",
    body: "May inihanda akong munting lakad—walang spoiler muna, sundan lang ang mga pahiwatig sa ibaba.",
    closing: "Maghanda at ngumiti,",
    sender: "Ang kasabwat mo",
  },
  "time-capsule": {
    name: "Kapsula ng Panahon",
    summary: "Liham na nagtatabi ng mga alaala ngayon at tanong para sa susunod na taon.",
    recipient: "Para sa atin, isang taon mula ngayon,",
    body: "Gusto kong itabi kung ano ang pakiramdam natin ngayon bago muling magbago ang mga araw.\n\nBuksan ang mga tala sa ibaba at mag-iwan ng sagot para sa susunod na taon.",
    closing: "Itinabi para bukas,",
    sender: "Nagmamahal",
  },
  "memory-scrapbook": {
    name: "Scrapbook ng Alaala",
    summary: "Liham na may flip card ng alaala at bulaklak ng pasasalamat.",
    recipient: "Sa mga taong gumawa ng paborito kong alaala,",
    body: "Ang bilis lumipas ng panahon, at madalas naiiwan lang sa phone ang magagandang sandali.\n\nKaya tinipon ko rito ang ilang paalala ng saya at kabutihang ibinahagi mo sa akin.",
    closing: "Lubos ang pasasalamat,",
    sender: "Laging nagpapahalaga",
  },
  "birthday-surprise": {
    name: "Sorpresa sa Kaarawan",
    summary: "Liham pang-kaarawan na may regalo, scratch card, at bulaklak.",
    recipient: "Maligayang Kaarawan!",
    body: "Isang taon na naman, at patuloy mong pinapagaan at pinapasaya ang bawat lugar na pinupuntahan mo.\n\nNawa'y magdala ang bagong taon ng payapang umaga, masayang lakad, at katuparan ng mga tahimik mong hiling.",
    closing: "Nagdiriwang kasama mo,",
    sender: "May mainit na pagbati",
  },
  "digital-bouquet": {
    name: "Digital na Bungkos ng Bulaklak",
    summary: "Tatlong bulaklak na may maiikling tala ng pasasalamat at pag-aaruga.",
    recipient: "Para sa iyo—bulaklak na hindi nalalanta,",
    body: "Mabilis malanta ang totoong bulaklak at minsan kulang ang maikling text.\n\nKaya tatlong bulaklak ang inilagay ko rito—pindutin ang bawat isa para mabasa ang mensahe sa loob.",
    closing: "Taos-pusong salamat,",
    sender: "Nagmamahal",
  },
  "open-when": {
    name: "Buksan Kapag...",
    summary: "Mga talang puwedeng buksan kapag kailangan ng lakas o ngiti.",
    recipient: "Sa tuwing kailangan mo ito,",
    body: "Hindi hadlang ang abalang linggo para ipaalalang kakampi mo ako.\n\nItabi ang liham na ito at buksan ang talang bagay sa araw mo.",
    closing: "Isang chat lang ang layo,",
    sender: "Ang matalik mong kaibigan",
  },
  "best-friend-memories": {
    name: "Alaala ng Matalik na Kaibigan",
    summary: "Flip card ng kulitan, tanong sa susunod na lakad, at IOU na regalo.",
    recipient: "Sa tunay kong kaibigan,",
    body: "Hindi natin kailangan ng okasyon para magpasalamat—salamat sa pakikinig at tawanan sa bawat kabanata ng buhay natin.",
    closing: "Kakampi habangbuhay,",
    sender: "Ang paborito mong kaibigan",
  },
};

export function getExperiencePresets(
  locale: "en" | "fil" = "en"
): ExperiencePreset[] {
  if (locale !== "fil") {
    return EXPERIENCE_PRESETS;
  }
  return EXPERIENCE_PRESETS.map((preset) => {
    const overlay = FIL_PRESET_OVERLAYS[preset.slug];
    return overlay ? { ...preset, ...overlay } : preset;
  });
}

export function findExperiencePreset(
  slug: string,
  locale: "en" | "fil" = "en"
): ExperiencePreset | undefined {
  return getExperiencePresets(locale).find((preset) => preset.slug === slug);
}
