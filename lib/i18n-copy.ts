import type { ExperienceTypography } from "@/lib/experiences/types";
import type { Locale } from "@/lib/i18n";

export interface StudioCopy {
  pageEyebrow: string;
  pageTitle: string;
  pageSubtitle: string;
  stepOf: (step: number, total: number) => string;
  optionalBadge: string;
  optionalShort: string;
  syncSaving: string;
  syncSaved: string;
  syncLocal: string;
  syncError: string;
  progressAria: string;
  stepsAria: string;
  guidanceLabel: (step: number, optional: boolean) => string;
  dismissLabel: string;
  dismissAria: (step: number) => string;
  writingHelpBtn: string;
  writingHelpAria: string;
  studioGuideTitle: string;
  closeGuideAria: string;
  helpBullets: [string, string];
  restoreHints: string;
  restoringDraft: string;
  draftLoadError: string;
  draftLocalFallback: string;
  stage1Label: string;
  stage1Heading: string;
  stage1Sub: string;
  stage1TipLabel: string;
  stage1TipText: string;
  selectedBadge: string;
  stage2Label: string;
  stage2Heading: string;
  stage2Sub: string;
  recipientNameLabel: string;
  recipientNamePlaceholder: string;
  salutationLabel: string;
  salutationPlaceholder: string;
  closingLabel: string;
  closingPlaceholder: string;
  signatureLabel: string;
  signaturePlaceholder: string;
  anonymousLabel: string;
  anonymousTooltipLabel: string;
  anonymousTooltipText: string;
  stage3Label: string;
  stage4Label: string;
  stage4Sub: string;
  charCount: (n: number) => string;
  yourLetterLabel: string;
  letterPlaceholder: string;
  promptsHeading: string;
  promptWarmOpeningLabel: string;
  promptWarmOpeningText: string;
  promptSampleSuffix: string;
  promptClosingLabel: string;
  promptClosingText: string;
  stage5Label: string;
  stage5Bar: string;
  skipToMoments: string;
  musicHintLabel: string;
  musicHintText: string;
  stage6Label: string;
  stage6Bar: string;
  skipToSend: string;
  backBtn: string;
  stage1FooterNote: string;
  previewBtn: string;
  skipBtn: string;
  continueBtn: string;
  anonymousSenderFallback: string;
  defaultSalutation: string;
  defaultBlankClosing: string;
  defaultInitialClosing: string;
  defaultSender: string;
  defaultBlankSender: string;
  signInToSendError: string;
  sendFailedError: string;
  networkSendError: string;
  startFreshBtn: string;
  startFreshConfirm: string;
  startFreshCancel: string;
  livePaperHeading: string;
  wordAndCharCount: (words: number, chars: number) => string;
  clearBodyBtn: string;
  restorePrevWriting: string;
  restorePrevBtn: string;
  invalidPresetNotice: string;
  invalidOccasionNotice: string;
  dismissNoticeBtn: string;
  mobilePreviewOpenBtn: string;
  mobilePreviewTitle: string;
  closeMobilePreviewAria: string;
  presets: {
    ariaLabel: string;
    eyebrow: string;
    title: string;
    pathsAria: string;
    readyMadeBtn: string;
    blankBtn: string;
    allFilter: string;
    activeBadge: string;
    previewExperienceBtn: string;
    keepsakesSummary: (count: number) => string;
    blankActiveTitle: string;
    blankActiveDesc: string;
  };
  templatesDrawer: {
    heading: string;
    placeholder: string;
    ariaName: string;
    saveBtn: string;
    emptyNameError: string;
    savedCloud: (name: string) => string;
    savedLocal: (name: string) => string;
    elementsCount: (n: number) => string;
    loadBtn: string;
    deleteAria: (name: string) => string;
  };
  theme: {
    heading: string;
    groupOverall: string;
    groupTypography: string;
    groupPaperDecor: string;
    groupEnvelopeSeal: string;
    groupMotion: string;
    customizedBadge: string;
    defaultBadge: string;
    paperFinish: string;
    accentColor: string;
    typography: string;
    background: string;
    illustrations: string;
    animation: string;
    restoreDefaults: string;
    modeAll: string;
    modeEnvelope: string;
    modeLetter: string;
    envelopeHeading: string;
    envelopeColor: string;
    envelopeTexture: string;
    envelopeBorder: string;
    envelopeBotanical: string;
    waxSealShape: string;
    waxSealColor: string;
    waxSealEmblem: string;
    waxSealText: string;
    waxSealTextPlaceholder: string;
    letterHeading: string;
    letterTexture: string;
    fontSize: string;
    fontWeight: string;
    inkColor: string;
    textAlign: string;
    lineSpacing: string;
    margins: string;
    letterBorder: string;
    cornerArt: string;
    flourish: string;
    signatureAlign: string;
    dateStyle: string;
    previewTabLetter: string;
    previewTabBack: string;
    previewTabFront: string;
    tapSealTestHint: string;
    papers: Record<
      "ivory" | "blush" | "cream-rose" | "parchment" | "sage" | "midnight",
      string
    >;
    accents: Record<"rose" | "champagne" | "sage" | "plum", string>;
    fonts: Record<ExperienceTypography, string>;
    backgrounds: Record<
      "watercolor-garden" | "starry-dusk" | "warm-parchment" | "botanical-mist",
      string
    >;
    illustrationLabels: Record<
      "roses" | "constellations" | "pressed-botanicals" | "wax-seal-minimal",
      string
    >;
    animations: Record<
      "cinematic-bloom" | "gentle-fade" | "starlight-drift" | "none",
      string
    >;
    envelopeColors: Record<
      "ivory" | "blush" | "champagne" | "parchment" | "sage" | "midnight",
      string
    >;
    envelopeTextures: Record<
      "smooth-vellum" | "linen-cotton" | "deckled-paper" | "silk-shimmer",
      string
    >;
    envelopeBorders: Record<
      "none" | "gold-hairline" | "double-filigree" | "pressed-frame",
      string
    >;
    envelopeBotanicals: Record<
      "watercolor-roses" | "pressed-leaves" | "constellation-sprig" | "none",
      string
    >;
    sealShapes: Record<
      "classic-round" | "scalloped-petal" | "square-signet" | "heart-medallion",
      string
    >;
    sealColors: Record<
      "blush" | "crimson" | "champagne" | "sage" | "plum" | "obsidian",
      string
    >;
    sealEmblems: Record<
      "heart" | "flower" | "monogram" | "custom" | "none",
      string
    >;
    letterTextures: Record<
      "smooth-vellum" | "cotton-rag" | "ruled-stationery" | "handmade-grain",
      string
    >;
    fontSizes: Record<"sm" | "md" | "lg", string>;
    fontWeights: Record<"normal" | "medium" | "semibold", string>;
    inkColors: Record<"auto" | "espresso" | "rosewood" | "slate" | "ivory", string>;
    alignments: Record<"left" | "center" | "right", string>;
    lineSpacings: Record<"compact" | "relaxed" | "airy", string>;
    marginSizes: Record<"cozy" | "balanced" | "generous", string>;
    letterBorders: Record<
      "none" | "hairline-gold" | "double-atelier" | "botanical-rule",
      string
    >;
    cornerArts: Record<"none" | "roses" | "leaves" | "stars" | "hearts", string>;
    flourishes: Record<
      "none" | "botanical-sprig" | "tiny-hearts" | "gold-flourish",
      string
    >;
    dateStyles: Record<"minimal" | "italic-serif" | "gold-accent", string>;
  };
  media: {
    heading: string;
    recordVoice: string;
    stopRecording: string;
    kindAria: string;
    kindPhoto: string;
    kindVideo: string;
    kindAudio: string;
    urlAria: string;
    captionAria: string;
    captionPlaceholder: string;
    playbackNote: string;
    addMediaBtn: string;
    invalidUrlError: string;
    micUnavailableError: string;
    micDeclinedError: string;
    recordedCaption: string;
    recordedCaptionClean: string;
    uploadFileBtn: string;
    uploadPhotoBtn: string;
    uploadVideoBtn: string;
    uploadAudioBtn: string;
    supportedFormatsHint: string;
    uploadingStatus: (percent: number) => string;
    voiceUploadingStatus: string;
    uploadFailedError: string;
    signInToUploadNote: string;
    retryUploadBtn: string;
    cancelUploadBtn: string;
    replaceMediaBtn: string;
    replaceMediaAria: (label: string) => string;
    externalLinkToggle: string;
    privateUploadBadge: string;
    pendingUploadBadge: string;
    fileTooLargeError: (limitMb: number) => string;
    unsupportedFileError: string;
    maxCountError: (max: number) => string;
    deleteMediaAria: (label: string) => string;
    editCaptionAria: (label: string) => string;
    storageSummaryNote: string;
  };
  music: {
    addMusicOptional: string;
    heading: string;
    change: string;
    remove: string;
    placeholder: string;
    hint: string;
    detected: (label: string) => string;
    cancel: string;
  };
  suggestions: {
    ariaLabel: string;
    heading: (occasion: string) => string;
    subtitle: string;
    addedAnother: string;
    addToLetter: string;
  };
  elementsBuilder: {
    heading: string;
    subtitle: string;
    emptyState: string;
    categories: {
      notes: string;
      reveals: string;
      gifts: string;
    };
    recipientDoesPrefix: string;
    categoryDescriptions: Record<
      | "interactive_message"
      | "question"
      | "scratch_card"
      | "flip_card"
      | "blooming_flower"
      | "gift"
      | "treasure_hunt",
      string
    >;
    palette: Record<
      | "interactive_message"
      | "question"
      | "scratch_card"
      | "flip_card"
      | "blooming_flower"
      | "gift"
      | "treasure_hunt",
      string
    >;
    cardTitle: string;
    buttonLabel: string;
    hiddenMessage: string;
    questionPrompt: string;
    answerChoices: string;
    allowCustomReply: string;
    foilPrompt: string;
    hiddenScratchReveal: string;
    cardFrontLabel: string;
    backMessage: string;
    bloomButtonLabel: string;
    noteInsidePetals: string;
    roseColorLabel: string;
    customColorLabel: string;
    roseColors: Record<
      "blush-pink" | "ivory" | "deep-red" | "champagne" | "plum-rose" | "custom",
      string
    >;
    bloomDurationLabel: string;
    dedicationLabel: string;
    dedicationPlaceholder: string;
    closingSignatureLabel: string;
    closingSignaturePlaceholder: string;
    secondMessageLabel: string;
    secondMessagePlaceholder: string;
    interactionModeLabel: string;
    modeTap: string;
    modeHold: string;
    placementLabel: string;
    placementBeforeLetter: string;
    placementInsideLetter: string;
    soundEffectLabel: string;
    soundNone: string;
    soundChime: string;
    soundHarp: string;
    showDewDropsLabel: string;
    previewRoseBtn: string;
    hidePreviewRoseBtn: string;
    unwrapButtonLabel: string;
    giftMessage: string;
    optionalGiftLink: string;
    clueHintPlaceholder: string;
    clueAnswerPlaceholder: string;
    finalTreasureReward: string;
    addClueBtn: string;
    removeClueAria: (idx: number) => string;
    moveUpAria: (title: string) => string;
    moveDownAria: (title: string) => string;
    duplicateAria: (title: string) => string;
    deleteAria: (title: string) => string;
  };
  insights: {
    heading: string;
    onDesc: string;
    offDesc: string;
    toggleLabel: string;
    capturedActivity: (n: number) => string;
    clearBtn: string;
    emptyPreview: string;
  };
  sendStep: {
    reviewEyebrow: string;
    reviewTitle: string;
    reviewDesc: string;
    launchPreview: string;
    editDetails: string;
    editText: string;
    editMedia: string;
    editMoments: string;
    deliveryEyebrow: string;
    deliveryTitle: string;
    passcodeLabel: string;
    passcodeHintLabel: string;
    passcodeHintText: string;
    passcodeSetNotice: string;
    removePasscode: string;
    replacePasscodePlaceholder: string;
    blankPasscodePlaceholder: string;
    hidePasscode: string;
    showPasscode: string;
    timingLabel: string;
    timingHintLabel: string;
    timingHintText: string;
    openAfterLabel: string;
    expireAfterLabel: string;
    clearDates: string;
    timezoneIndicator: (tz: string) => string;
    utcEquivalentLabel: (utc: string) => string;
    recipientEmailLabel: string;
    recipientEmailPlaceholder: string;
    recipientEmailHint: string;
    notifyRecipientDeliveryTitle: string;
    notifyRecipientDeliveryDesc: string;
    notifySenderDeliveryTitle: string;
    notifySenderDeliveryDesc: string;
    notifyFailureTitle: string;
    notifyFailureDesc: string;
    notifyOpenEmailHint: string;
    readNotifyTitle: string;
    readNotifyDesc: string;
    allowDownloadsTitle: string;
    allowDownloadsDesc: string;
    checkItemsBeforeSending: string;
    signInToSendBtn: string;
    createFreeAccountBtn: string;
    sealedReadyEyebrow: string;
    sealedReadyTitle: string;
    sealedReadyDesc: (name: string) => string;
    scheduledEyebrow: string;
    scheduledTitle: string;
    scheduledDesc: (name: string, when: string) => string;
    editingScheduledBanner: (when: string) => string;
    alreadyDeliveredBanner: string;
    linkCopied: string;
    copyLink: string;
    openLetter: string;
    shareNativeBtn: string;
    fixNowBtn: string;
    viewInMemories: string;
    confirmRegionAria: string;
    confirmHeading: string;
    confirmScheduleHeading: string;
    occasionField: string;
    recipientField: string;
    fromField: string;
    anonymousValue: string;
    extrasField: string;
    extrasSummary: (elements: number, media: number, musicLabel: string | null) => string;
    noMusic: string;
    sealingBtn: string;
    confirmSendBtn: string;
    confirmScheduleBtn: string;
    cancelBtn: string;
    confirmNote: string;
    sealAndSendBtn: string;
    sealAndScheduleBtn: string;
    previewLabel: (occasion: string) => string;
    unsealPreview: string;
    previewEnvelope: string;
    privateLetterAwaits: (name: string) => string;
    tapWaxToOpen: string;
    fallbackBody: string;
    videoMemory: string;
    voiceRecording: string;
    summaryChecklistTitle: string;
    statusLabel: string;
    passcodeSummarySet: string;
    passcodeSummaryNew: string;
    passcodeSummaryNone: string;
    timingImmediate: string;
    timingScheduled: string;
    privacyTracked: string;
    privacyPrivate: string;
    downloadsAllowed: string;
    downloadsBlocked: string;
  };
  writingRoom: {
    enter3DRoom: string;
    switchTo2D: string;
    roomAria: string;
    backToDesk: string;
    exitStudio: string;
    saveNow: string;
    undo: string;
    redo: string;
    preview: string;
    send: string;
    momentsAndDelivery: string;
    hideHud: string;
    showHud: string;
    writeMode: string;
    designMode: string;
    decorationsTitle: string;
    decorationsHint: string;
    dragOntoLetterHint: string;
    dropCornersZone: string;
    dropFlourishZone: string;
    dropBorderZone: string;
    appliedNote: string;
    rotateLeft: string;
    rotateRight: string;
    resetDeskLayout: string;
    flipEnvelope: string;
    openFlap: string;
    closeFlap: string;
    fallbackBanner: string;
    tapHint: string;
    environments: Record<
      "morning-garden" | "rainy-afternoon" | "sunset-garden" | "moonlit-garden",
      string
    >;
    cameras: Record<"room" | "desk" | "envelope" | "letter" | "design", string>;
    objects: Record<
      "letter" | "envelope" | "pen" | "wax-stamp" | "ribbon" | "postal-stamp",
      string
    >;
    decorationLabels: Record<string, string>;
  };
}

