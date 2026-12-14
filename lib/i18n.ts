export type Locale = "en" | "fil";

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE_NAME = "everletter_locale";
export const LOCALE_STORAGE_KEY = "everletter:locale";

export function normalizeLocale(value: unknown): Locale {
  return value === "fil" ? "fil" : "en";
}

export interface Dictionary {
  brandName: string;
  tagline: string;
  nav: {
    home: string;
    experiences: string;
    templates: string;
    about: string;
    garden: string;
    signIn: string;
    signUp: string;
    createLetter: string;
    openMenu: string;
    closeMenu: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    privacyNote: string;
    sealPrompt: string;
    sealOpened: string;
    sealClose: string;
    sampleGreeting: string;
    sampleBody: string;
    sampleClosing: string;
    sampleSender: string;
    editorialCaption: string;
  };
  brandStory: {
    eyebrow: string;
    title: string;
    paragraphs: string[];
    pullQuote: string;
    signatureNote: string;
  };
  beyondOrdinary: {
    eyebrow: string;
    title: string;
    subtitle: string;
    previewLink: string;
    items: Array<{
      id: string;
      roman: string;
      title: string;
      description: string;
      detail: string;
    }>;
  };
  personalize: {
    eyebrow: string;
    title: string;
    subtitle: string;
    features: Array<{
      id: string;
      title: string;
      description: string;
    }>;
    ctaLabel: string;
  };
  occasions: {
    eyebrow: string;
    title: string;
    subtitle: string;
    exploreLabel: string;
  };
  howItWorks: {
    eyebrow: string;
    title: string;
    subtitle: string;
    steps: Array<{
      number: string;
      title: string;
      description: string;
    }>;
  };
  finalCta: {
    eyebrow: string;
    headline: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
  };
  footer: {
    promise: string;
    rights: string;
    languageLabel: string;
    navigationHeading: string;
    accountHeading: string;
    careHeading: string;
    memoriesLabel: string;
    privacy: string;
    terms: string;
    support: string;
    garden: string;
  };
}

