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
  spotlight: {
    eyebrow: string;
    title: string;
    subtitle: string;
    skipLabel: string;
    resetLabel: string;
    keepsakePrompt: string;
    keepsakeNote: string;
    createSimilarCta: string;
    stepSealed: string;
    stepOpened: string;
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
      ctaLabel: string;
      href: string;
    }>;
  };
  experiencesShowcase: {
    eyebrow: string;
    title: string;
    subtitle: string;
    exploreAll: string;
    previewLabel: string;
    useExperienceLabel: string;
    keepsakesLabel: (count: number) => string;
  };
  writingRoomShowcase: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    atmospheres: Array<{
      id: "morning-garden" | "rainy-afternoon" | "sunset-garden" | "moonlit-garden";
      name: string;
      mood: string;
      caption: string;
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
  privacyTrust: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: Array<{
      id: string;
      title: string;
      description: string;
    }>;
  };
  faq: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: Array<{
      id: string;
      question: string;
      answer: string;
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
        "Create a beautiful digital letter filled with memories, music, surprises and everything your heart wants to say.",
      primaryCta: "Create Your Letter",
      secondaryCta: "Explore Experiences",
      privacyNote:
        "Private sharing · Optional passcode · No recipient account required",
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
    spotlight: {
      eyebrow: "Interactive Letter Spotlight",
      title: "Feel how a letter unfolds before you write your own",
      subtitle:
        "Tap the wax seal below to unseal a sample keepsake, read the letter inside, and bloom a tucked-away rose.",
      skipLabel: "Open right away",
      resetLabel: "Seal envelope again",
      keepsakePrompt: "Tap the rose to bloom a tucked-in note",
      keepsakeNote:
        "Thank you for every quiet moment that made an ordinary week feel unforgettable.",
      createSimilarCta: "Create a similar experience",
      stepSealed: "Sealed sample keepsake",
      stepOpened: "Sample letter opened",
    },
    brandStory: {
      eyebrow: "Our Philosophy",
      title:
        "Text messages disappear in a scroll. A letter lets someone stay inside a feeling.",
      paragraphs: [
        "So much of what we want to say gets rushed into a quick text between errands. Some feelings deserve a little more space and a little more heart.",
        "EVERLETTER gives you a quiet, private place to write them down—with warm paper, soft watercolor flowers, and a wax seal waiting to be opened.",
      ],
      pullQuote:
        "Made for words worth keeping, rereading on quiet nights, and holding onto years from now.",
      signatureNote: "Thoughtful by design · Private by default",
    },
    beyondOrdinary: {
      eyebrow: "Inside Every Letter",
      title: "Everything that turns a note into a keepsake",
      subtitle:
        "Keep your letter classic and minimal, or layer in memories, music, timed delivery, and interactive surprises.",
      previewLink: "Browse all templates",
      items: [
        {
          id: "letter-designs-typography",
          roman: "01",
          title: "Beautiful letter designs & typography",
          description:
            "Choose warm ivory, blush rose, sage botanical, champagne parchment, or midnight dusk paper paired with editorial, handwritten, or typewriter type.",
          detail: "5 paper tones · 8 typefaces",
          ctaLabel: "Browse designs",
          href: "/templates",
        },
        {
          id: "envelopes-wax-seals",
          roman: "02",
          title: "Envelopes, wax seals & stationery",
          description:
            "Customize envelope liner patterns, botanical corner illustrations, borders, and wax seal crests that open gently in full screen.",
          detail: "Interactive arrival",
          ctaLabel: "Customize stationery",
          href: "/create",
        },
        {
          id: "photos-videos-voice",
          roman: "03",
          title: "Photos, videos & voice messages",
          description:
            "Attach favorite photos, short video clips, and voice notes stored privately and accessible only to authorized senders and recipients.",
          detail: "Private media storage",
          ctaLabel: "Add memories",
          href: "/create",
        },
        {
          id: "interactive-keepsakes",
          roman: "04",
          title: "Interactive keepsakes & hidden surprises",
          description:
            "Include tap-to-bloom watercolor roses, foil scratch cards, memory flip cards, clue trails, wrapped gifts, and reply questions.",
          detail: "7 keepsake elements",
          ctaLabel: "Try Blooming Love",
          href: "/create?preset=blooming-love",
        },
        {
          id: "music-atmosphere",
          roman: "05",
          title: "Music atmosphere via Spotify & YouTube",
          description:
            "Attach a meaningful Spotify track, playlist, or YouTube video so your chosen song waits right inside the opened letter.",
          detail: "Spotify & YouTube embeds",
          ctaLabel: "Compose with music",
          href: "/create",
        },
        {
          id: "scheduled-delivery",
          roman: "06",
          title: "Scheduled future delivery",
          description:
            "Pick an exact future date and time in your local timezone. Scheduled letters remain locked until delivery time arrives.",
          detail: "Timed reveals",
          ctaLabel: "Create a Time Capsule",
          href: "/create?preset=time-capsule",
        },
      ],
    },
    experiencesShowcase: {
      eyebrow: "Ready-Made Experiences",
      title: "Start with a curated keepsake, then make every word yours",
      subtitle:
        "Preview any ready-made experience as your recipient would see it, or open it straight inside the Writing Room.",
      exploreAll: "Explore All Templates",
      previewLabel: "Preview",
      useExperienceLabel: "Use This Experience",
      keepsakesLabel: (count: number) =>
        count === 1 ? "1 keepsake" : `${count} keepsakes`,
    },
    writingRoomShowcase: {
      eyebrow: "The 3D Writing Room",
      title: "Step inside a calm study overlooking four garden atmospheres",
      subtitle:
        "When you open the studio, compose on an interactive desk with movable wax stamps, envelopes, and fountain pens framed by your chosen window view—or switch to the guided 2D studio anytime.",
      ctaLabel: "Enter the Writing Room",
      atmospheres: [
        {
          id: "morning-garden",
          name: "Morning Garden",
          mood: "Sunlit ivory daylight",
          caption:
            "Soft morning light across blooming garden roses and warm linen stationery.",
        },
        {
          id: "rainy-afternoon",
          name: "Rainy Afternoon",
          mood: "Quiet overcast glow",
          caption:
            "Gentle rain outside the window paired with warm brass desk lamp light.",
        },
        {
          id: "sunset-garden",
          name: "Sunset Garden",
          mood: "Amber golden hour",
          caption:
            "Warm apricot twilight spilling over parchment paper and drifting petals.",
        },
        {
          id: "moonlit-garden",
          name: "Moonlit Garden",
          mood: "Calm midnight stillness",
          caption:
            "Deep indigo garden night lit softly by candlelight for late-night thoughts.",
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
      eyebrow: "Special Occasions",
      title: "Letters made for every moment worth keeping",
      subtitle:
        "Browse curated themes by occasion and filter directly in our Template Gallery.",
      exploreLabel: "Browse all templates",
    },
    howItWorks: {
      eyebrow: "How EVERLETTER Works",
      title: "Three simple steps from thought to keepsake",
      subtitle:
        "Unhurried for you to compose, effortless for your recipient to open.",
      steps: [
        {
          number: "01",
          title: "Choose an experience",
          description:
            "Select a ready-made design or start with a blank letter.",
        },
        {
          number: "02",
          title: "Make it yours",
          description:
            "Write your message, add memories, music, photos and interactive surprises.",
        },
        {
          number: "03",
          title: "Send it with feeling",
          description:
            "Share privately or schedule it for a future moment.",
        },
      ],
    },
    privacyTrust: {
      eyebrow: "Privacy & Trust",
      title: "Built for quiet, personal sharing—never public feeds",
      subtitle:
        "Your letters are meant for the person you wrote them for. Here is how EVERLETTER protects access to every keepsake.",
      items: [
        {
          id: "private-sharing",
          title: "Private letter sharing",
          description:
            "Each sent letter receives an unguessable private link and stays hidden from public discovery or feeds.",
        },
        {
          id: "optional-passcode",
          title: "Optional passcode protection",
          description:
            "Require an extra passcode before a recipient can unseal the envelope, verified server-side.",
        },
        {
          id: "scheduled-locks",
          title: "Scheduled visibility restrictions",
          description:
            "Letters scheduled for a future date stay sealed and inaccessible until their scheduled delivery time arrives.",
        },
        {
          id: "private-media",
          title: "Authorized private media access",
          description:
            "Uploaded photos, videos, and voice notes are stored in private buckets and served through short-lived authorized links.",
        },
        {
          id: "no-recipient-account",
          title: "No recipient account required",
          description:
            "Your recipient can open shared letters right away from their link without creating an account.",
        },
      ],
    },
    faq: {
      eyebrow: "Questions & Care",
      title: "Everything you might wonder before writing",
      subtitle:
        "Clear, honest answers grounded in how EVERLETTER works today.",
      items: [
        {
          id: "faq-recipient-account",
          question: "Does my recipient need an account?",
          answer:
            "No. Recipients can open a shared letter directly from the private link you send—no sign-up or login is required. If you set a passcode, they simply enter it to unseal the letter.",
        },
        {
          id: "faq-schedule",
          question: "Can I schedule a letter?",
          answer:
            "Yes. Signed-in senders can schedule delivery for a future date and time shown in their local timezone. Before that delivery moment, the letter contents and attachments stay inaccessible.",
        },
        {
          id: "faq-media",
          question: "Can I add photos, videos and voice messages?",
          answer:
            "Yes. When signed in, you can attach photos (JPEG, PNG, WebP), short videos (MP4, WebM), and voice recordings directly in the studio. Files are stored privately and loaded only for authorized senders and recipients.",
        },
        {
          id: "faq-passcode",
          question: "Can I protect a letter with a passcode?",
          answer:
            "Yes. You can add an optional passcode before sending. Recipients must enter the correct passcode on the sealed gate before the letter or its media are revealed.",
        },
        {
          id: "faq-music",
          question: "Can I use Spotify or YouTube music links?",
          answer:
            "Yes. You can paste a Spotify track, album, or playlist URL or a YouTube video URL to include an embedded music player inside your letter experience.",
        },
        {
          id: "faq-free",
          question: "Is EVERLETTER free?",
          answer:
            "Yes. Creating, customizing, scheduling, and privately sharing letters is free. Leaving a tip or appearing in the Garden of Appreciation is completely optional.",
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
      promise:
        "Private by design · Free core experience · English & Filipino",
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
        "Gumawa ng magandang digital na liham na puno ng alaala, musika, sorpresa, at lahat ng nais sabihin ng iyong puso.",
      primaryCta: "Create Your Letter",
      secondaryCta: "Explore Experiences",
      privacyNote:
        "Pribadong pagbabahagi · Opsyonal na passcode · Hindi kailangan ng account ng tatanggap",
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
    spotlight: {
      eyebrow: "Subukan ang Liham",
      title: "Damhin kung paano bumubukas ang isang liham bago ka magsulat",
      subtitle:
        "Pindutin ang wax seal sa ibaba para buksan ang halimbawang sulat at mamukadkad ang nakatagong rosas.",
      skipLabel: "Buksan agad",
      resetLabel: "Isara muli ang sobre",
      keepsakePrompt: "Pindutin ang rosas para makita ang tala",
      keepsakeNote:
        "Salamat sa bawat tahimik na sandali na nagpapagaan ng karaniwang linggo.",
      createSimilarCta: "Gumawa ng katulad na liham",
      stepSealed: "Nakasarang halimbawang liham",
      stepOpened: "Nabuksang halimbawang liham",
    },
    brandStory: {
      eyebrow: "Ang Aming Pilosopiya",
      title:
        "Mabilis mawala ang mga text. Ang isang liham ay nananatiling alaala.",
      paragraphs: [
        "Madalas nauuwi sa mabilisang chat ang mga bagay na pinakamahalaga sa atin. May mga damdaming kailangan ng mas payapang espasyo at mas maraming puso.",
        "Binibigyan ka ng EVERLETTER ng pribadong lugar para isulat ang mga ito—may mainit na papel, watercolor na rosas, at wax seal na naghihintay buksan.",
      ],
      pullQuote:
        "Ginawa para sa mga salitang nais ingatan, balikan sa tahimik na gabi, at pahalagahan kahit lumipas ang maraming taon.",
      signatureNote: "Maingat sa disenyo · Pribado ayon sa kalikasan",
    },
    beyondOrdinary: {
      eyebrow: "Sa Loob ng Bawat Liham",
      title: "Lahat ng nagpaparamdam na parang isang tunay na alaala",
      subtitle:
        "Panatilihing payak ang iyong sulat o magdagdag ng larawan, musika, nakatakdang paghahatid, at interaktibong sorpresa.",
      previewLink: "Tingnan ang lahat ng template",
      items: [
        {
          id: "letter-designs-typography",
          roman: "01",
          title: "Magagandang disenyo at tipo ng sulat",
          description:
            "Pumili ng warm ivory, blush rose, sage botanical, champagne parchment, o midnight dusk na papel kasama ang mga klasikong o sulat-kamay na font.",
          detail: "5 kulay ng papel · 8 font",
          ctaLabel: "Tingnan ang mga disenyo",
          href: "/templates",
        },
        {
          id: "envelopes-wax-seals",
          roman: "02",
          title: "Sobre, wax seal at stationery",
          description:
            "Iayon ang disenyo ng sobre, mga bulaklak sa sulok, at wax seal na dahan-dahang bumubukas sa buong screen.",
          detail: "Maingat na pagbubukas",
          ctaLabel: "Iayon ang stationery",
          href: "/create",
        },
        {
          id: "photos-videos-voice",
          roman: "03",
          title: "Mga larawan, video at mensaheng boses",
          description:
            "Maglakip ng paboritong larawan, maiikling video, at rekord ng boses na pribado lang para sa nagpadala at tatanggap.",
          detail: "Pribadong imbakan ng media",
          ctaLabel: "Magdagdag ng alaala",
          href: "/create",
        },
        {
          id: "interactive-keepsakes",
          roman: "04",
          title: "Mga interaktibong keepsake at sorpresa",
          description:
            "Magdagdag ng namumukadkad na rosas, scratch card, flip card, clue trail, regalo, at mga tanong na masasagot.",
          detail: "7 interaktibong elemento",
          ctaLabel: "Subukan ang Blooming Love",
          href: "/create?preset=blooming-love",
        },
        {
          id: "music-atmosphere",
          roman: "05",
          title: "Musikang hatid ng Spotify at YouTube",
          description:
            "Maglakip ng link mula sa Spotify o YouTube para tumugtog ang paborito ninyong awitin sa loob ng liham.",
          detail: "Spotify at YouTube",
          ctaLabel: "Magsulat na may musika",
          href: "/create",
        },
        {
          id: "scheduled-delivery",
          roman: "06",
          title: "Nakatakdang paghahatid sa hinaharap",
          description:
            "Pumili ng takdang petsa at oras ayon sa iyong timezone. Mananatiling sarado ang liham hanggang sa tamang oras.",
          detail: "Takdang pagbubukas",
          ctaLabel: "Gumawa ng Time Capsule",
          href: "/create?preset=time-capsule",
        },
      ],
    },
    experiencesShowcase: {
      eyebrow: "Handang Mga Karanasan",
      title: "Magsimula sa isang handang disenyo, saka gawing sa iyo",
      subtitle:
        "I-preview kung paano ito bubuksan ng tatanggap o buksan agad sa Writing Room.",
      exploreAll: "Explore All Templates",
      previewLabel: "I-preview",
      useExperienceLabel: "Gamitin Ito",
      keepsakesLabel: (count: number) =>
        count === 1 ? "1 keepsake" : `${count} na keepsake`,
    },
    writingRoomShowcase: {
      eyebrow: "Ang 3D Writing Room",
      title: "Magsulat sa isang payapang silid na may apat na tanawin sa hardin",
      subtitle:
        "Sa loob ng studio, maaari kang magsulat sa mesang may nagagalaw na wax stamp, sobre, at pluma—o lumipat sa gabay na 2D studio anumang oras.",
      ctaLabel: "Enter the Writing Room",
      atmospheres: [
        {
          id: "morning-garden",
          name: "Morning Garden",
          mood: "Liwanag ng umaga",
          caption:
            "Maaliwalas na sinag ng umaga sa hardin ng rosas at mainit na papel.",
        },
        {
          id: "rainy-afternoon",
          name: "Rainy Afternoon",
          mood: "Payapang ulan sa hapon",
          caption:
            "Marahang ulan sa labas ng bintana kasama ang mainit na ilaw sa mesa.",
        },
        {
          id: "sunset-garden",
          name: "Sunset Garden",
          mood: "Gintong takipsilim",
          caption:
            "Mainit na kulay kahel ng paglubog ng araw sa ibabaw ng parchment.",
        },
        {
          id: "moonlit-garden",
          name: "Moonlit Garden",
          mood: "Tahimik na gabi",
          caption:
            "Payapang gabing may liwanag ng buwan at kandila para sa taos-pusong sulat.",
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
        "Pumili ayon sa okasyon at mag-filter nang direkta sa Template Gallery.",
      exploreLabel: "Tingnan ang lahat ng template",
    },
    howItWorks: {
      eyebrow: "Paano Ito Gumagana",
      title: "Tatlong payapang hakbang mula damdamin hanggang alaala",
      subtitle: "Madali gamitin at hindi kailangan ng account ng tatanggap.",
      steps: [
        {
          number: "01",
          title: "Choose an experience",
          description:
            "Pumili ng handang disenyo o magsimula sa blangkong liham.",
        },
        {
          number: "02",
          title: "Make it yours",
          description:
            "Isulat ang mensahe at magdagdag ng alaala, musika, larawan, at interaktibong sorpresa.",
        },
        {
          number: "03",
          title: "Send it with feeling",
          description:
            "Ipadala nang pribado o itakda para sa espesyal na petsa sa hinaharap.",
        },
      ],
    },
    privacyTrust: {
      eyebrow: "Privacy at Tiwala",
      title: "Idinisenyo para sa pribadong pagbabahagi—hindi pampublikong feed",
      subtitle:
        "Ang bawat liham ay para lamang sa taong pinadalhan mo. Narito ang mga totoong pananggalang sa EVERLETTER.",
      items: [
        {
          id: "private-sharing",
          title: "Pribadong pagbabahagi ng liham",
          description:
            "Bawat ipinadalang liham ay may mahabang pribadong link at hindi nakalista sa pampublikong feed.",
        },
        {
          id: "optional-passcode",
          title: "Opsyonal na passcode",
          description:
            "Puwedeng magdagdag ng passcode na sinusuri sa server bago mabuksan ang liham.",
        },
        {
          id: "scheduled-locks",
          title: "Takdang oras bago mabuksan",
          description:
            "Ang mga liham na nakatakda sa hinaharap ay nananatiling nakasara hanggang dumating ang oras ng paghahatid.",
        },
        {
          id: "private-media",
          title: "Pribadong access sa mga larawan at boses",
          description:
            "Ang mga kalakip na larawan, video, at rekord ng boses ay nakatago sa pribadong storage at binubuksan lamang para sa awtorisadong link.",
        },
        {
          id: "no-recipient-account",
          title: "Hindi kailangan ng account ng tatanggap",
          description:
            "Mababasa agad ng pinadalhan ang liham mula sa link nang hindi gumagawa ng bagong account.",
        },
      ],
    },
    faq: {
      eyebrow: "Mga Tanong at Sagot",
      title: "Mga sagot bago ka magsimulang magsulat",
      subtitle: "Tapat at malinaw na gabay batay sa aktwal na kakayahan ng EVERLETTER.",
      items: [
        {
          id: "faq-recipient-account",
          question: "Does my recipient need an account?",
          answer:
            "Hindi. Mabubuksan ng tatanggap ang liham gamit ang pribadong link na ipinadala mo nang walang sign-up o login.",
        },
        {
          id: "faq-schedule",
          question: "Can I schedule a letter?",
          answer:
            "Oo. Ang mga naka-sign in na gumagawa ng liham ay puwedeng magtakda ng petsa at oras ng paghahatid ayon sa kanilang lokal na timezone.",
        },
        {
          id: "faq-media",
          question: "Can I add photos, videos and voice messages?",
          answer:
            "Oo. Puwedeng maglakip ng mga larawan (JPEG, PNG, WebP), maiikling video (MP4, WebM), at rekord ng boses kapag naka-sign in.",
        },
        {
          id: "faq-passcode",
          question: "Can I protect a letter with a passcode?",
          answer:
            "Oo. Puwede kang maglagay ng opsyonal na passcode na kailangang ilagay ng tatanggap bago mabuksan ang liham.",
        },
        {
          id: "faq-music",
          question: "Can I use Spotify or YouTube music links?",
          answer:
            "Oo. Mag-paste lang ng valid na link mula sa Spotify o YouTube para isama ang player sa loob ng liham.",
        },
        {
          id: "faq-free",
          question: "Is EVERLETTER free?",
          answer:
            "Oo. Libre ang pagsusulat, pag-aayos ng disenyo, pagtatakda ng petsa, at pribadong pagbabahagi ng mga liham.",
        },
      ],
    },
    finalCta: {
      eyebrow: "Simulan ang Iyong Liham",
      headline: "Some feelings deserve more than a message.",
      description:
        "Maglaan ng ilang tahimik na minuto para isulat ang mahalaga sa iyong puso.",
      primaryCta: "Create Your Letter",
      secondaryCta: "Tingnan ang Mga Template",
    },
    footer: {
      promise:
        "Pribado ayon sa disenyo · Libreng pangunahing karanasan · English & Filipino",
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