export interface PreviewCopy {
  dialogAria: string;
  interactivePreview: string;
  sceneOfTotal: (scene: number, total: number, label: string) => string;
  replay: string;
  backToEdit: string;
  exitPreview: string;
  progressAria: string;
  simNotice: string;
  introTitleFallback: (recipient: string) => string;
  introFallbackDefault: string;
  introSubtitle: (occasion: string) => string;
  beginPreview: string;
  tapEnvelopeAria: string;
  envelopeAddressed: (recipient: string) => string;
  tapSealOrContinue: string;
  sealDissolved: string;
  letterRising: string;
  simElementsEyebrow: string;
  simElementsTitle: string;
  testedCount: (tested: number, total: number) => string;
  noElementsTitle: string;
  noElementsDesc: string;
  addElementsInEditor: string;
  simMediaEyebrow: string;
  simMediaTitle: string;
  noMediaTitle: string;
  noMediaDesc: string;
  returnToEditor: string;
  photoGallery: (count: number) => string;
  photoLoadFailed: string;
  viewPhotoAria: (caption?: string) => string;
  inspectPhotoAria: string;
  closePhotoAria: string;
  photoPreviewTitle: string;
  endOfPreview: string;
  closingSummary: (recipient: string, elements: number, mediaCount: number) => string;
  readyDefault: string;
  replayBeginning: string;
  previousScene: string;
  sceneFootLabel: (label: string, scene: number, total: number) => string;
  openSeal: string;
  unfoldLetter: string;
  finishPreview: string;
  continueBtn: string;
  scenes: Array<{
    index: number;
    id: string;
    label: string;
    announcement: string;
  }>;
}

export interface RecipientCopy {
  regionAria: string;
  skipOpening: string;
  closeLetterAria: string;
  closeBtn: string;
  keepsakeAwaits: string;
  forRecipient: (name: string) => string;
  breakSealAria: string;
  tapSealPrompt: string;
  unsealingPrompt: string;
  unfoldingPrompt: string;
  replayOpening: string;
  returnBtn: string;
  unavailableTitle: string;
  homeBtn: string;
  beforeLetterEyebrow: string;
  beforeLetterTitle: string;
  beforeLetterSubtitle: string;
  openLetterEnvelopeBtn: string;
  keepsakesHeading: string;
  foldNote: string;
  writeReplyPlaceholder: string;
  sendReply: string;
  previewReply: (choice: string) => string;
  savedResponse: (choice: string) => string;
  revealed: string;
  scratchCard: string;
  resetFoil: string;
  tapOrRubFoil: string;
  tapToFlipBack: string;
  tapToTurnCard: string;
  bloomed: string;
  bloomHint: string;
  holdToBloomHint: string;
  bloomingStatus: string;
  replayBloom: string;
  tapAgainSecondNote: string;
  secondNoteRevealed: string;
  unwrappedGift: string;
  rewrapRibbon: string;
  openGiftLink: string;
  giftPendingHint: string;
  treasureProgress: (unlocked: number, total: number) => string;
  clueUnlocked: (idx: number) => string;
  clueAnswerPrefix: string;
  clueOfTotal: (idx: number, total: number) => string;
  yourAnswerPlaceholder: string;
  checkAnswerBtn: string;
  revealClueBtn: string;
  emptyGuessFeedback: string;
  wrongGuessFeedback: string;
  treasureUnlocked: string;
  soundtrackAria: string;
  soundtrackHeader: (label: string) => string;
  playingYoutube: string;
  readyToPlay: string;
  embeddedSpotify: string;
  playBtn: string;
  pauseBtn: string;
  playMusicAria: string;
  pauseMusicAria: string;
  muteMusicAria: string;
  unmuteMusicAria: string;
  musicVolumeAria: string;
  openInPlatform: (platform: string) => string;
  spotifyNote: string;
  youtubeNote: string;
  spotifyPreOpeningPrompt: string;
  answerForClueAria: (idx: number) => string;
  yourReplyForAria: (title: string) => string;
  videoMemory: string;
  voiceRecording: string;
  photoGalleryHeading: (count: number) => string;
  tapPhotoToExpand: string;
  viewPhotoAria: (caption?: string) => string;
  photoLightboxAria: string;
  closePhotoAria: string;
  prevPhotoAria: string;
  nextPhotoAria: string;
  downloadMediaBtn: string;
  downloadMediaAria: (label: string) => string;
  downloadsDisabledNote: string;
}