export const dictionaries: Record<Locale, Dictionary> = {
  en: {
    brandName: "EVERLETTER",
    tagline: "Every feeling deserves a letter.",
    nav: {
      home: "Home",
      experiences: "Experiences",
      templates: "Templates",
      about: "About",
      garden: "Appreciation",
      signIn: "Sign In",
      signUp: "Sign up",
      createLetter: "Create a Letter",
      openMenu: "Open navigation menu",
      closeMenu: "Close navigation menu",
    },
    hero: {
      eyebrow: "Private Digital Letters",
      headline: "Every feeling deserves a letter.",
      subheadline:
        "Write personal digital letters with warm paper, watercolor flowers, your favorite song, and a wax seal that opens gently—shared privately with someone who matters.",
      primaryCta: "Create Your Letter",
      secondaryCta: "Explore Experiences",
      privacyNote: "Recipients never need an account to open your letter.",
      sealPrompt: "Tap the wax seal to open",
      sealOpened: "Sealed with warmth",
      sealClose: "Fold letter back",
      sampleGreeting: "Hey there,",
      sampleBody:
        "I just wanted to leave you a small note you can open whenever the week gets noisy. Thank you for the little laughs, the late talks, and for always being so easy to be myself around.",
      sampleClosing: "Always grateful for you,",
      sampleSender: "With love",
      editorialCaption: "Hand-sealed ivory paper & dried rose petals",
    },
    brandStory: {
      eyebrow: "Our Philosophy",
      title: "Text messages disappear in a scroll. A letter lets someone stay inside a feeling.",
      paragraphs: [
        "So much of what we want to say gets rushed into a quick text between errands. Some feelings deserve a little more space and a little more heart.",
        "EVERLETTER gives you a quiet, private place to write them down—with warm paper, soft watercolor flowers, and a wax seal waiting to be opened.",
      ],
      pullQuote:
        "Made for words worth keeping, rereading on quiet nights, and holding onto years from now.",
      signatureNote: "Thoughtful by design · Private by default",
    },
    beyondOrdinary: {
      eyebrow: "Beyond Ordinary Letters",
      title: "Personal digital keepsakes that open like a thoughtful surprise",
      subtitle:
        "Keep it simple with a classic letter, or tuck in small interactive moments they can open along the way.",
      previewLink: "Experience a live letter",
      items: [
        {
          id: "cinematic-opening",
          roman: "I",
          title: "Full-screen cinematic letter openings",
          description:
            "Watercolor flowers bloom gently around the envelope before the wax seal opens and your letter unfolds.",
          detail: "Five-step reveal",
        },
        {
          id: "interactive-moments",
          roman: "II",
          title: "Interactive Moments",
          description:
            "Hidden notes, thoughtful prompts, and gentle surprises paced naturally as they read.",
          detail: "Natural reading pace",
        },
        {
          id: "blooming-surprises",
          roman: "III",
          title: "Blooming flowers and hidden surprises",
          description:
            "Flowers that open when tapped to show a sweet note, little promise, or kind reminder inside.",
          detail: "Tap-to-bloom flowers",
        },
        {
          id: "questions-scratch-cards",
          roman: "IV",
          title: "Interactive questions and scratch cards",
          description:
            "Gold foil scratch cards and thoughtful questions your recipient can reply to right inside the letter.",
          detail: "Interactive replies",
        },
        {
          id: "time-capsules",
          roman: "V",
          title: "Time capsules and treasure hunts",
          description:
            "Letters timed for a special morning or playful clue trails that lead to a final surprise.",
          detail: "Scheduled & guided reveals",
        },
        {
          id: "memory-scrapbooks",
          roman: "VI",
          title: "Memory scrapbooks",
          description:
            "Favorite photos, dated captions, and shared snapshots gathered in one warm place.",
          detail: "Photo keepsakes",
        },
      ],
    },
    personalize: {
      eyebrow: "Personalize Your Letter",
      title: "Everything that makes a letter feel like you",
      subtitle:
        "Start with a ready-made experience or a blank page—then choose your paper, font, photos, and music at your own pace.",
      features: [
        {
          id: "photos-videos",
          title: "Photos & video memories",
          description:
            "Add favorite photos or short video clips right alongside your words with captions.",
        },
        {
          id: "voice-recordings",
          title: "Voice recordings",
          description:
            "Record a short voice note so they can actually hear you say what you wrote.",
        },
        {
          id: "music-links",
          title: "Spotify & YouTube music links",
          description:
            "Attach a meaningful song, playlist, or acoustic video that plays once they open the letter.",
        },
        {
          id: "typography-backgrounds",
          title: "Custom typography & backgrounds",
          description:
            "Pick warm ivory, blush rose, sage botanical, or parchment paper paired with clean or classic fonts.",
        },
        {
          id: "interactive-experiences",
          title: "Interactive experiences",
          description:
            "Add blooming flowers, scratch cards, flip cards, or questions—or keep your letter simple and classic.",
        },
      ],
      ctaLabel: "Open the Letter Studio",
    },
    occasions: {
      eyebrow: "Explore Occasions",
      title: "Letters made for every moment worth keeping",
      subtitle:
        "Start with a sample letter or write everything in your own words.",
      exploreLabel: "Browse all templates",
    },
    howItWorks: {
      eyebrow: "How It Works",
      title: "Three simple steps from thought to keepsake",
      subtitle:
        "Easy for you, with no sign-up required for the person opening your letter.",
      steps: [
        {
          number: "01",
          title: "Create something meaningful",
          description:
            "Start with an occasion, a ready-made experience, or a blank page ready for your own words.",
        },
        {
          number: "02",
          title: "Personalize your experience",
          description:
            "Pick your paper tone, font, photos, voice notes, Spotify or YouTube songs, and interactive moments.",
        },
        {
          number: "03",
          title: "Send your letter privately",
          description:
            "Add an optional passcode or reveal date and share a private link they can open in full screen.",
        },
      ],
    },
    finalCta: {
      eyebrow: "Begin Your Keepsake",
      headline: "Some feelings deserve more than a message.",
      description:
        "Take a few quiet minutes to say what really matters—wrapped in warm paper, soft roses, and a wax seal made just for them.",
      primaryCta: "Create Your Letter",
      secondaryCta: "Explore Templates",
    },
    footer: {
      promise: "Private by design · Free core experience · English & Filipino",
      rights: "EVERLETTER — Every feeling deserves a letter.",
      languageLabel: "Language",
      navigationHeading: "Explore",
      accountHeading: "Studio",
      careHeading: "Care & Trust",
      memoriesLabel: "My Memories",
      privacy: "Privacy",
      terms: "Terms",
      support: "Support",
      garden: "Garden of Appreciation",
    },
  },
  fil: {
    brandName: "EVERLETTER",
    tagline: "Bawat damdamin ay karapat-dapat sa isang liham.",
    nav: {
      home: "Tahanan",
      experiences: "Mga Karanasan",
      templates: "Mga Template",
      about: "Tungkol",
      garden: "Hardin",
      signIn: "Mag-sign In",
      signUp: "Mag-sign up",
      createLetter: "Sumulat ng Liham",
      openMenu: "Buksan ang menu",
      closeMenu: "Isara ang menu",
    },
    hero: {
      eyebrow: "Mga Pribadong Liham",
      headline: "Bawat damdamin ay karapat-dapat sa isang liham.",
      subheadline:
        "Sumulat ng mga liham na may mainit na papel, watercolor na mga rosas, paboritong musika, at wax seal na bumubukas—pribadong ipinadadala sa taong mahalaga sa iyo.",
      primaryCta: "Sumulat ng Liham",
      secondaryCta: "Tingnan ang Mga Karanasan",
      privacyNote: "Hindi kailangan ng account ng tatanggap para mabasa ang liham.",
      sealPrompt: "Pindutin ang wax seal para buksan",
      sealOpened: "Selyadong may pagmamahal",
      sealClose: "Itiklop muli ang liham",
      sampleGreeting: "Kumusta,",
      sampleBody:
        "Nais ko lang mag-iwan ng maikling sulat na puwede mong balikan kapag nakakapagod ang linggo. Salamat sa lahat ng tawanan, usapang gabi, at sa gaan ng pakiramdam kapag kasama kita.",
      sampleClosing: "Laging nagpapasalamat,",
      sampleSender: "Nagmamahal",
      editorialCaption: "Ivory na papel at mga tuyong talulot ng rosas",
    },
    brandStory: {
      eyebrow: "Ang Aming Pilosopiya",
      title: "Mabilis mawala ang mga text. Ang isang liham ay nananatiling alaala.",
      paragraphs: [
        "Madalas nauuwi sa mabilisang chat ang mga bagay na pinakamahalaga sa atin. May mga damdaming kailangan ng mas payapang espasyo at mas maraming puso.",
        "Binibigyan ka ng EVERLETTER ng pribadong lugar para isulat ang mga ito—may mainit na papel, watercolor na rosas, at wax seal na naghihintay buksan.",
      ],
      pullQuote:
        "Ginawa para sa mga salitang nais ingatan, balikan sa tahimik na gabi, at pahalagahan kahit lumipas ang maraming taon.",
      signatureNote: "Maingat sa disenyo · Pribado ayon sa kalikasan",
    },
    beyondOrdinary: {
      eyebrow: "Higit sa Karaniwang Liham",
      title: "Mga liham na bumubukas na parang isang munting seremonya",
      subtitle:
        "Magsimula sa isang klasikong liham o magdagdag ng mga interaktibong sandali na tatagal sa alaala.",
      previewLink: "Subukan ang halimbawang liham",
      items: [
        {
          id: "cinematic-opening",
          roman: "I",
          title: "Full-screen na pagbubukas ng liham",
          description:
            "Unti-unting namumukadkad ang mga watercolor na bulaklak bago mabuksan ang wax seal at umangat ang iyong liham.",
          detail: "Limang yugto ng pagbubukas",
        },
        {
          id: "interactive-moments",
          roman: "II",
          title: "Mga Interaktibong Sandali",
          description:
            "Mga nakatagong mensahe at munting tala na dahan-dahang lumilitaw habang binabasa ang liham.",
          detail: "Maingat na daloy ng pagbabasa",
        },
        {
          id: "blooming-surprises",
          roman: "III",
          title: "Namumukadkad na bulaklak at sorpresa",
          description:
            "Mga bulaklak na namumukadkad sa isang tapik upang ipakita ang mga nakatagong mensahe at pangako.",
          detail: "Namumukadkad sa bawat pindot",
        },
        {
          id: "questions-scratch-cards",
          roman: "IV",
          title: "Mga tanong at scratch card",
          description:
            "Mga gintong scratch card at tanong na maaaring sagutin mismo ng tatanggap sa loob ng liham.",
          detail: "Interaktibong tugon",
        },
        {
          id: "time-capsules",
          roman: "V",
          title: "Time capsule at treasure hunt",
          description:
            "Mga liham na nakatakda para sa hinaharap o serye ng mga pahiwatig patungo sa huling sorpresang tala.",
          detail: "Itinakdang paghahatid",
        },
        {
          id: "memory-scrapbooks",
          roman: "VI",
          title: "Scrapbook ng mga alaala",
          description:
            "Piling mga larawan at maikling kuwento na nakaayos na parang isang pribadong album ng alaala.",
          detail: "Iningatang mga sandali",
        },
      ],
    },
    personalize: {
      eyebrow: "Iayon sa Iyong Damdamin",
      title: "Bawat paraan ng pagpapahayag, sa isang payapang pahina",
      subtitle:
        "Pumili mula sa mga handang karanasan o bumuo mula sa blangkong papel ayon sa sarili mong istilo.",
      features: [
        {
          id: "photos-videos",
          title: "Mga larawan at video",
          description:
            "Isama ang mga piling larawan at maiikling video kasama ng iyong mga talata.",
        },
        {
          id: "voice-recordings",
          title: "Rekord ng boses",
          description:
            "Mag-record ng sariling boses upang marinig ang lambing at init ng iyong mensahe.",
        },
        {
          id: "music-links",
          title: "Musika mula sa Spotify at YouTube",
          description:
            "Maglakip ng awitin o playlist na tumutugtog matapos buksan ang liham.",
        },
        {
          id: "typography-backgrounds",
          title: "Sariling tipo ng sulat at disenyo",
          description:
            "Pumili ng warm ivory, blush rose, sage botanical, o vintage paper at serif fonts.",
        },
        {
          id: "interactive-experiences",
          title: "Mga interaktibong elemento",
          description:
            "Magdagdag ng digital bouquet, scratch card, flip card, o panatilihing simple ang liham.",
        },
      ],
      ctaLabel: "Buksan ang Letter Studio",
    },
    occasions: {
      eyebrow: "Mga Okasyon",
      title: "Disenyo para sa bawat mahalagang kabanata",
      subtitle:
        "Magsimula sa isang handang istilo o isulat sa sarili mong boses.",
      exploreLabel: "Tingnan ang lahat ng template",
    },
    howItWorks: {
      eyebrow: "Paano Ito Gumagana",
      title: "Tatlong payapang hakbang mula damdamin hanggang alaala",
      subtitle: "Madali gamitin at hindi kailangan ng account ng tatanggap.",
      steps: [
        {
          number: "01",
          title: "Piliin ang iyong simula",
          description:
            "Pumili ng handang okasyon, interaktibong karanasan, o blangkong papel para sa iyong mga salita.",
        },
        {
          number: "02",
          title: "Iayon ang disenyo",
          description:
            "Piliin ang kulay ng papel, tipo ng sulat, mga larawan, boses, musika mula sa Spotify o YouTube, at mga interaktibong sandali.",
        },
        {
          number: "03",
          title: "Ipadala nang pribado",
          description:
            "Iselyo gamit ang pribadong link, opsyonal na passcode, o takdang petsa ng pagbubukas.",
        },
      ],
    },
    finalCta: {
      eyebrow: "Simulan ang Iyong Liham",
      headline: "May mga damdaming higit pa sa isang chat.",
      description:
        "Maglaan ng ilang tahimik na minuto para isulat ang mahalaga sa iyong puso.",
      primaryCta: "Sumulat ng Liham",
      secondaryCta: "Tingnan ang Mga Template",
    },
    footer: {
      promise: "Pribado ayon sa disenyo · Libreng pangunahing karanasan · English & Filipino",
      rights: "EVERLETTER — Bawat damdamin ay karapat-dapat sa isang liham.",
      languageLabel: "Wika",
      navigationHeading: "Tuklasin",
      accountHeading: "Studio",
      careHeading: "Tiwala at Suporta",
      memoriesLabel: "Aking mga Alaala",
      privacy: "Privacy",
      terms: "Mga Tuntunin",
      support: "Suporta",
      garden: "Hardin ng Pasasalamat",
    },
  },
};