export function getStudioCopy(locale: Locale): StudioCopy {
  if (locale === "fil") {
    return {
      pageEyebrow: "EVERLETTER Studio",
      pageTitle: "Gumawa ng liham",
      pageSubtitle:
        "Pumili ng okasyon, isulat ang iyong mensahe, at i-preview bago ipadala.",
      stepOf: (step, total) => `Hakbang ${step} ng ${total}`,
      optionalBadge: "Opsyonal",
      optionalShort: "Ops.",
      syncSaving: "Sine-save...",
      syncSaved: "Na-save sa account",
      syncLocal: "Na-save sa device",
      syncError: "Lokal na draft",
      progressAria: "Progreso ng paggawa ng liham",
      stepsAria: "Mga hakbang sa paggawa ng liham",
      guidanceLabel: (step, optional) =>
        `Gabay · Hakbang ${step}${optional ? " (Opsyonal)" : ""}`,
      dismissLabel: "Itago",
      dismissAria: (step) => `Itago ang gabay para sa hakbang ${step}`,
      writingHelpBtn: "Tulong sa Pagsulat",
      writingHelpAria: "Kailangan ng tulong sa pagsulat?",
      studioGuideTitle: "Gabay sa Studio",
      closeGuideAria: "Isara ang gabay sa studio",
      helpBullets: [
        "Awtomatikong sine-save ang iyong draft habang nagsusulat.",
        "Opsyonal ang Hakbang 5 at 6—maaaring laktawan anumang oras.",
      ],
      restoreHints: "Ipakita muli ang mga gabay",
      restoringDraft: "Ibinabalik ang na-save na draft...",
      draftLoadError:
        "Hindi ma-load ang draft—mag-sign in o magsimula ng bagong liham.",
      draftLocalFallback:
        "Hindi maabot ang cloud drafts ngayon. Gamit ang lokal na draft.",
      stage1Label: "Okasyon",
      stage1Heading: "Piliin ang sandaling sinusulatan mo.",
      stage1Sub: "Pumili ng okasyon para sa liham. Maaari mo itong palitan anumang oras.",
      stage1TipLabel: "Ano ang binabago nito?",
      stage1TipText:
        "Nagmumungkahi ito ng angkop na simula at ideya, pero ikaw pa rin ang bahala sa bawat detalye.",
      selectedBadge: "Napili",
      stage2Label: "Tatanggap at Nagpadala",
      stage2Heading: "Para kanino ito, at paano mo pipirmahan?",
      stage2Sub: "Ilagay ang pangalan o palayaw ng tatanggap at ang iyong lagda.",
      recipientNameLabel: "Pangalan o Palayaw ng Tatanggap",
      recipientNamePlaceholder: "hal. Elena, Alex, Sam",
      salutationLabel: "Bati sa Simula",
      salutationPlaceholder: "Mahal kong Elena,",
      closingLabel: "Pangwakas na Linya",
      closingPlaceholder: "Buong pusong nagmamahal,",
      signatureLabel: "Iyong Lagda",
      signaturePlaceholder: "Laging sa iyo, Julian",
      anonymousLabel: "Ipadala nang hindi nagpapakilala",
      anonymousTooltipLabel: "Tala sa privacy",
      anonymousTooltipText:
        "Nananatiling naka-save sa iyong Aking mga Alaala ang anonymous na liham.",
      stage3Label: "Yugto 3: Pagpili ng Karanasan",
      stage4Label: "Isulat ang Liham",
      stage4Sub: "Magsulat ayon sa iyong bilis. Awtomatikong lumalabas ang bawat pagbabago.",
      charCount: (n) => `${n} karakter`,
      yourLetterLabel: "Iyong Liham",
      letterPlaceholder: "Magsulat mula sa puso—kahit ilang tapat na pangungusap...",
      promptsHeading: "Kailangan ng inspirasyon? Pindutin para idagdag",
      promptWarmOpeningLabel: "Magiliw na simula",
      promptWarmOpeningText:
        "Nais ko lang huminto sandali ngayon at mag-iwan ng sulat na puwede mong balikan kapag kailangan mo ng paalala kung gaano ka kahalaga.",
      promptSampleSuffix: "halimbawa",
      promptClosingLabel: "Pangwakas na kaisipan",
      promptClosingText:
        "Kahit gaano kaabala ang mga araw, salamat sa pagiging pahinga at saya ko.",
      stage5Label: "Yugto 5: Personalisasyon at Media",
      stage5Bar: "Opsyonal: iayon ang kulay ng papel, font, larawan, boses, o musika.",
      skipToMoments: "Laktawan sa Mga Sandali",
      musicHintLabel: "Kailan tumutugtog ang musika?",
      musicHintText:
        "Tumutugtog bilang background music bago at habang binubuksan ang liham (pindutin kung kailangan ng browser ng tap).",
      stage6Label: "Yugto 6: Mga Interaktibong Sandali",
      stage6Bar: "Opsyonal: magdagdag ng mga keepsake o dumiretso na sa preview.",
      skipToSend: "Laktawan sa Preview at Ipadala",
      backBtn: "Bumalik",
      stage1FooterNote: "Hakbang 1 ng 7 · Huwag magmadali",
      previewBtn: "I-preview",
      skipBtn: "Laktawan",
      continueBtn: "Magpatuloy",
      anonymousSenderFallback: "Isang taong nagmamalasakit",
      defaultSalutation: "Kumusta,",
      defaultBlankClosing: "Nagmamahal,",
      defaultInitialClosing: "Buong pusong nagmamahal,",
      defaultSender: "Laging sa iyo",
      defaultBlankSender: "Ang iyong kaibigan",
      signInToSendError:
        "Mag-sign in para iselyo at kunin ang iyong pribadong link. Ligtas na naka-save ang draft sa browser.",
      sendFailedError: "Hindi maiselyo ang liham ngayon. Pakisubukan muli.",
      networkSendError:
        "Nagkaroon ng problema sa koneksyon. Nananatiling naka-save ang draft.",
      startFreshBtn: "Bagong liham",
      startFreshConfirm: "Burahin ang draft?",
      startFreshCancel: "Itabi",
      livePaperHeading: "Live na hitsura",
      wordAndCharCount: (words, chars) =>
        `${words} salita · ${chars} karakter`,
      clearBodyBtn: "I-clear",
      restorePrevWriting: "Nailapat ang preset. Gusto mo bang ibalik ang nauna mong isinulat?",
      restorePrevBtn: "Ibalik ang sulat ko",
      invalidPresetNotice:
        "Hindi nahanap ang hiniling na preset. Nagsimula sa default na karanasan—maaari kang pumili muli anumang oras.",
      invalidOccasionNotice:
        "Hindi nahanap ang hiniling na okasyon. Nakatakda sa unang okasyon—maaari mong palitan anumang oras.",
      dismissNoticeBtn: "Isara",
      mobilePreviewOpenBtn: "I-preview ang Papel",
      mobilePreviewTitle: "Live na Preview ng Liham",
      closeMobilePreviewAria: "Isara ang live na preview ng liham",
      presets: {
        ariaLabel: "Paraan ng paggawa at mga handang karanasan",
        eyebrow: "Pumili ng simula",
        title: "Handang karanasan o blangkong liham",
        pathsAria: "Mga paraan ng paggawa",
        readyMadeBtn: "Mga Handang Karanasan",
        blankBtn: "Magsimula sa Blangkong Liham",
        allFilter: "Lahat",
        activeBadge: "Aktibo",
        previewExperienceBtn: "Silipin",
        keepsakesSummary: (count) => `${count} interaktibong sandali · Nae-edit`,
        blankActiveTitle: "Aktibo ang blangkong liham",
        blankActiveDesc:
          "Magsimula sa malinis na papel at magdagdag lamang ng disenyong gusto mo.",
      },
      templatesDrawer: {
        heading: "Mga Pribadong Template",
        placeholder: "Pangalan ng template (hal. Liham ng Linggo)",
        ariaName: "Pangalan ng template",
        saveBtn: "I-save bilang personal na template",
        emptyNameError: "Maglagay ng pangalan bago i-save ang template.",
        savedCloud: (name) => `Na-save ang "${name}" sa iyong mga template.`,
        savedLocal: (name) =>
          `Na-save ang "${name}" sa browser na ito.`,
        elementsCount: (n) => `${n} interaktibong elemento`,
        loadBtn: "Buksan",
        deleteAria: (name) => `Burahin ang template ${name}`,
      },
      theme: {
        heading: "Disenyo at Tema",
        groupOverall: "Pangkalahatang Estilo",
        groupTypography: "Tipograpiya at Sulat",
        groupPaperDecor: "Papel at Palamuti",
        groupEnvelopeSeal: "Sobre at Wax Seal",
        groupMotion: "Galaw at Kapaligiran",
        customizedBadge: "Binago",
        defaultBadge: "Default",
        paperFinish: "Papel",
        accentColor: "Kulay",
        typography: "Sulat",
        background: "Background",
        illustrations: "Ilustrasyon",
        animation: "Animasyon",
        restoreDefaults: "Ibalik ang default",
        modeAll: "Lahat",
        modeEnvelope: "Sobre",
        modeLetter: "Papel ng Liham",
        envelopeHeading: "Sobre at Wax Seal",
        envelopeColor: "Kulay ng Sobre",
        envelopeTexture: "Tekstura ng Sobre",
        envelopeBorder: "Hangganan",
        envelopeBotanical: "Detalye ng Halaman",
        waxSealShape: "Hugis ng Selyo",
        waxSealColor: "Kulay ng Wax",
        waxSealEmblem: "Simbolo",
        waxSealText: "Inisyal / Teksto",
        waxSealTextPlaceholder: "hal. E&J",
        letterHeading: "Papel at Ayos ng Liham",
        letterTexture: "Tekstura ng Papel",
        fontSize: "Laki ng Sulat",
        fontWeight: "Kapal",
        inkColor: "Kulay ng Tinta",
        textAlign: "Pagkakahanay",
        lineSpacing: "Agwat ng Linya",
        margins: "Margin",
        letterBorder: "Hangganan",
        cornerArt: "Sining sa Sulok",
        flourish: "Palamuti",
        signatureAlign: "Lagda",
        dateStyle: "Estilo ng Petsa",
        previewTabLetter: "Liham",
        previewTabBack: "Likod ng Sobre",
        previewTabFront: "Harap ng Sobre",
        tapSealTestHint: "Pindutin ang selyo para subukan",
        papers: {
          ivory: "Warm Ivory",
          blush: "Blush Veil",
          "cream-rose": "Cream Rose",
          parchment: "Parchment",
          sage: "Soft Sage",
          midnight: "Midnight Ink",
        },
        accents: {
          rose: "Deep Rose",
          champagne: "Champagne",
          sage: "Garden Sage",
          plum: "Velvet Plum",
        },
        fonts: {
          serif: "Klasikong Serif",
          editorial: "Editoryal",
          sans: "Modernong Malinis",
          literary: "Pampanitikang Libro",
          script: "Kaligrapiya",
          handwritten: "Sulat-Kamay",
          typewriter: "Antigong Makinilya",
          poetic: "Malambot na Botanikal",
        },
        backgrounds: {
          "watercolor-garden": "Hardin ng Watercolor",
          "starry-dusk": "Gabing Mabituin",
          "warm-parchment": "Mainit na Parchment",
          "botanical-mist": "Halamang Hamog",
        },
        illustrationLabels: {
          roses: "Watercolor na Rosas",
          constellations: "Mga Konstelasyon",
          "pressed-botanicals": "Pinatuyong Halaman",
          "wax-seal-minimal": "Simpleng Wax Seal",
        },
        animations: {
          "cinematic-bloom": "Pamumukadkad",
          "gentle-fade": "Marahang Paglitaw",
          "starlight-drift": "Liwanag ng Bituin",
          none: "Walang Galaw",
        },
        envelopeColors: {
          ivory: "Warm Ivory",
          blush: "Blush Pink",
          champagne: "Champagne",
          parchment: "Parchment",
          sage: "Garden Sage",
          midnight: "Midnight",
        },
        envelopeTextures: {
          "linen-cotton": "Cotton Linen",
          "smooth-vellum": "Smooth Vellum",
          "deckled-paper": "Handmade Grain",
          "silk-shimmer": "Silk Sheen",
        },
        envelopeBorders: {
          "gold-hairline": "Gold Line",
          "double-filigree": "Double Frame",
          "pressed-frame": "Pressed Stitch",
          none: "Wala",
        },
        envelopeBotanicals: {
          "watercolor-roses": "Watercolor Roses",
          "pressed-leaves": "Pressed Leaves",
          "constellation-sprig": "Starry Sprig",
          none: "Malinis",
        },
        sealShapes: {
          "classic-round": "Classic Round",
          "scalloped-petal": "Petal Edge",
          "square-signet": "Signet Square",
          "heart-medallion": "Heart Wax",
        },
        sealColors: {
          blush: "Muted Blush",
          crimson: "Deep Crimson",
          champagne: "Champagne Gold",
          sage: "Garden Sage",
          plum: "Velvet Plum",
          obsidian: "Dark Obsidian",
        },
        sealEmblems: {
          heart: "Puso",
          flower: "Bulaklak",
          monogram: "Inisyal",
          custom: "Custom",
          none: "Wala",
        },
        letterTextures: {
          "cotton-rag": "Cotton Rag",
          "smooth-vellum": "Smooth Vellum",
          "ruled-stationery": "Lined Paper",
          "handmade-grain": "Artisan Grain",
        },
        fontSizes: {
          sm: "Compact",
          md: "Balanced",
          lg: "Malaki",
        },
        fontWeights: {
          normal: "Regular",
          medium: "Medium",
          semibold: "Rich",
        },
        inkColors: {
          auto: "Match Theme",
          espresso: "Espresso",
          rosewood: "Rosewood",
          slate: "Slate",
          ivory: "Soft Chalk",
        },
        alignments: {
          left: "Kaliwa",
          center: "Gitna",
          right: "Kanan",
        },
        lineSpacings: {
          compact: "Siksik",
          relaxed: "Komportable",
          airy: "Maluwag",
        },
        marginSizes: {
          cozy: "Makitid",
          balanced: "Sakto",
          generous: "Malapad",
        },
        letterBorders: {
          "hairline-gold": "Gold Rule",
          "double-atelier": "Double Frame",
          "botanical-rule": "Pressed Stitch",
          none: "Wala",
        },
        cornerArts: {
          roses: "Rosas",
          leaves: "Dahon",
          stars: "Bituin",
          hearts: "Puso",
          none: "Wala",
        },
        flourishes: {
          "botanical-sprig": "Botanical",
          "tiny-hearts": "Hearts",
          "gold-flourish": "Gold Star",
          none: "Wala",
        },
        dateStyles: {
          minimal: "Malinis",
          "italic-serif": "Italic Serif",
          "gold-accent": "Gold",
        },
      },
      media: {
        heading: "Mga Larawan, Video at Boses (Opsyonal)",
        recordVoice: "Mag-record ng boses",
        stopRecording: "Itigil ang pag-record",
        kindAria: "Uri ng media",
        kindPhoto: "Larawan",
        kindVideo: "Video",
        kindAudio: "Audio",
        urlAria: "HTTPS URL ng media",
        captionAria: "Caption ng media",
        captionPlaceholder: "Caption (opsyonal)",
        playbackNote: "Tanging ang tatanggap ang makapagpapatugtog ng media.",
        addMediaBtn: "Idagdag ang media",
        invalidUrlError: "Maglagay ng wastong HTTPS URL ng media.",
        micUnavailableError:
          "Hindi available ang mikropono dito. Maaari kang mag-upload ng audio file.",
        micDeclinedError:
          "Walang access sa mikropono. Maaari kang mag-upload ng audio file.",
        recordedCaption: "Rekord ng boses (preview)",
        recordedCaptionClean: "Rekord ng boses",
        uploadFileBtn: "Mag-upload mula sa device",
        uploadPhotoBtn: "Mag-upload ng Larawan",
        uploadVideoBtn: "Mag-upload ng Video",
        uploadAudioBtn: "Mag-upload ng Audio",
        supportedFormatsHint:
          "Larawan: JPG, PNG, WebP (hanggang 5 MB) · Video: MP4, WebM (hanggang 20 MB) · Boses/Audio: WebM, OGG, MP4, MP3, WAV (hanggang 5 MB)",
        uploadingStatus: (percent) => `Ina-upload... ${percent}%`,
        voiceUploadingStatus: "Ina-upload ang rekord ng boses...",
        uploadFailedError:
          "Nabigo ang pag-upload. Suriin ang koneksyon at subukan muli.",
        signInToUploadNote:
          "Mag-sign in upang ligtas na ma-save ang mga in-upload na larawan, video, o boses sa iyong pribadong liham.",
        retryUploadBtn: "Subukan muli",
        cancelUploadBtn: "Kanselahin",
        replaceMediaBtn: "Palitan",
        replaceMediaAria: (label) => `Palitan ang ${label}`,
        externalLinkToggle: "O maglagay ng HTTPS link (opsyonal)",
        privateUploadBadge: "Pribado",
        pendingUploadBadge: "Hindi pa na-upload",
        fileTooLargeError: (limitMb) =>
          `Lumampas ang file sa limitasyong ${limitMb} MB.`,
        unsupportedFileError:
          "Hindi sinusuportahang uri ng file. Pumili ng wastong JPG, PNG, WebP, MP4, WebM, OGG, M4A, MP3, o WAV.",
        maxCountError: (max) =>
          `Hanggang ${max} media attachment lamang ang puwede sa isang liham.`,
        deleteMediaAria: (label) => `Burahin ang ${label}`,
        editCaptionAria: (label) => `Caption para sa ${label}`,
        storageSummaryNote:
          "Sine-save ang mga in-upload na larawan, video, at boses nang pribado sa account kapag naka-sign in. Gumagana ang HTTPS links nang hindi nag-a-upload ng file.",
      },
      music: {
        addMusicOptional: "Magdagdag ng Musika (Opsyonal)",
        heading: "Musika (Spotify o YouTube)",
        change: "Palitan",
        remove: "Alisin",
        placeholder: "https://open.spotify.com/track/... o https://youtu.be/...",
        hint: "Sinusuportahan ang Spotify tracks/playlists o YouTube links.",
        detected: (label) => `Natukoy: ${label}`,
        cancel: "Kanselahin",
      },
      suggestions: {
        ariaLabel: "Mga iminungkahing interaktibong sandali",
        heading: (occasion) => `Mga Mungkahi para sa ${occasion}`,
        subtitle: "Pindutin para idagdag sa iyong liham.",
        addedAnother: "Naidagdag (magdagdag pa)",
        addToLetter: "Idagdag sa liham",
      },
      elementsBuilder: {
        heading: "Mga Interaktibong Elemento (Opsyonal)",
        subtitle: "Magdagdag, mag-edit, o mag-ayos ng mga keepsake.",
        emptyState:
          "Wala pang interaktibong elemento. Maganda pa rin ang liham kahit walang dagdag.",
        categories: {
          notes: "Mga Tala at Tanong",
          reveals: "Pagbubukas at Bulaklak",
          gifts: "Regalo at Pakikipagsapalaran",
        },
        recipientDoesPrefix: "Gagawin ng tatanggap:",
        categoryDescriptions: {
          interactive_message:
            "Isang nakatuping lihim na tala na bubuksan ng tatanggap sa pagpindot.",
          question:
            "Magtanong na may mga pagpipilian o espasyo para sa sariling sagot.",
          scratch_card:
            "Kukuskusin o pipindutin ng tatanggap ang gintong foil para makita ang mensahe.",
          flip_card:
            "Babalingin ng tatanggap ang card mula harap papuntang nakatagong mensahe sa likod.",
          blooming_flower:
            "Pipindutin o hahawakan ng tatanggap ang rosas para mamukadkad ang talulot at tala.",
          gift:
            "Hihilahin ng tatanggap ang laso para buksan ang sorpresa at opsyonal na link.",
          treasure_hunt:
            "Sasagutin ng tatanggap ang sunod-sunod na clue bago makuha ang huling gantimpala.",
        },
        palette: {
          interactive_message: "Nakatagong Mensahe",
          question: "Tanong",
          scratch_card: "Scratch Card",
          flip_card: "Flip Card",
          blooming_flower: "Namumukadkad na Bulaklak",
          gift: "Regalo",
          treasure_hunt: "Treasure Hunt",
        },
        cardTitle: "Pamagat",
        buttonLabel: "Label ng Button",
        hiddenMessage: "Nakatagong Mensahe",
        questionPrompt: "Tanong",
        answerChoices: "Mga Pagpipilian (paghiwalayin ng kuwit)",
        allowCustomReply: "Payagan ang sariling sagot ng tatanggap",
        foilPrompt: "Paalala sa Foil",
        hiddenScratchReveal: "Nakatagong Mensahe",
        cardFrontLabel: "Harap ng Card",
        backMessage: "Mensahe sa Likod",
        bloomButtonLabel: "Mensahe ng Rosas (Prompt)",
        noteInsidePetals: "Nakatagong Mensahe sa Talulot",
        roseColorLabel: "Kulay ng Rosas",
        customColorLabel: "Sariling Kulay (Hex)",
        roseColors: {
          "blush-pink": "Blush Pink",
          ivory: "Garing",
          "deep-red": "Pulang Rosas",
          champagne: "Champagne",
          "plum-rose": "Plum Rose",
          custom: "Custom",
        },
        bloomDurationLabel: "Tagal ng Pamumukadkad",
        dedicationLabel: "Dedikasyon (Opsyonal)",
        dedicationPlaceholder: "hal. Para sa nagpapagaan ng araw ko",
        closingSignatureLabel: "Pangwakas na Lagda (Opsyonal)",
        closingSignaturePlaceholder: "hal. Laging nagmamahal, Julian",
        secondMessageLabel: "Ikalawang Mensahe sa Pangalawang Pindot (Opsyonal)",
        secondMessagePlaceholder: "Magdagdag ng pangalawang lihim na mensahe kapag pinindot muli...",
        interactionModeLabel: "Paraan ng Pagbukas",
        modeTap: "Isang Pindot",
        modeHold: "Pindutin nang Matagal",
        placementLabel: "Puwesto sa Liham",
        placementBeforeLetter: "Bago Buksan ang Sobre",
        placementInsideLetter: "Sa Loob ng Liham",
        soundEffectLabel: "Tunog sa Pamumukadkad (Opsyonal)",
        soundNone: "Tahimik",
        soundChime: "Marahang Chime",
        soundHarp: "Harp Bloom",
        showDewDropsLabel: "Magpakita ng maliliit na hamog sa talulot",
        previewRoseBtn: "I-preview ang Rosas",
        hidePreviewRoseBtn: "Isara ang Preview",
        unwrapButtonLabel: "Label ng Regalo",
        giftMessage: "Mensahe ng Regalo",
        optionalGiftLink: "Opsyonal na Link ng Regalo (HTTPS)",
        clueHintPlaceholder: "Pahiwatig",
        clueAnswerPlaceholder: "Sagot",
        finalTreasureReward: "Huling Sorpresa",
        addClueBtn: "Magdagdag ng clue",
        removeClueAria: (idx) => `Alisin ang clue ${idx}`,
        moveUpAria: (title) => `Itaas ang ${title}`,
        moveDownAria: (title) => `Ibaba ang ${title}`,
        duplicateAria: (title) => `Kopyahin ang ${title}`,
        deleteAria: (title) => `Burahin ang ${title}`,
      },
      insights: {
        heading: "Aktibidad at Privacy",
        onDesc: "Naka-on: makikita mo lamang ang mga interaksyon ng tatanggap.",
        offDesc: "Naka-off: ganap na pribado at walang naitatalang tugon.",
        toggleLabel: "Itala ang interaksyon ng tatanggap",
        capturedActivity: (n) => `Naitalang Aktibidad (${n})`,
        clearBtn: "Burahin",
        emptyPreview:
          "Subukan ang preview upang makita kung paano itatala ang mga interaksyon.",
      },
      sendStep: {
        reviewEyebrow: "Suriin at Ayusin",
        reviewTitle: "Suriin ang karanasan bago ipadala",
        reviewDesc:
          "Subukan ang pagbubukas ng sobre at lahat ng sandali sa preview. Walang naipapadala dito.",
        launchPreview: "Buksan ang Buong Preview",
        editDetails: "I-edit ang detalye",
        editText: "I-edit ang liham",
        editMedia: "I-edit ang media",
        editMoments: "I-edit ang mga sandali",
        deliveryEyebrow: "Mga Setting ng Paghahatid",
        deliveryTitle: "Privacy at iskedyul",
        passcodeLabel: "Proteksyon gamit ang passcode (opsyonal)",
        passcodeHintLabel: "Paano ito gumagana",
        passcodeHintText:
          "Kailangang ilagay ng tatanggap ang passcode (hindi bababa sa 8 karakter) bago mabuksan ang liham.",
        passcodeSetNotice: "May nakatakdang passcode sa liham na ito.",
        removePasscode: "Alisin ang passcode",
        replacePasscodePlaceholder: "Maglagay ng bagong passcode",
        blankPasscodePlaceholder: "Iwanang blangko para sa link lamang",
        hidePasscode: "Itago ang passcode",
        showPasscode: "Ipakita ang passcode",
        timingLabel: "Oras at Petsa ng Pagkabisa (opsyonal)",
        timingHintLabel: "Tungkol sa oras",
        timingHintText:
          "Mananatiling selyado ang liham hanggang sa itinakdang petsa.",
        openAfterLabel: "Buksan simula",
        expireAfterLabel: "Mawawalan ng bisa pagkatapos",
        clearDates: "I-clear ang mga petsa",
        timezoneIndicator: (tz) => `Iyong timezone: ${tz} (naka-save sa UTC)`,
        utcEquivalentLabel: (utc) => `Oras ng paghahatid sa UTC: ${utc}`,
        recipientEmailLabel: "Email ng tatanggap para sa abiso (opsyonal)",
        recipientEmailPlaceholder: "pangalan@halimbawa.com",
        recipientEmailHint:
          "Gagamitin lamang para ipadala ang pribadong link kapag dumating ang oras. Hindi isinasama sa mga email sa iyo.",
        notifyRecipientDeliveryTitle: "I-email ang tatanggap pagdating ng liham",
        notifyRecipientDeliveryDesc:
          "Magpapadala ng pribadong link nang hindi ipinapakita ang nilalaman ng liham.",
        notifySenderDeliveryTitle: "I-email ako kapag naihatid na",
        notifySenderDeliveryDesc:
          "Tumanggap ng kumpirmasyon sa email ng iyong account.",
        notifyFailureTitle: "I-email ako kung mabigo ang nakaiskedyul na paghahatid",
        notifyFailureDesc:
          "Abisuhan ang iyong account kung hindi matapos ang paghahatid pagkatapos ng mga pagsubok.",
        notifyOpenEmailHint:
          "Itinatala sa Aking mga Alaala at nagpapadala ng email kapag unang binuksan.",
        readNotifyTitle: "Abisuhan kapag nabasa",
        readNotifyDesc:
          "Itala sa Aking mga Alaala at magpadala ng email sa account kapag unang binuksan.",
        allowDownloadsTitle:
          "Payagan ang tatanggap na mag-download ng media",
        allowDownloadsDesc:
          "I-off kung nais mong itago ang mga download button sa larawan, video, at boses.",
        checkItemsBeforeSending: "Pakisuri ang mga ito bago ipadala:",
        signInToSendBtn: "Mag-sign in para ipadala",
        createFreeAccountBtn: "Gumawa ng libreng account",
        sealedReadyEyebrow: "Selyado at Handa",
        sealedReadyTitle: "Handa na ang pribadong link ng liham",
        sealedReadyDesc: (name) =>
          `Ipadala lamang ang link na ito kay ${name || "iyong tatanggap"}.`,
        scheduledEyebrow: "Nakaiskedyul na Paghahatid",
        scheduledTitle: "Selyado at nakaiskedyul na ang iyong liham",
        scheduledDesc: (name, when) =>
          `Mananatiling sarado ito hanggang ${when}. Walang aktibong preview o link para kay ${name || "iyong tatanggap"} bago ito maihatid.`,
        editingScheduledBanner: (when) =>
          `Inie-edit ang nakaiskedyul na liham (${when}). Maaari mong i-update o i-reschedule dito, o kanselahin sa Aking mga Alaala.`,
        alreadyDeliveredBanner:
          "Naihatid na ang liham na ito at hindi na maaaring baguhin.",
        linkCopied: "Nakopya ang link!",
        copyLink: "Kopyahin ang link",
        openLetter: "Buksan ang liham",
        shareNativeBtn: "Ibahagi",
        fixNowBtn: "Ayusin →",
        viewInMemories: "Tingnan sa Aking mga Alaala",
        confirmRegionAria: "Kumpirmahin ang pagpapadala",
        confirmHeading: "Kumpirmahin ang pagselyo at paggawa ng link?",
        confirmScheduleHeading: "Kumpirmahin ang pagselyo at pag-iskedyul ng liham?",
        occasionField: "Okasyon:",
        recipientField: "Tatanggap:",
        fromField: "Mula kay:",
        anonymousValue: "Hindi nagpapakilala",
        extrasField: "Mga dagdag:",
        extrasSummary: (el, media, music) =>
          `${el} sandali · ${media} media · ${music ?? "Walang musika"}`,
        noMusic: "Walang musika",
        sealingBtn: "Sineselyo...",
        confirmSendBtn: "Kumpirmahin at Ipadala",
        confirmScheduleBtn: "Kumpirmahin at Iskedyul",
        cancelBtn: "Kanselahin",
        confirmNote: "Hihingi kami ng panghuling kumpirmasyon bago gawin ang link.",
        sealAndSendBtn: "Iselyo at Ipadala",
        sealAndScheduleBtn: "Iselyo at Iskedyul",
        previewLabel: (occ) => `Preview ng Tatanggap · ${occ}`,
        unsealPreview: "Buksan ang preview",
        previewEnvelope: "I-preview ang sobre",
        privateLetterAwaits: (name) =>
          `May naghihintay na liham${name ? `, ${name}` : ""}`,
        tapWaxToOpen: "Pindutin ang wax seal para buksan",
        fallbackBody: "Magsulat ng taos-pusong mensahe...",
        videoMemory: "Video ng Alaala",
        voiceRecording: "Rekord ng Boses",
        summaryChecklistTitle: "Buod Bago Ipadala",
        statusLabel: "Proteksyon at Iskedyul",
        passcodeSummarySet: "Naka-on ang passcode",
        passcodeSummaryNew: "May bagong passcode",
        passcodeSummaryNone: "Link lamang (walang passcode)",
        timingImmediate: "Ipapadala agad pagkatapos kumpirmahin",
        timingScheduled: "Nakaiskedyul na paghahatid",
        privacyTracked: "Naka-record ang interaksyon",
        privacyPrivate: "Ganap na pribado (walang tracking)",
        downloadsAllowed: "Pinapayagan ang download ng media",
        downloadsBlocked: "Naka-off ang download ng media",
      },
      writingRoom: {
        enter3DRoom: "3D Writing Room",
        switchTo2D: "2D Studio",
        roomAria: "Full-screen na 3D Writing Room",
        backToDesk: "Bumalik sa Desk",
        exitStudio: "Lumabas",
        saveNow: "I-save",
        undo: "I-undo",
        redo: "I-redo",
        preview: "Preview",
        send: "Ipadala",
        momentsAndDelivery: "Mga Sandali at Padala",
        hideHud: "Itago",
        showHud: "Mga Kontrol",
        writeMode: "Sumulat",
        designMode: "Disenyo",
        decorationsTitle: "Mga Dekorasyon",
        decorationsHint: "I-drag o pindutin upang ilagay sa liham",
        dragOntoLetterHint: "I-drop sa kahon sa ibaba o pindutin ang dekorasyon",
        dropCornersZone: "Mga Sulok ng Papel",
        dropFlourishZone: "Palatandaan sa Itaas",
        dropBorderZone: "Hangganan ng Liham",
        appliedNote: "Nailapat sa liham",
        rotateLeft: "Ikot Kaliwa",
        rotateRight: "Ikot Kanan",
        resetDeskLayout: "Ibalik ang Ayos",
        flipEnvelope: "Baligtarin",
        openFlap: "Buksan ang Takip",
        closeFlap: "Isara ang Takip",
        fallbackBanner: "Gamit ang 2D stationery view dahil hindi available ang 3D sa device.",
        tapHint: "Pindutin ang liham o sobre para mag-edit · I-drag para umikot",
        environments: {
          "morning-garden": "Umaga",
          "rainy-afternoon": "Maulan",
          "sunset-garden": "Takipsilim",
          "moonlit-garden": "Buwan",
        },
        cameras: {
          room: "Silid",
          desk: "Desk",
          envelope: "Sobre",
          letter: "Liham",
          design: "Disenyo",
        },
        objects: {
          letter: "Papel ng Liham",
          envelope: "Sobre",
          pen: "Fountain Pen",
          "wax-stamp": "Pantatak ng Wax",
          ribbon: "Laso",
          "postal-stamp": "Selyo",
        },
        decorationLabels: {
          "corner-roses": "Mga Rosas sa Sulok",
          "corner-leaves": "Pinatuyong Dahon",
          "corner-stars": "Mga Bituin",
          "corner-hearts": "Munting Puso",
          "flourish-botanical": "Sanga ng Halaman",
          "flourish-gold": "Gintong Palatandaan",
          "flourish-hearts": "Mga Puso",
          "border-double": "Dobleng Guhit",
        },
      },
    };
  }

  return {
    pageEyebrow: "EVERLETTER Studio",
    pageTitle: "Create a custom letter",
    pageSubtitle:
      "Pick an occasion, write your note, add keepsakes if you wish, and preview before sending.",
    stepOf: (step, total) => `Step ${step} of ${total}`,
    optionalBadge: "Optional",
    optionalShort: "Opt.",
    syncSaving: "Saving...",
    syncSaved: "Saved to account",
    syncLocal: "Saved on device",
    syncError: "Saved locally",
    progressAria: "Letter creation progress",
    stepsAria: "Letter creation steps",
    guidanceLabel: (step, optional) =>
      `Step ${step}${optional ? " · Optional" : ""}`,
    dismissLabel: "Dismiss",
    dismissAria: (step) => `Dismiss hint for step ${step}`,
    writingHelpBtn: "Writing Help",
    writingHelpAria: "Need writing help?",
    studioGuideTitle: "Studio Guide",
    closeGuideAria: "Close studio guide",
    helpBullets: [
      "Drafts autosave as you type.",
      "Steps 5 and 6 are optional—skip anytime.",
    ],
    restoreHints: "Show dismissed hints again",
    restoringDraft: "Restoring saved draft...",
    draftLoadError:
      "Could not load that draft—sign in or start a new letter.",
    draftLocalFallback:
      "Cloud drafts unreachable right now. Using local draft.",
    stage1Label: "Occasion",
    stage1Heading: "Choose the moment you are writing for.",
    stage1Sub: "Pick an occasion below. You can change it anytime.",
    stage1TipLabel: "What does this change?",
    stage1TipText:
      "Suggests starter prompts and moment ideas. Every detail stays editable.",
    selectedBadge: "Selected",
    stage2Label: "Recipient & Sender",
    stage2Heading: "Who is this for, and how will you sign?",
    stage2Sub: "Add their name or nickname and your signature.",
    recipientNameLabel: "Recipient Name or Nickname",
    recipientNamePlaceholder: "e.g. Elena, Alex, Sam",
    salutationLabel: "Salutation",
    salutationPlaceholder: "Dear Elena,",
    closingLabel: "Closing Line",
    closingPlaceholder: "With all my heart,",
    signatureLabel: "Your Signature",
    signaturePlaceholder: "Always yours, Julian",
    anonymousLabel: "Send anonymously",
    anonymousTooltipLabel: "Privacy note",
    anonymousTooltipText:
      "Anonymous letters stay saved in your My Memories dashboard.",
    stage3Label: "Stage 3: Experience Selection",
    stage4Label: "Write the Letter",
    stage4Sub: "Write at your own pace. Changes save automatically.",
    charCount: (n) => `${n} characters`,
    yourLetterLabel: "Your Letter",
    letterPlaceholder:
      "Write from the heart—even a few honest lines are unforgettable...",
    promptsHeading: "Need a starting line? Tap to insert",
    promptWarmOpeningLabel: "Warm opening",
    promptWarmOpeningText:
      "I just wanted to pause today and write you something you can come back to whenever you need a reminder of how appreciated you are.",
    promptSampleSuffix: "sample",
    promptClosingLabel: "Heartfelt closing",
    promptClosingText:
      "No matter how busy days get, thank you for always being such a steady part of my life.",
    stage5Label: "Stage 5: Personalization and Media",
    stage5Bar: "Optional: customize paper, fonts, photos, voice notes, or music.",
    skipToMoments: "Skip to Interactive Moments",
    musicHintLabel: "When does music play?",
    musicHintText:
      "Plays as background music before and while your recipient opens the letter (tapping starts audio if their browser requires it).",
    stage6Label: "Stage 6: Interactive Moments",
    stage6Bar: "Optional: add keepsakes to unlock, or skip to preview.",
    skipToSend: "Skip to Preview & Send",
    backBtn: "Back",
    stage1FooterNote: "Stage 1 of 7 · Take your time",
    previewBtn: "Preview",
    skipBtn: "Skip",
    continueBtn: "Continue",
    anonymousSenderFallback: "Someone who cares",
    defaultSalutation: "Dear friend,",
    defaultBlankClosing: "Warmly,",
    defaultInitialClosing: "With love,",
    defaultSender: "Always yours",
    defaultBlankSender: "Your friend",
    signInToSendError:
      "Sign in to seal and generate your private link. Your draft is saved in this browser.",
    sendFailedError: "Could not seal your letter right now. Please try again.",
    networkSendError:
      "Network error while sending. Your draft remains saved.",
    startFreshBtn: "New letter",
    startFreshConfirm: "Clear draft?",
    startFreshCancel: "Keep",
    livePaperHeading: "Live look",
    wordAndCharCount: (words, chars) => `${words} words · ${chars} chars`,
    clearBodyBtn: "Clear text",
    restorePrevWriting: "Preset applied. Want your earlier words back?",
    restorePrevBtn: "Restore my words",
    invalidPresetNotice:
      "We could not find that requested preset, so we started with our signature experience instead—feel free to switch anytime.",
    invalidOccasionNotice:
      "We could not find that requested occasion slug, so we defaulted to the first occasion below.",
    dismissNoticeBtn: "Dismiss",
    mobilePreviewOpenBtn: "Preview Sheet",
    mobilePreviewTitle: "Live Stationery Preview",
    closeMobilePreviewAria: "Close live stationery preview",
    presets: {
      ariaLabel: "Creation path and experience presets",
      eyebrow: "Starting Point",
      title: "Ready-made experiences or blank canvas",
      pathsAria: "Creation paths",
      readyMadeBtn: "Ready-Made Experiences",
      blankBtn: "Start from Blank Letter",
      allFilter: "All",
      activeBadge: "Active",
      previewExperienceBtn: "Preview",
      keepsakesSummary: (count) => `${count} keepsakes · Customizable`,
      blankActiveTitle: "Blank letter canvas active",
      blankActiveDesc:
        "Start with a clean sheet and add only the styling or elements you want.",
    },
    templatesDrawer: {
      heading: "Private Reusable Templates",
      placeholder: "Template name (e.g. Sunday Rose Note)",
      ariaName: "Template name",
      saveBtn: "Save as personal template",
      emptyNameError: "Enter a name before saving.",
      savedCloud: (name) => `Saved "${name}" to your private templates.`,
      savedLocal: (name) => `Saved "${name}" privately in this browser.`,
      elementsCount: (n) => `${n} interactive elements`,
      loadBtn: "Load",
      deleteAria: (name) => `Delete template ${name}`,
    },
    theme: {
      heading: "Theme & Stationery",
      groupOverall: "Overall Style",
      groupTypography: "Typography",
      groupPaperDecor: "Paper & Decoration",
      groupEnvelopeSeal: "Envelope & Seal",
      groupMotion: "Motion & Atmosphere",
      customizedBadge: "Customized",
      defaultBadge: "Default",
      paperFinish: "Paper Finish",
      accentColor: "Accent Color",
      typography: "Typography",
      background: "Background",
      illustrations: "Illustrations",
      animation: "Opening Animation",
      restoreDefaults: "Restore defaults",
      modeAll: "All",
      modeEnvelope: "Envelope",
      modeLetter: "Letter Sheet",
      envelopeHeading: "Envelope & Wax Seal",
      envelopeColor: "Envelope Color",
      envelopeTexture: "Envelope Texture",
      envelopeBorder: "Border Frame",
      envelopeBotanical: "Botanical Detail",
      waxSealShape: "Seal Shape",
      waxSealColor: "Wax Color",
      waxSealEmblem: "Seal Emblem",
      waxSealText: "Initials / Emblem",
      waxSealTextPlaceholder: "e.g. E&J",
      letterHeading: "Letter Sheet & Layout",
      letterTexture: "Paper Texture",
      fontSize: "Font Size",
      fontWeight: "Weight",
      inkColor: "Ink Color",
      textAlign: "Alignment",
      lineSpacing: "Line Spacing",
      margins: "Page Margins",
      letterBorder: "Sheet Border",
      cornerArt: "Corner Art",
      flourish: "Flourish",
      signatureAlign: "Signature",
      dateStyle: "Date Style",
      previewTabLetter: "Letter",
      previewTabBack: "Envelope Back",
      previewTabFront: "Envelope Front",
      tapSealTestHint: "Tap seal to preview opening",
      papers: {
        ivory: "Warm Ivory",
        blush: "Blush Veil",
        "cream-rose": "Cream Rose",
        parchment: "Parchment",
        sage: "Soft Sage",
        midnight: "Midnight Ink",
      },
      accents: {
        rose: "Deep Rose",
        champagne: "Champagne",
        sage: "Garden Sage",
        plum: "Velvet Plum",
      },
      fonts: {
        serif: "Classic Serif",
        editorial: "Editorial Mix",
        sans: "Clean Modern",
        literary: "Literary Book",
        script: "Calligraphy Script",
        handwritten: "Handwritten Pen",
        typewriter: "Vintage Typewriter",
        poetic: "Soft Botanical",
      },
      backgrounds: {
        "watercolor-garden": "Watercolor Garden",
        "starry-dusk": "Starry Dusk",
        "warm-parchment": "Warm Parchment",
        "botanical-mist": "Botanical Mist",
      },
      illustrationLabels: {
        roses: "Watercolor Roses",
        constellations: "Constellations",
        "pressed-botanicals": "Pressed Botanicals",
        "wax-seal-minimal": "Minimal Seal",
      },
      animations: {
        "cinematic-bloom": "Cinematic Bloom",
        "gentle-fade": "Gentle Fade",
        "starlight-drift": "Starlight Drift",
        none: "No Opening Motion",
      },
      envelopeColors: {
        ivory: "Warm Ivory",
        blush: "Blush Pink",
        champagne: "Champagne",
        parchment: "Parchment",
        sage: "Garden Sage",
        midnight: "Midnight",
      },
      envelopeTextures: {
        "linen-cotton": "Cotton Linen",
        "smooth-vellum": "Smooth Vellum",
        "deckled-paper": "Handmade Grain",
        "silk-shimmer": "Silk Sheen",
      },
      envelopeBorders: {
        "gold-hairline": "Gold Line",
        "double-filigree": "Double Frame",
        "pressed-frame": "Pressed Stitch",
        none: "None",
      },
      envelopeBotanicals: {
        "watercolor-roses": "Watercolor Roses",
        "pressed-leaves": "Pressed Leaves",
        "constellation-sprig": "Starry Sprig",
        none: "Clean",
      },
      sealShapes: {
        "classic-round": "Classic Round",
        "scalloped-petal": "Petal Edge",
        "square-signet": "Signet Square",
        "heart-medallion": "Heart Wax",
      },
      sealColors: {
        blush: "Muted Blush",
        crimson: "Deep Crimson",
        champagne: "Champagne Gold",
        sage: "Garden Sage",
        plum: "Velvet Plum",
        obsidian: "Dark Obsidian",
      },
      sealEmblems: {
        heart: "Heart",
        flower: "Flower",
        monogram: "Initials",
        custom: "Custom",
        none: "None",
      },
      letterTextures: {
        "cotton-rag": "Cotton Rag",
        "smooth-vellum": "Smooth Vellum",
        "ruled-stationery": "Lined Paper",
        "handmade-grain": "Artisan Grain",
      },
      fontSizes: {
        sm: "Compact",
        md: "Balanced",
        lg: "Large",
      },
      fontWeights: {
        normal: "Regular",
        medium: "Medium",
        semibold: "Rich",
      },
      inkColors: {
        auto: "Match Paper",
        espresso: "Espresso",
        rosewood: "Rosewood",
        slate: "Slate Ink",
        ivory: "Warm Chalk",
      },
      alignments: {
        left: "Left",
        center: "Center",
        right: "Right",
      },
      lineSpacings: {
        compact: "Tight",
        relaxed: "Relaxed",
        airy: "Airy",
      },
      marginSizes: {
        cozy: "Cozy",
        balanced: "Balanced",
        generous: "Wide",
      },
      letterBorders: {
        "hairline-gold": "Gold Rule",
        "double-atelier": "Double Frame",
        "botanical-rule": "Pressed Stitch",
        none: "None",
      },
      cornerArts: {
        roses: "Roses",
        leaves: "Leaves",
        stars: "Stars",
        hearts: "Hearts",
        none: "None",
      },
      flourishes: {
        "botanical-sprig": "Botanical",
        "tiny-hearts": "Hearts",
        "gold-flourish": "Gold Star",
        none: "None",
      },
      dateStyles: {
        minimal: "Minimal",
        "italic-serif": "Italic Serif",
        "gold-accent": "Champagne",
      },
    },
    media: {
      heading: "Photos, Videos & Voice Notes (Optional)",
      recordVoice: "Record voice note",
      stopRecording: "Stop recording",
      kindAria: "Media kind",
      kindPhoto: "Photo",
      kindVideo: "Video",
      kindAudio: "Audio",
      urlAria: "Media HTTPS URL",
      captionAria: "Media caption",
      captionPlaceholder: "Caption (optional)",
      playbackNote: "Playback starts only when your recipient taps play.",
      addMediaBtn: "Add media",
      invalidUrlError: "Enter a valid HTTPS URL (or / path).",
      micUnavailableError:
        "Microphone unavailable here. You can upload an audio file instead.",
      micDeclinedError:
        "Microphone access declined. You can upload an audio file instead.",
      recordedCaption: "Voice recording (preview)",
      recordedCaptionClean: "Voice recording",
      uploadFileBtn: "Upload from device",
      uploadPhotoBtn: "Upload Photo",
      uploadVideoBtn: "Upload Video",
      uploadAudioBtn: "Upload Audio",
      supportedFormatsHint:
        "Photos: JPG, PNG, WebP (up to 5 MB) · Video: MP4, WebM (up to 20 MB) · Voice/Audio: WebM, OGG, MP4, MP3, WAV (up to 5 MB)",
      uploadingStatus: (percent) => `Uploading... ${percent}%`,
      voiceUploadingStatus: "Uploading voice recording...",
      uploadFailedError: "Upload failed. Check your connection and retry.",
      signInToUploadNote:
        "Sign in to save uploaded photos, videos, and voice notes privately to your letter.",
      retryUploadBtn: "Retry upload",
      cancelUploadBtn: "Cancel",
      replaceMediaBtn: "Replace",
      replaceMediaAria: (label) => `Replace ${label}`,
      externalLinkToggle: "Or attach an HTTPS link instead",
      privateUploadBadge: "Private upload",
      pendingUploadBadge: "Upload needed",
      fileTooLargeError: (limitMb) =>
        `File exceeds the ${limitMb} MB upload limit.`,
      unsupportedFileError:
        "Unsupported file format. Please choose JPG, PNG, WebP, MP4, WebM, OGG, M4A, MP3, or WAV.",
      maxCountError: (max) =>
        `You can attach up to ${max} media items per letter.`,
      deleteMediaAria: (label) => `Delete ${label}`,
      editCaptionAria: (label) => `Caption for ${label}`,
      storageSummaryNote:
        "Device uploads save privately to your account storage (sign-in required to send). Direct HTTPS links work without uploading files.",
    },
    music: {
      addMusicOptional: "Add Music (Optional)",
      heading: "Add Music (Spotify or YouTube)",
      change: "Change",
      remove: "Remove",
      placeholder: "https://open.spotify.com/track/... or https://youtu.be/...",
      hint: "Supports Spotify songs/playlists or YouTube links.",
      detected: (label) => `Detected: ${label}`,
      cancel: "Cancel",
    },
    suggestions: {
      ariaLabel: "Tailored interactive moment suggestions",
      heading: (occasion) => `Ideas for ${occasion}`,
      subtitle: "Optional ideas—tap to add to your letter.",
      addedAnother: "Added (add another)",
      addToLetter: "Add to letter",
    },
    elementsBuilder: {
      heading: "Interactive Elements (Optional)",
      subtitle: "Add, customize, or reorder keepsakes.",
      emptyState:
        "No interactive elements added yet. Your letter works cleanly on its own.",
      categories: {
        notes: "Notes & Prompts",
        reveals: "Reveals & Flowers",
        gifts: "Gifts & Adventures",
      },
      recipientDoesPrefix: "What your recipient does:",
      categoryDescriptions: {
        interactive_message:
          "A folded note card your recipient taps to reveal a hidden message.",
        question:
          "Ask a prompt with quick-pick choices or space for a personal reply.",
        scratch_card:
          "Your recipient rubs or taps away gold foil to uncover a hidden line.",
        flip_card:
          "Your recipient flips a double-sided keepsake card from front to back.",
        blooming_flower:
          "Your recipient taps or holds a botanical rose until the petals unfold.",
        gift:
          "Your recipient pulls a silk ribbon to unwrap a message and optional link.",
        treasure_hunt:
          "Your recipient solves sequential clues to unlock a final surprise.",
      },
      palette: {
        interactive_message: "Interactive Message",
        question: "Question",
        scratch_card: "Scratch Card",
        flip_card: "Flip Card",
        blooming_flower: "Blooming Flower",
        gift: "Gift",
        treasure_hunt: "Treasure Hunt",
      },
      cardTitle: "Card Title",
      buttonLabel: "Button Label",
      hiddenMessage: "Hidden Message",
      questionPrompt: "Question Prompt",
      answerChoices: "Answer Choices (comma-separated)",
      allowCustomReply: "Allow recipient to write a custom reply",
      foilPrompt: "Foil Prompt",
      hiddenScratchReveal: "Hidden Scratch Reveal",
      cardFrontLabel: "Card Front Label",
      backMessage: "Back Message",
      bloomButtonLabel: "Rose Prompt Label",
      noteInsidePetals: "Hidden Message Inside Rose",
      roseColorLabel: "Rose Color",
      customColorLabel: "Custom Rose Hex",
      roseColors: {
        "blush-pink": "Blush Pink",
        ivory: "Ivory",
        "deep-red": "Deep Red",
        champagne: "Champagne",
        "plum-rose": "Plum Rose",
        custom: "Custom",
      },
      bloomDurationLabel: "Bloom Duration",
      dedicationLabel: "Dedication (Optional)",
      dedicationPlaceholder: "e.g. For the one who softens every storm",
      closingSignatureLabel: "Closing Signature (Optional)",
      closingSignaturePlaceholder: "e.g. Forever yours, Julian",
      secondMessageLabel: "Second-Tap Secret Message (Optional)",
      secondMessagePlaceholder: "Add a bonus thought unlocked on a second tap...",
      interactionModeLabel: "Interaction Style",
      modeTap: "Single Tap",
      modeHold: "Hold to Bloom",
      placementLabel: "Layout Placement",
      placementBeforeLetter: "Before Envelope",
      placementInsideLetter: "Inside Letter Paper",
      soundEffectLabel: "Bloom Sound (Optional)",
      soundNone: "Silent",
      soundChime: "Soft Chime",
      soundHarp: "Harp Bloom",
      showDewDropsLabel: "Show tiny dew droplets on petals",
      previewRoseBtn: "Preview Rose",
      hidePreviewRoseBtn: "Hide Preview",
      unwrapButtonLabel: "Unwrap Button Label",
      giftMessage: "Gift Message",
      optionalGiftLink: "Optional Gift Link (HTTPS)",
      clueHintPlaceholder: "Clue hint",
      clueAnswerPlaceholder: "Clue answer",
      finalTreasureReward: "Final Treasure Reward",
      addClueBtn: "Add clue",
      removeClueAria: (idx) => `Remove clue ${idx}`,
      moveUpAria: (title) => `Move ${title} up`,
      moveDownAria: (title) => `Move ${title} down`,
      duplicateAria: (title) => `Duplicate ${title}`,
      deleteAria: (title) => `Delete ${title}`,
    },
    insights: {
      heading: "Recipient Activity & Privacy",
      onDesc: "Tracking ON: opens and keepsake replies are shared only with you.",
      offDesc: "Tracking OFF: reads and replies stay private and unrecorded.",
      toggleLabel: "Track recipient interactions",
      capturedActivity: (n) => `Captured Activity (${n})`,
      clearBtn: "Clear",
      emptyPreview:
        "Test interactions in preview to see how activity appears here.",
    },
    sendStep: {
      reviewEyebrow: "Review & Refine",
      reviewTitle: "Inspect before sending",
      reviewDesc:
        "Step through the opening, letter, keepsakes, and media. Preview never sends anything.",
      launchPreview: "Launch Tap-by-Tap Preview",
      editDetails: "Edit details",
      editText: "Edit letter text",
      editMedia: "Edit media & look",
      editMoments: "Edit interactive moments",
      deliveryEyebrow: "Delivery Settings",
      deliveryTitle: "Privacy & timing",
      passcodeLabel: "Passcode protection (optional)",
      passcodeHintLabel: "How passcode works",
      passcodeHintText:
        "Recipients must enter this passcode (at least 8 characters) before opening the envelope.",
      passcodeSetNotice: "A passcode is currently set on this letter.",
      removePasscode: "Remove passcode",
      replacePasscodePlaceholder: "Enter new passcode to replace",
      blankPasscodePlaceholder: "Leave blank for link-only access",
      hidePasscode: "Hide passcode",
      showPasscode: "Show passcode",
      timingLabel: "Timing & Expiration (optional)",
      timingHintLabel: "About timing",
      timingHintText:
        "Scheduled letters stay sealed until your chosen date.",
      openAfterLabel: "Deliver at (local time)",
      expireAfterLabel: "Expire link after",
      clearDates: "Clear dates",
      timezoneIndicator: (tz) => `Local timezone: ${tz} (saved in UTC)`,
      utcEquivalentLabel: (utc) => `Scheduled UTC instant: ${utc}`,
      recipientEmailLabel: "Recipient email for delivery alert (optional)",
      recipientEmailPlaceholder: "recipient@example.com",
      recipientEmailHint:
        "Used only to send a private notification link without revealing letter content.",
      notifyRecipientDeliveryTitle: "Email recipient when delivered",
      notifyRecipientDeliveryDesc:
        "Send a private link notice when this letter becomes available.",
      notifySenderDeliveryTitle: "Email me when delivered",
      notifySenderDeliveryDesc:
        "Receive a delivery confirmation at your account email.",
      notifyFailureTitle: "Email me if scheduled delivery fails",
      notifyFailureDesc:
        "Alert your account email if scheduled delivery cannot complete after retries.",
      notifyOpenEmailHint:
        "Records first open inside My Memories and emails your account when configured.",
      readNotifyTitle: "Notify when opened",
      readNotifyDesc: "Record first open inside My Memories and email my account.",
      allowDownloadsTitle: "Allow recipient to download media",
      allowDownloadsDesc:
        "Turn off to disable download actions on photos, videos, and voice recordings.",
      checkItemsBeforeSending: "Please check these items before sending:",
      signInToSendBtn: "Sign in to send",
      createFreeAccountBtn: "Create free account",
      sealedReadyEyebrow: "Letter Sealed & Ready",
      sealedReadyTitle: "Your private letter link is ready",
      sealedReadyDesc: (name) =>
        `Share this link only with ${name || "your recipient"}.`,
      scheduledEyebrow: "Scheduled for Delivery",
      scheduledTitle: "Your letter is sealed & scheduled",
      scheduledDesc: (name, when) =>
        `This letter remains locked until ${when}. No content, media, or link opens for ${name || "your recipient"} before delivery completes.`,
      editingScheduledBanner: (when) =>
        `Editing a scheduled delivery (${when}). Save updates below or cancel from My Memories.`,
      alreadyDeliveredBanner:
        "This letter has already been delivered and can no longer be edited.",
      linkCopied: "Link copied!",
      copyLink: "Copy private link",
      openLetter: "Open letter",
      shareNativeBtn: "Share",
      fixNowBtn: "Fix →",
      viewInMemories: "View in My Memories",
      confirmRegionAria: "Confirm sending letter",
      confirmHeading: "Confirm sealing & creating your private link?",
      confirmScheduleHeading: "Confirm sealing & scheduling this letter?",
      occasionField: "Occasion:",
      recipientField: "Recipient:",
      fromField: "From:",
      anonymousValue: "Anonymous",
      extrasField: "Extras:",
      extrasSummary: (el, media, music) =>
        `${el} interactive moments · ${media} media · ${music ?? "No music"}`,
      noMusic: "No music",
      sealingBtn: "Sealing letter...",
      confirmSendBtn: "Confirm & Send Letter",
      confirmScheduleBtn: "Confirm & Schedule Letter",
      cancelBtn: "Cancel",
      confirmNote:
        "You will confirm once more before your private link is created.",
      sealAndSendBtn: "Seal & Send Letter",
      sealAndScheduleBtn: "Seal & Schedule",
      previewLabel: (occ) => `Recipient Preview · ${occ}`,
      unsealPreview: "Unseal preview",
      previewEnvelope: "Preview sealed envelope",
      privateLetterAwaits: (name) =>
        `A private letter awaits${name ? `, ${name}` : ""}`,
      tapWaxToOpen: "Tap wax seal to open",
      fallbackBody: "Write something heartfelt...",
      videoMemory: "Video Memory",
      voiceRecording: "Voice Recording",
      summaryChecklistTitle: "Pre-Send Summary",
      statusLabel: "Security & Timing",
      passcodeSummarySet: "Existing passcode active",
      passcodeSummaryNew: "New passcode set",
      passcodeSummaryNone: "Link-only (no passcode)",
      timingImmediate: "Immediate delivery on confirm",
      timingScheduled: "Scheduled delivery",
      privacyTracked: "Interactions tracked privately",
      privacyPrivate: "Private read (no tracking)",
      downloadsAllowed: "Media downloads allowed",
      downloadsBlocked: "Media downloads disabled",
    },
    writingRoom: {
      enter3DRoom: "3D Writing Room",
      switchTo2D: "2D Studio",
      roomAria: "Full-screen 3D Writing Room",
      backToDesk: "Back to Desk",
      exitStudio: "Back",
      saveNow: "Save",
      undo: "Undo",
      redo: "Redo",
      preview: "Preview",
      send: "Send",
      momentsAndDelivery: "Moments & Send",
      hideHud: "Hide Controls",
      showHud: "Controls",
      writeMode: "Write",
      designMode: "Design",
      decorationsTitle: "Decorations",
      decorationsHint: "Drag onto the letter or tap to apply",
      dragOntoLetterHint: "Drop onto a zone below or tap any item",
      dropCornersZone: "Paper Corners",
      dropFlourishZone: "Header Flourish",
      dropBorderZone: "Sheet Border",
      appliedNote: "Applied to letter",
      rotateLeft: "Rotate Left",
      rotateRight: "Rotate Right",
      resetDeskLayout: "Reset Layout",
      flipEnvelope: "Flip Side",
      openFlap: "Open Flap",
      closeFlap: "Close Flap",
      fallbackBanner: "2D Stationery Mode active (3D graphics unavailable on this browser).",
      tapHint: "Tap the letter or envelope to focus · Drag to look around",
      environments: {
        "morning-garden": "Morning",
        "rainy-afternoon": "Rainy",
        "sunset-garden": "Sunset",
        "moonlit-garden": "Moonlit",
      },
      cameras: {
        room: "Room",
        desk: "Desk",
        envelope: "Envelope",
        letter: "Letter",
        design: "Design",
      },
      objects: {
        letter: "Letter Sheet",
        envelope: "Envelope",
        pen: "Fountain Pen",
        "wax-stamp": "Wax Stamp",
        ribbon: "Silk Ribbon",
        "postal-stamp": "Postal Stamp",
      },
      decorationLabels: {
        "corner-roses": "Corner Roses",
        "corner-leaves": "Pressed Leaves",
        "corner-stars": "Constellations",
        "corner-hearts": "Tiny Hearts",
        "flourish-botanical": "Botanical Sprig",
        "flourish-gold": "Gold Flourish",
        "flourish-hearts": "Heart Accent",
        "border-double": "Double Frame",
      },
    },
  };
}

export function getPreviewCopy(locale: Locale): PreviewCopy {
  if (locale === "fil") {
    return {
      dialogAria: "Sinematikong interaktibong preview ng liham",
      interactivePreview: "Interaktibong Preview",
      sceneOfTotal: (scene, total, label) => `Eksena ${scene} ng ${total} · ${label}`,
      replay: "Ulitin",
      backToEdit: "Bumalik sa Pag-edit",
      exitPreview: "Isara ang Preview",
      progressAria: "Progreso ng preview",
      simNotice: "Simulation Preview · Walang ipinapadala o itinatala",
      introTitleFallback: (r) => `Isang liham para kay ${r}`,
      introFallbackDefault: "Ang iyong pribadong liham",
      introSubtitle: (occ) =>
        `Subukan ang iyong liham para sa ${occ} hakbang-hakbang bago ipadala.`,
      beginPreview: "Simulan ang Preview",
      tapEnvelopeAria: "Pindutin ang sobre o wax seal para buksan",
      envelopeAddressed: (r) => `Sobre para kay ${r || "iyong tatanggap"}`,
      tapSealOrContinue: "Pindutin ang wax seal o Magpatuloy",
      sealDissolved: "Nabuksan ang wax seal",
      letterRising: "Lumalabas ang liham mula sa sobre",
      simElementsEyebrow: "Simulation ng mga Keepsake",
      simElementsTitle: "Subukan ang bawat interaktibong sandali",
      testedCount: (tested, total) => `${tested} ng ${total} nasubukan (simulation lang)`,
      noElementsTitle: "Wala pang interaktibong sandali",
      noElementsDesc:
        "Direktang mababasa ng tatanggap ang iyong liham. Maaari kang magdagdag ng mga keepsake sa editor.",
      addElementsInEditor: "Magdagdag sa Editor",
      simMediaEyebrow: "Simulation ng Media at Musika",
      simMediaTitle: "Mga larawan, boses, video at musika",
      noMediaTitle: "Walang naka-attach na media o musika",
      noMediaDesc: "Pumunta sa Hakbang 5 sa studio kung nais magdagdag ng media.",
      returnToEditor: "Bumalik sa Editor",
      photoGallery: (count) => `Mga Larawan (${count}) · Pindutin para tingnan`,
      photoLoadFailed: "Hindi ma-load ang larawan sa browser",
      viewPhotoAria: (caption) =>
        caption ? `Tingnan ang larawan: ${caption}` : "Tingnan ang buong larawan",
      inspectPhotoAria: "Suriin ang larawan",
      closePhotoAria: "Isara ang larawan",
      photoPreviewTitle: "Preview ng Larawan",
      endOfPreview: "Wakas ng Preview · Kumpleto ang Simulation",
      closingSummary: (r, el, media) =>
        `${r ? `Handa para kay ${r}` : "Handa na"} · ${el} sandali · ${media} media. Walang naitala.`,
      readyDefault: "Handa na",
      replayBeginning: "Ulitin mula simula",
      previousScene: "Nakaraang eksena",
      sceneFootLabel: (label, scene, total) => `${label} · ${scene} / ${total}`,
      openSeal: "Buksan ang Selyo",
      unfoldLetter: "Buklatin ang Liham",
      finishPreview: "Tapusin ang Preview",
      continueBtn: "Magpatuloy",
      scenes: [
        {
          index: 0,
          id: "intro",
          label: "Panimula",
          announcement: "Handa ang preview. Pindutin ang Simulan ang Preview.",
        },
        {
          index: 1,
          id: "stage_1_interactive",
          label: "Mga Interaktibong Sandali",
          announcement: "Eksena 1 ng 8: Subukan ang mga interaktibong keepsake bago buksan ang liham.",
        },
        {
          index: 2,
          id: "stage_2_bloom",
          label: "Pagdating ng Sobre",
          announcement: "Eksena 2 ng 8: Lumilitaw ang sobre.",
        },
        {
          index: 3,
          id: "stage_3_seal_prompt",
          label: "Buksan ang Wax Seal",
          announcement: "Eksena 3 ng 8: Pindutin ang wax seal para buksan.",
        },
        {
          index: 4,
          id: "stage_4_open",
          label: "Pagbubukas ng Sobre",
          announcement: "Eksena 4 ng 8: Nabuksan ang wax seal at sobre.",
        },
        {
          index: 5,
          id: "stage_5_emerge",
          label: "Paglitaw ng Liham",
          announcement: "Eksena 5 ng 8: Lumalabas ang liham.",
        },
        {
          index: 6,
          id: "stage_6_content",
          label: "Basahin ang Liham",
          announcement: "Eksena 6 ng 8: Nakikita na ang buong liham.",
        },
        {
          index: 7,
          id: "stage_7_media",
          label: "Media at Musika",
          announcement: "Eksena 7 ng 8: Subukan ang larawan, audio, video, at musika.",
        },
        {
          index: 8,
          id: "stage_8_closing",
          label: "Pangwakas",
          announcement: "Eksena 8 ng 8: Wakas ng preview.",
        },
      ],
    };
  }

  return {
    dialogAria: "Cinematic interactive letter preview",
    interactivePreview: "Interactive Preview",
    sceneOfTotal: (scene, total, label) => `Scene ${scene} of ${total} · ${label}`,
    replay: "Replay",
    backToEdit: "Back to Edit",
    exitPreview: "Exit Preview",
    progressAria: "Preview progress",
    simNotice: "Simulation Preview · Nothing is sent",
    introTitleFallback: (r) => `A letter for ${r}`,
    introFallbackDefault: "Your private letter",
    introSubtitle: (occ) =>
      `Step through your ${occ} letter—from wax seal to keepsakes and media.`,
    beginPreview: "Begin Preview",
    tapEnvelopeAria: "Tap envelope or wax seal to break seal",
    envelopeAddressed: (r) =>
      `Envelope addressed to ${r || "your recipient"}`,
    tapSealOrContinue: "Tap the wax seal or Continue to open",
    sealDissolved: "Wax seal dissolved—flap opened",
    letterRising: "Your letter is rising from the envelope",
    simElementsEyebrow: "Interactive Keepsakes",
    simElementsTitle: "Test each interactive moment",
    testedCount: (tested, total) =>
      `${tested} of ${total} tested (simulation only)`,
    noElementsTitle: "No interactive moments added yet",
    noElementsDesc:
      "Your recipient will enjoy a pure written letter. You can add moments anytime.",
    addElementsInEditor: "Add interactive moments in Editor",
    simMediaEyebrow: "Media & Soundtrack",
    simMediaTitle: "Photos, audio, video & music",
    noMediaTitle: "No media or music attached",
    noMediaDesc:
      "Return to Step 5 if you want to add photos, voice notes, video, or music.",
    returnToEditor: "Return to Editor",
    photoGallery: (count) => `Photo Gallery (${count}) · Tap to inspect`,
    photoLoadFailed: "Photo preview could not be loaded",
    viewPhotoAria: (caption) =>
      caption ? `View photo: ${caption}` : "View full photo",
    inspectPhotoAria: "Inspect photo",
    closePhotoAria: "Close photo inspection",
    photoPreviewTitle: "Photo Preview",
    endOfPreview: "End of Preview · Simulation Complete",
    closingSummary: (r, el, media) =>
      `${r ? `Ready for ${r}` : "Ready to send"} · ${el} keepsakes · ${media} media items.`,
    readyDefault: "Ready when you are",
    replayBeginning: "Replay from beginning",
    previousScene: "Previous scene",
    sceneFootLabel: (label, scene, total) => `${label} · ${scene} / ${total}`,
    openSeal: "Open Seal",
    unfoldLetter: "Unfold Letter",
    finishPreview: "Finish Preview",
    continueBtn: "Continue",
    scenes: [
      {
        index: 0,
        id: "intro",
        label: "Introduction",
        announcement: "Preview ready. Tap Begin Preview to start.",
      },
      {
        index: 1,
        id: "stage_1_interactive",
        label: "Interactive Moments",
        announcement:
          "Scene 1 of 8: Explore interactive keepsakes before opening the letter.",
      },
      {
        index: 2,
        id: "stage_2_bloom",
        label: "Envelope Arrival",
        announcement: "Scene 2 of 8: Envelope appears.",
      },
      {
        index: 3,
        id: "stage_3_seal_prompt",
        label: "Break Wax Seal",
        announcement: "Scene 3 of 8: Tap the envelope or wax seal to open.",
      },
      {
        index: 4,
        id: "stage_4_open",
        label: "Envelope Opens",
        announcement: "Scene 4 of 8: Wax seal dissolves and envelope opens.",
      },
      {
        index: 5,
        id: "stage_5_emerge",
        label: "Letter Emerges",
        announcement: "Scene 5 of 8: Letter emerges from the envelope.",
      },
      {
        index: 6,
        id: "stage_6_content",
        label: "Read Letter",
        announcement: "Scene 6 of 8: Full letter content revealed.",
      },
      {
        index: 7,
        id: "stage_7_media",
        label: "Media & Music",
        announcement: "Scene 7 of 8: Test attached media and music.",
      },
      {
        index: 8,
        id: "stage_8_closing",
        label: "Closing Scene",
        announcement: "Scene 8 of 8: Preview complete.",
      },
    ],
  };
}

export function getRecipientCopy(locale: Locale): RecipientCopy {
  if (locale === "fil") {
    return {
      regionAria: "Karanasan sa pagbabasa ng liham",
      skipOpening: "Laktawan",
      closeLetterAria: "Isara ang liham",
      closeBtn: "Isara",
      keepsakeAwaits: "May naghihintay na liham",
      forRecipient: (name) => `Para kay ${name}`,
      breakSealAria: "Basagin ang wax seal at buksan ang liham",
      tapSealPrompt: "Pindutin ang wax seal o maghintay sandali...",
      unsealingPrompt: "Binubuksan...",
      unfoldingPrompt: "Inilalahad ang liham...",
      replayOpening: "Ulitin ang pagbubukas",
      returnBtn: "Bumalik",
      unavailableTitle: "Hindi Mabuksan ang Pribadong Liham",
      homeBtn: "Tahanan ng EVERLETTER",
      beforeLetterEyebrow: "Bago buksan ang liham",
      beforeLetterTitle: "Mga sandaling inihanda para sa iyo",
      beforeLetterSubtitle:
        "Buksan at subukan ang bawat keepsake, at magpatuloy sa liham kapag handa ka na.",
      openLetterEnvelopeBtn: "Buksan ang iyong liham",
      keepsakesHeading: "Mga Interaktibong Keepsake",
      foldNote: "Itiklop",
      writeReplyPlaceholder: "Isulat ang iyong tugon...",
      sendReply: "Ipadala ang sagot",
      previewReply: (c) => `Sagot sa preview: “${c}” (simulation lang)`,
      savedResponse: (c) => `Na-save na sagot: “${c}”`,
      revealed: "Nabuksan",
      scratchCard: "Scratch Card",
      resetFoil: "I-reset",
      tapOrRubFoil: "Pindutin o kuskusin ang foil",
      tapToFlipBack: "Pindutin para ibalik",
      tapToTurnCard: "Pindutin para baligtarin",
      bloomed: "Namukadkad",
      bloomHint: "Pindutin ang rosas upang makita ang lihim sa loob.",
      holdToBloomHint: "Pindutin nang matagal ang rosas upang mamukadkad.",
      bloomingStatus: "Dahan-dahang namumukadkad...",
      replayBloom: "Ulitin ang pamumukadkad",
      tapAgainSecondNote: "Pindutin muli para sa ikalawang tala",
      secondNoteRevealed: "Nabuksan ang ikalawang tala",
      unwrappedGift: "Nabuksang Regalo",
      rewrapRibbon: "Ibalot muli",
      openGiftLink: "Buksan ang link ng regalo",
      giftPendingHint: "Hilahin ang laso sa itaas upang buksan ang sorpresa.",
      treasureProgress: (u, t) => `Progreso: ${u} / ${t} pahiwatig`,
      clueUnlocked: (idx) => `Nabuksan ang Pahiwatig ${idx}`,
      clueAnswerPrefix: "Sagot:",
      clueOfTotal: (idx, total) => `Pahiwatig ${idx} ng ${total}`,
      yourAnswerPlaceholder: "Iyong sagot...",
      checkAnswerBtn: "Suriin ang sagot",
      revealClueBtn: "Ipakita ang pahiwatig",
      emptyGuessFeedback: "Maglagay ng sagot o pindutin ang Ipakita ang pahiwatig.",
      wrongGuessFeedback: "Malapit na—subukan muli o ipakita ang pahiwatig.",
      treasureUnlocked: "Nabuksan ang Kayamanan",
      soundtrackAria: "Musika ng liham",
      soundtrackHeader: (label) => `Musika ng Liham · ${label}`,
      playingYoutube: "Tumutugtog sa YouTube",
      readyToPlay: "Handa nang tugtugin",
      embeddedSpotify: "Spotify player",
      playBtn: "I-play",
      pauseBtn: "I-pause",
      playMusicAria: "I-play ang musika",
      pauseMusicAria: "I-pause ang musika",
      muteMusicAria: "I-mute ang musika",
      unmuteMusicAria: "I-unmute ang musika",
      musicVolumeAria: "Lakas ng musika",
      openInPlatform: (p) => `Buksan sa ${p}`,
      spotifyNote: "Gamit ang opisyal na Spotify player.",
      youtubeNote: "Gamit ang opisyal na privacy-enhanced player ng YouTube.",
      spotifyPreOpeningPrompt: "Pindutin ang play para sa background music bago buksan",
      answerForClueAria: (idx) => `Sagot sa pahiwatig ${idx}`,
      yourReplyForAria: (title) => `Iyong sagot para sa ${title}`,
      videoMemory: "Video ng Alaala",
      voiceRecording: "Rekord ng Boses",
      photoGalleryHeading: (count) => `Mga Larawan (${count})`,
      tapPhotoToExpand: "Pindutin ang larawan para tingnan nang buo",
      viewPhotoAria: (caption) =>
        caption ? `Tingnan ang larawan: ${caption}` : "Tingnan nang buo ang larawan",
      photoLightboxAria: "Buong view ng larawan",
      closePhotoAria: "Isara ang buong larawan",
      prevPhotoAria: "Nakaraang larawan",
      nextPhotoAria: "Susunod na larawan",
      downloadMediaBtn: "I-download",
      downloadMediaAria: (label) => `I-download ang ${label}`,
      downloadsDisabledNote:
        "Naka-off ang pag-download ng media para sa liham na ito.",
    };
  }

  return {
    regionAria: "Full-screen letter reading experience",
    skipOpening: "Skip opening",
    closeLetterAria: "Close letter",
    closeBtn: "Close",
    keepsakeAwaits: "A keepsake awaits",
    forRecipient: (name) => `For ${name}`,
    breakSealAria: "Break wax seal and open letter",
    tapSealPrompt: "Tap the wax seal or wait a moment...",
    unsealingPrompt: "Unsealing...",
    unfoldingPrompt: "Unfolding your letter...",
    replayOpening: "Replay opening",
    returnBtn: "Return",
    unavailableTitle: "Private Letter Unavailable",
    homeBtn: "EVERLETTER Home",
    beforeLetterEyebrow: "Before you open the letter",
    beforeLetterTitle: "Moments prepared for you",
    beforeLetterSubtitle:
      "Explore each interactive keepsake, then open your letter whenever you are ready.",
    openLetterEnvelopeBtn: "Open your letter",
    keepsakesHeading: "Interactive Keepsakes",
    foldNote: "Fold note",
    writeReplyPlaceholder: "Write your own reply...",
    sendReply: "Send reply",
    previewReply: (c) => `Preview reply: “${c}” (simulation only)`,
    savedResponse: (c) => `Saved response: “${c}”`,
    revealed: "Revealed",
    scratchCard: "Scratch Card",
    resetFoil: "Reset foil",
    tapOrRubFoil: "Tap or rub the gold foil",
    tapToFlipBack: "Tap to flip back",
    tapToTurnCard: "Tap to turn card",
    bloomed: "Bloomed",
    bloomHint: "Tap the rose to see what it holds.",
    holdToBloomHint: "Press and hold the rose to watch it bloom.",
    bloomingStatus: "Unfolding petal by petal...",
    replayBloom: "Replay bloom",
    tapAgainSecondNote: "Tap again for second message",
    secondNoteRevealed: "Second message revealed",
    unwrappedGift: "Unwrapped Gift",
    rewrapRibbon: "Re-wrap ribbon",
    openGiftLink: "Open gift link",
    giftPendingHint: "Pull the ribbon above to unwrap this surprise.",
    treasureProgress: (u, t) => `Progress: ${u} / ${t} clues`,
    clueUnlocked: (idx) => `Clue ${idx} unlocked`,
    clueAnswerPrefix: "Answer:",
    clueOfTotal: (idx, total) => `Clue ${idx} of ${total}`,
    yourAnswerPlaceholder: "Your answer...",
    checkAnswerBtn: "Check answer",
    revealClueBtn: "Reveal clue",
    emptyGuessFeedback: "Enter your guess or tap Reveal clue.",
    wrongGuessFeedback: "Almost—try again or tap Reveal clue.",
    treasureUnlocked: "Treasure Unlocked",
    soundtrackAria: "Letter soundtrack",
    soundtrackHeader: (label) => `Letter Soundtrack · ${label}`,
    playingYoutube: "Playing via YouTube",
    readyToPlay: "Ready to play",
    embeddedSpotify: "Embedded Spotify player",
    playBtn: "Play",
    pauseBtn: "Pause",
    playMusicAria: "Play music",
    pauseMusicAria: "Pause music",
    muteMusicAria: "Mute music",
    unmuteMusicAria: "Unmute music",
    musicVolumeAria: "Music volume",
    openInPlatform: (p) => `Open in ${p}`,
    spotifyNote: "Uses Spotify’s official embedded player.",
    youtubeNote: "Uses YouTube’s official privacy-enhanced player.",
    spotifyPreOpeningPrompt: "Tap play for background music before opening",
    answerForClueAria: (idx) => `Answer for clue ${idx}`,
    yourReplyForAria: (title) => `Your reply for ${title}`,
    videoMemory: "Video Memory",
    voiceRecording: "Voice Recording",
    photoGalleryHeading: (count) => `Photo Gallery (${count})`,
    tapPhotoToExpand: "Tap any photo to view fullscreen",
    viewPhotoAria: (caption) =>
      caption ? `View photo: ${caption}` : "View photo fullscreen",
    photoLightboxAria: "Fullscreen photo viewer",
    closePhotoAria: "Close fullscreen photo",
    prevPhotoAria: "Previous photo",
    nextPhotoAria: "Next photo",
    downloadMediaBtn: "Download",
    downloadMediaAria: (label) => `Download ${label}`,
    downloadsDisabledNote: "Downloads are disabled by the sender for this letter.",
  };
}
