"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  Forward,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
import { Envelope } from "@/components/artifact/envelope";
import { LetterContent } from "@/components/artifact/letter-content";
import { LetterPaper } from "@/components/artifact/letter-paper";
import { LetterSignature } from "@/components/artifact/letter-signature";
import { CinematicPreviewTheater } from "@/components/studio/cinematic-preview-theater";
import { CreatePageHeader } from "@/components/studio/create-page-header";
import { InteractiveElementsBuilder } from "@/components/studio/interactive-elements-builder";
import { MediaAttachmentsEditor } from "@/components/studio/media-attachments-editor";
import { MusicLinkPicker } from "@/components/studio/music-link-picker";
import { PersonalTemplatesDrawer } from "@/components/studio/personal-templates-drawer";
import { PresetGallery } from "@/components/studio/preset-gallery";
import { SmartSuggestions } from "@/components/studio/smart-suggestions";
import { OccasionIcon } from "@/components/ui/occasion-icon";
import {
  type CustomizerFocusTab,
  ThemeCustomizer,
} from "@/components/studio/theme-customizer";
import {
  FeatureHintTooltip,
  WizardFloatingHelp,
  WizardLiveHintCard,
} from "@/components/studio/wizard-guidance";
import {
  type DraftSyncState,
  WizardProgress,
} from "@/components/studio/wizard-progress";
import { WizardStepSend } from "@/components/studio/wizard-step-send";
import { WritingRoomExperience } from "@/components/studio/writing-room-experience";
import {
  EXPERIENCE_PRESETS,
  findExperiencePreset,
} from "@/lib/experiences/presets";
import {
  DEFAULT_EXPERIENCE_THEME,
  type CreationMode,
  type CustomLetterDraft,
  type ExperienceMediaItem,
  type ExperiencePreset,
  type ExperienceTheme,
  type InteractiveElement,
  type InteractiveElementType,
  type PersonalTemplateRecord,
  type RecipientInteractionEvent,
} from "@/lib/experiences/types";
import {
  isSafeStudioMediaUrl,
  sanitizeInteractiveElements,
  sanitizeMediaItems,
  sanitizeThemeConfig,
} from "@/lib/experiences/validation";
import { getStudioCopy } from "@/lib/i18n-copy";
import {
  getGuidedWizardStages,
  validateStepProgression,
} from "@/lib/letters/drafts";
import {
  getLocalTimeZone,
  localDateTimeInputToUtcIso,
  utcIsoToLocalDateTimeInput,
} from "@/lib/letters/timezone";
import type {
  LetterDeliveryStatus,
  LetterDraftPayload,
  LetterMusic,
} from "@/lib/letters/types";
import { parseMusicLink } from "@/lib/music/links";
import {
  OCCASION_CATEGORIES,
  getOccasionDisplayName,
  getOccasionTagline,
} from "@/lib/occasions";

const DRAFT_STORAGE_KEY = "everletter:studio-draft";

function generateUuidV4(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

interface EditableHistorySnapshot {
  recipientName: string;
  recipient: string;
  salutationTouched: boolean;
  body: string;
  closing: string;
  sender: string;
  isAnonymous: boolean;
  theme: ExperienceTheme;
}

interface LetterComposerPreviewProps {
  initialOccasionSlug?: string;
  initialPresetSlug?: string;
  initialDraftId?: string;
  initialTemplateId?: string;
  initialWorkspaceMode?: "2d" | "3d";
  showStudioHeader?: boolean;
}

export function LetterComposerPreview({
  initialOccasionSlug,
  initialPresetSlug,
  initialDraftId,
  initialTemplateId,
  initialWorkspaceMode = "2d",
  showStudioHeader = false,
}: LetterComposerPreviewProps) {
  const { locale } = useLocale();
  const copy = getStudioCopy(locale);

  const trimmedPresetSlug = initialPresetSlug?.trim() ?? "";
  const trimmedOccasionSlug = initialOccasionSlug?.trim() ?? "";

  const initialPreset = trimmedPresetSlug
    ? findExperiencePreset(trimmedPresetSlug)
    : undefined;
  const isInvalidPresetParam = Boolean(trimmedPresetSlug && !initialPreset);

  const matchedOccasion = trimmedOccasionSlug
    ? OCCASION_CATEGORIES.find((item) => item.slug === trimmedOccasionSlug)
    : undefined;
  const isInvalidOccasionParam = Boolean(
    trimmedOccasionSlug && !matchedOccasion
  );

  const initialOccasion =
    matchedOccasion ??
    (initialPreset
      ? OCCASION_CATEGORIES.find((item) => item.name === initialPreset.occasion)
      : undefined) ??
    OCCASION_CATEGORIES[0];

  const defaultPreset = initialPreset ?? EXPERIENCE_PRESETS[0];
  const startInPreset = Boolean(initialPreset) || !matchedOccasion;

  // Workspace mode & guided wizard state
  const [workspaceMode, setWorkspaceMode] = useState<"2d" | "3d">(
    initialWorkspaceMode
  );
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [maxCompletedStep, setMaxCompletedStep] = useState<number>(1);
  const [stepError, setStepError] = useState<string | null>(null);
  const [dismissedHints, setDismissedHints] = useState<number[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Cloud + draft identifiers
  const [letterId, setLetterId] = useState<string | undefined>(undefined);
  const [clientDraftKey, setClientDraftKey] = useState<string>(() =>
    generateUuidV4()
  );
  const [syncState, setSyncState] = useState<DraftSyncState>("local");
  const [loadingCloudDraft, setLoadingCloudDraft] = useState(
    Boolean(initialDraftId)
  );
  const [draftLoadError, setDraftLoadError] = useState<string | null>(null);

  // Core letter fields
  const [selectedOccasionSlug, setSelectedOccasionSlug] = useState(
    initialOccasion.slug
  );
  const [occasionName, setOccasionName] = useState(
    startInPreset && initialPreset
      ? initialPreset.occasion
      : initialOccasion.name
  );
  const [creationMode, setCreationMode] = useState<CreationMode>(
    startInPreset ? "preset" : "custom"
  );
  const [selectedPresetSlug, setSelectedPresetSlug] = useState<string | null>(
    startInPreset ? defaultPreset.slug : null
  );

  const [recipientName, setRecipientName] = useState("");
  const [recipient, setRecipient] = useState(
    initialPreset ? initialPreset.recipient : "Dearest,"
  );
  const [salutationTouched, setSalutationTouched] = useState(false);
  const [body, setBody] = useState(
    initialPreset ? initialPreset.body : initialOccasion.sampleExcerpt
  );
  const [closing, setClosing] = useState(
    initialPreset ? initialPreset.closing : "With all my heart,"
  );
  const [sender, setSender] = useState(
    initialPreset ? initialPreset.sender : "Always yours"
  );
  const [isAnonymous, setIsAnonymous] = useState(false);

  // Personalization, media & interactive moments
  const [theme, setTheme] = useState<ExperienceTheme>(
    initialPreset ? initialPreset.theme : { ...DEFAULT_EXPERIENCE_THEME }
  );
  const [interactiveElements, setInteractiveElements] = useState<
    InteractiveElement[]
  >(initialPreset ? initialPreset.interactiveElements : []);
  const [mediaItems, setMediaItems] = useState<ExperienceMediaItem[]>([]);
  const [allowMediaDownloads, setAllowMediaDownloads] = useState(true);
  const [selectedMusic, setSelectedMusic] = useState<LetterMusic | null>(null);

  // Delivery & insights settings
  const [trackInteractions, setTrackInteractions] = useState(false);
  const [notifyOnOpen, setNotifyOnOpen] = useState(true);
  const [recipientEmail, setRecipientEmail] = useState("");
  const [notifyRecipientOnDelivery, setNotifyRecipientOnDelivery] =
    useState(true);
  const [notifySenderOnDelivery, setNotifySenderOnDelivery] = useState(true);
  const [notifyOnDeliveryFailure, setNotifyOnDeliveryFailure] = useState(true);
  const [senderTimezone, setSenderTimezone] = useState<string>(() =>
    getLocalTimeZone()
  );
  const [deliveryStatus, setDeliveryStatus] =
    useState<LetterDeliveryStatus>("draft");
  const [justCompletedAction, setJustCompletedAction] = useState<
    "sent" | "scheduled" | null
  >(null);
  const [scheduledAt, setScheduledAt] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [letterPassword, setLetterPassword] = useState("");
  const [hasExistingPassword, setHasExistingPassword] = useState(false);
  const [clearPassword, setClearPassword] = useState(false);

  // Preview & send state
  const [previewEvents, setPreviewEvents] = useState<
    RecipientInteractionEvent[]
  >([]);
  const [fullScreenOpen, setFullScreenOpen] = useState(false);
  const [livePreviewTab, setLivePreviewTab] = useState<
    "letter" | "envelope-back" | "envelope-front"
  >("letter");
  const [liveFlapOpen, setLiveFlapOpen] = useState(false);
  const [customizerFocusTab, setCustomizerFocusTab] =
    useState<CustomizerFocusTab>("all");
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [dismissedQueryNotice, setDismissedQueryNotice] = useState(false);
  const [previewingPreset, setPreviewingPreset] =
    useState<ExperiencePreset | null>(null);
  const [previousWritingSnapshot, setPreviousWritingSnapshot] = useState<{
    recipient: string;
    body: string;
    closing: string;
    creationMode: CreationMode;
    presetSlug: string | null;
  } | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [sentShareUrl, setSentShareUrl] = useState<string | null>(null);

  // Undo / Redo history stack for live letter & design edits
  const [undoStack, setUndoStack] = useState<EditableHistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<EditableHistorySnapshot[]>([]);
  const lastHistoryGroupRef = useRef<{ key: string; at: number }>({
    key: "",
    at: 0,
  });

  const wizardTopRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mobilePreviewOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobilePreviewOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobilePreviewOpen]);

  const applyDraftPayload = useCallback((parsed: Partial<LetterDraftPayload>) => {
    if (parsed.id) {
      setLetterId(parsed.id);
    }
    if (parsed.clientDraftKey) {
      setClientDraftKey(parsed.clientDraftKey);
    }
    if (
      typeof parsed.wizardStep === "number" &&
      parsed.wizardStep >= 1 &&
      parsed.wizardStep <= 7
    ) {
      setCurrentStep(parsed.wizardStep);
      setMaxCompletedStep(
        typeof parsed.maxCompletedStep === "number"
          ? Math.max(parsed.wizardStep, parsed.maxCompletedStep)
          : parsed.wizardStep
      );
    }
    if (parsed.creationMode === "preset" || parsed.creationMode === "custom") {
      setCreationMode(parsed.creationMode);
    }
    if (typeof parsed.presetSlug === "string" || parsed.presetSlug === null) {
      setSelectedPresetSlug(parsed.presetSlug);
    }
    if (
      typeof parsed.occasionSlug === "string" &&
      OCCASION_CATEGORIES.some((c) => c.slug === parsed.occasionSlug)
    ) {
      setSelectedOccasionSlug(parsed.occasionSlug);
      const found = OCCASION_CATEGORIES.find(
        (c) => c.slug === parsed.occasionSlug
      );
      if (found) {
        setOccasionName(found.name);
      }
    }
    if (parsed.theme) {
      setTheme(sanitizeThemeConfig(parsed.theme));
    } else if (typeof parsed.paperTone === "string") {
      setTheme((prev) =>
        sanitizeThemeConfig({ ...prev, paperTone: parsed.paperTone })
      );
    }
    if (typeof parsed.recipientName === "string") {
      setRecipientName(parsed.recipientName);
    }
    if (typeof parsed.recipient === "string") {
      setRecipient(parsed.recipient);
      const trimmedName = (parsed.recipientName ?? "").trim();
      const looksAutoGenerated =
        parsed.recipient === "Dearest," ||
        parsed.recipient === "Dear friend," ||
        parsed.recipient === "Kaibigan," ||
        (trimmedName.length > 0 &&
          (parsed.recipient === `Dear ${trimmedName},` ||
            parsed.recipient === `Mahal kong ${trimmedName},`));
      setSalutationTouched(!looksAutoGenerated);
    }
    if (typeof parsed.body === "string") {
      setBody(parsed.body);
    }
    if (typeof parsed.closing === "string") {
      setClosing(parsed.closing);
    }
    if (typeof parsed.sender === "string") {
      setSender(parsed.sender);
    }
    if (typeof parsed.isAnonymous === "boolean") {
      setIsAnonymous(parsed.isAnonymous);
    }
    if (Array.isArray(parsed.interactiveElements)) {
      setInteractiveElements(
        sanitizeInteractiveElements(parsed.interactiveElements)
      );
    }
    if (Array.isArray(parsed.mediaItems)) {
      setMediaItems(
        sanitizeMediaItems(parsed.mediaItems, { allowBlob: false })
      );
    }
    if (typeof parsed.allowMediaDownloads === "boolean") {
      setAllowMediaDownloads(parsed.allowMediaDownloads);
    }
    if (typeof parsed.musicUrl === "string" && parsed.musicUrl) {
      const musicResult = parseMusicLink(parsed.musicUrl);
      if (musicResult.valid) {
        setSelectedMusic(musicResult.link);
      }
    } else if (parsed.musicUrl === null) {
      setSelectedMusic(null);
    }
    if (typeof parsed.trackInteractions === "boolean") {
      setTrackInteractions(parsed.trackInteractions);
    }
    if (typeof parsed.notifyOnOpen === "boolean") {
      setNotifyOnOpen(parsed.notifyOnOpen);
    }
    if (typeof parsed.recipientEmail === "string") {
      setRecipientEmail(parsed.recipientEmail);
    }
    if (typeof parsed.notifyRecipientOnDelivery === "boolean") {
      setNotifyRecipientOnDelivery(parsed.notifyRecipientOnDelivery);
    }
    if (typeof parsed.notifySenderOnDelivery === "boolean") {
      setNotifySenderOnDelivery(parsed.notifySenderOnDelivery);
    }
    if (typeof parsed.notifyOnDeliveryFailure === "boolean") {
      setNotifyOnDeliveryFailure(parsed.notifyOnDeliveryFailure);
    }
    const resolvedTz =
      typeof parsed.senderTimezone === "string" && parsed.senderTimezone
        ? parsed.senderTimezone
        : getLocalTimeZone();
    setSenderTimezone(resolvedTz);
    if (parsed.scheduledAt !== undefined) {
      setScheduledAt(utcIsoToLocalDateTimeInput(parsed.scheduledAt, resolvedTz));
    }
    if (parsed.expiresAt !== undefined) {
      setExpiresAt(utcIsoToLocalDateTimeInput(parsed.expiresAt, resolvedTz));
    }
    if (typeof parsed.hasPassword === "boolean") {
      setHasExistingPassword(parsed.hasPassword);
    }
    const resolvedDeliveryStatus: LetterDeliveryStatus =
      parsed.deliveryStatus ??
      (parsed.status === "sent" ? "delivered" : "draft");
    setDeliveryStatus(resolvedDeliveryStatus);
    if (resolvedDeliveryStatus === "delivered" && parsed.shareToken) {
      setSentShareUrl(`/letter/${parsed.shareToken}`);
    } else {
      setSentShareUrl(null);
    }
  }, []);

  const handleApplyPersonalTemplate = useCallback(
    (template: PersonalTemplateRecord) => {
      setCreationMode(template.creationMode);
      setSelectedPresetSlug(template.presetSlug);
      setOccasionName(template.occasion);
      const matchedOcc = OCCASION_CATEGORIES.find(
        (c) => c.name === template.occasion || c.slug === template.occasion
      );
      if (matchedOcc) {
        setSelectedOccasionSlug(matchedOcc.slug);
      }
      setTheme({ ...template.theme });
      setRecipient(template.recipient);
      setSalutationTouched(true);
      setBody(template.body);
      setClosing(template.closing);
      setSender(template.sender);
      setInteractiveElements(
        sanitizeInteractiveElements(template.interactiveElements)
      );
      setMediaItems(
        sanitizeMediaItems(template.mediaItems, { allowBlob: false })
      );
      if (template.musicUrl) {
        const parsed = parseMusicLink(template.musicUrl);
        setSelectedMusic(parsed.valid ? parsed.link : null);
      } else {
        setSelectedMusic(null);
      }
      setTrackInteractions(template.trackInteractions);
      setLetterId(undefined);
      setClientDraftKey(generateUuidV4());
      setDeliveryStatus("draft");
      setJustCompletedAction(null);
      setSentShareUrl(null);
      setSendError(null);
      setRequiresAuth(false);
    },
    []
  );

  // Restore saved cloud draft by ?draft=<id>, ?template=<id>, OR localStorage draft
  useEffect(() => {
    let active = true;

    const hydrate = async () => {
      if (initialDraftId) {
        setLoadingCloudDraft(true);
        setDraftLoadError(null);
        try {
          const res = await fetch(
            `/api/letters?id=${encodeURIComponent(initialDraftId)}`
          );
          if (res.ok) {
            const data = (await res.json()) as {
              letter?: LetterDraftPayload;
            };
            if (active && data.letter) {
              applyDraftPayload(data.letter);
              setSyncState("saved");
            }
          } else {
            if (active) {
              setDraftLoadError(copy.draftLoadError);
            }
          }
        } catch {
          if (active) {
            setDraftLoadError(copy.draftLocalFallback);
          }
        } finally {
          if (active) {
            setLoadingCloudDraft(false);
            setHydrated(true);
          }
        }
        return;
      }

      if (initialTemplateId) {
        let applied = false;
        try {
          const res = await fetch("/api/templates");
          if (res.ok) {
            const data = (await res.json()) as {
              templates?: PersonalTemplateRecord[];
            };
            const matched = Array.isArray(data.templates)
              ? data.templates.find((item) => item.id === initialTemplateId)
              : undefined;
            if (active && matched) {
              handleApplyPersonalTemplate(matched);
              applied = true;
            }
          }
        } catch {
          // Fall back to private browser storage if offline
        }

        if (!applied) {
          try {
            const raw = window.localStorage.getItem(
              "everletter:personal-templates"
            );
            if (raw) {
              const parsed = JSON.parse(raw) as PersonalTemplateRecord[];
              const matched = Array.isArray(parsed)
                ? parsed.find((item) => item.id === initialTemplateId)
                : undefined;
              if (active && matched) {
                handleApplyPersonalTemplate(matched);
              }
            }
          } catch {
            // Ignore malformed cache
          }
        }

        if (active) {
          setHydrated(true);
        }
        return;
      }

      if (!initialOccasionSlug && !initialPresetSlug) {
        try {
          const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as Partial<LetterDraftPayload>;
            const isAlreadyCompleted =
              parsed.status === "sent" ||
              parsed.deliveryStatus === "delivered" ||
              parsed.deliveryStatus === "scheduled" ||
              parsed.deliveryStatus === "processing";
            if (isAlreadyCompleted) {
              // Never lock /create behind a previously sent or scheduled letter
              window.localStorage.removeItem(DRAFT_STORAGE_KEY);
            } else {
              applyDraftPayload(parsed);
            }
          }
        } catch {
          // Ignore malformed stored drafts
        }
      }

      if (active) {
        setHydrated(true);
      }
    };

    void hydrate();
    return () => {
      active = false;
    };
  }, [
    applyDraftPayload,
    copy.draftLoadError,
    copy.draftLocalFallback,
    handleApplyPersonalTemplate,
    initialDraftId,
    initialOccasionSlug,
    initialPresetSlug,
    initialTemplateId,
  ]);

  // Persist local draft immediately & debounce-sync to authenticated cloud API
  useEffect(() => {
    if (!hydrated) {
      return;
    }

    const sanitizedMedia = mediaItems.filter(
      (item) => !item.url.startsWith("blob:")
    );

    const localPayload: LetterDraftPayload = {
      id: letterId,
      clientDraftKey,
      wizardStep: currentStep,
      maxCompletedStep,
      deliveryStatus,
      occasionSlug: selectedOccasionSlug,
      paperTone: theme.paperTone,
      recipientName,
      recipientEmail: recipientEmail.trim() || null,
      recipient,
      body,
      closing,
      sender,
      isAnonymous,
      musicProvider: selectedMusic?.provider ?? null,
      musicUrl: selectedMusic?.originalUrl ?? null,
      creationMode,
      presetSlug: selectedPresetSlug,
      theme,
      interactiveElements,
      mediaItems: sanitizedMedia,
      allowMediaDownloads,
      trackInteractions,
      notifyOnOpen,
      notifyRecipientOnDelivery,
      notifySenderOnDelivery,
      notifyOnDeliveryFailure,
      senderTimezone,
      scheduledAt: scheduledAt
        ? localDateTimeInputToUtcIso(scheduledAt, senderTimezone)
        : null,
      expiresAt: expiresAt
        ? localDateTimeInputToUtcIso(expiresAt, senderTimezone)
        : null,
      hasPassword: hasExistingPassword,
    };

    if (
      sentShareUrl ||
      deliveryStatus === "scheduled" ||
      deliveryStatus === "processing" ||
      deliveryStatus === "delivered"
    ) {
      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore storage removal errors
      }
      return;
    }

    try {
      window.localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify(localPayload)
      );
    } catch {
      // Ignore storage write errors
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSyncState("saving");
      try {
        const res = await fetch("/api/letters", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "save_draft",
            id: letterId,
            clientDraftKey,
            wizardStep: currentStep,
            occasionSlug: selectedOccasionSlug,
            creationMode,
            presetSlug: selectedPresetSlug,
            recipientName,
            recipientEmail: recipientEmail.trim() || null,
            recipient,
            body,
            closing,
            sender,
            isAnonymous,
            theme,
            interactiveElements,
            mediaItems: sanitizedMedia,
            allowMediaDownloads,
            musicUrl: selectedMusic?.originalUrl ?? null,
            trackInteractions,
            notifyOnOpen,
            notifyRecipientOnDelivery,
            notifySenderOnDelivery,
            notifyOnDeliveryFailure,
            senderTimezone,
            scheduledAt: scheduledAt
              ? localDateTimeInputToUtcIso(scheduledAt, senderTimezone)
              : null,
            expiresAt: expiresAt
              ? localDateTimeInputToUtcIso(expiresAt, senderTimezone)
              : null,
          }),
        });

        if (cancelled) return;

        if (res.ok) {
          const data = (await res.json()) as { letter?: LetterDraftPayload };
          if (data.letter?.id && data.letter.id !== letterId) {
            setLetterId(data.letter.id);
          }
          setSyncState("saved");
        } else if (res.status === 401 || res.status === 503) {
          setSyncState("local");
        } else {
          setSyncState("error");
        }
      } catch {
        if (!cancelled) {
          setSyncState("local");
        }
      }
    }, 650);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    allowMediaDownloads,
    body,
    clientDraftKey,
    closing,
    creationMode,
    currentStep,
    deliveryStatus,
    expiresAt,
    hasExistingPassword,
    hydrated,
    interactiveElements,
    isAnonymous,
    letterId,
    maxCompletedStep,
    mediaItems,
    notifyOnDeliveryFailure,
    notifyOnOpen,
    notifyRecipientOnDelivery,
    notifySenderOnDelivery,
    recipient,
    recipientEmail,
    recipientName,
    scheduledAt,
    selectedMusic,
    selectedOccasionSlug,
    selectedPresetSlug,
    sender,
    senderTimezone,
    sentShareUrl,
    theme,
    trackInteractions,
  ]);

  const activeOccasion = useMemo(
    () =>
      OCCASION_CATEGORIES.find((item) => item.slug === selectedOccasionSlug) ??
      OCCASION_CATEGORIES[0],
    [selectedOccasionSlug]
  );

  const wizardStages = useMemo(
    () => getGuidedWizardStages(locale),
    [locale]
  );

  const activeStage = useMemo(
    () =>
      wizardStages.find((stage) => stage.step === currentStep) ??
      wizardStages[0],
    [currentStep, wizardStages]
  );

  const activeOccasionDisplayName = useMemo(
    () => getOccasionDisplayName(activeOccasion, locale),
    [activeOccasion, locale]
  );

  const scrollToWizardTop = () => {
    if (
      typeof window === "undefined" ||
      typeof wizardTopRef.current?.scrollIntoView !== "function"
    ) {
      return;
    }
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")
      .matches;
    wizardTopRef.current.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "start",
    });
  };

  const goToStep = (nextStep: number) => {
    setStepError(null);
    setCurrentStep(nextStep);
    setMaxCompletedStep((prev) => Math.max(prev, nextStep));
    scrollToWizardTop();
  };

  const handleContinue = () => {
    const error = validateStepProgression(
      currentStep,
      {
        occasionSlug: selectedOccasionSlug,
        recipientName,
        recipient,
        sender,
        isAnonymous,
        body,
      },
      locale
    );
    if (error) {
      setStepError(error);
      return;
    }
    if (currentStep < wizardStages.length) {
      goToStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    setStepError(null);
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
      scrollToWizardTop();
    }
  };

  const getEditableSnapshot = useCallback(
    (): EditableHistorySnapshot => ({
      recipientName,
      recipient,
      salutationTouched,
      body,
      closing,
      sender,
      isAnonymous,
      theme,
    }),
    [body, closing, isAnonymous, recipient, recipientName, salutationTouched, sender, theme]
  );

  const applyEditableSnapshot = useCallback(
    (snap: EditableHistorySnapshot) => {
      setRecipientName(snap.recipientName);
      setRecipient(snap.recipient);
      setSalutationTouched(snap.salutationTouched);
      setBody(snap.body);
      setClosing(snap.closing);
      setSender(snap.sender);
      setIsAnonymous(snap.isAnonymous);
      setTheme(snap.theme);
    },
    []
  );

  const pushHistoryCheckpoint = useCallback(
    (groupKey?: string) => {
      const now = Date.now();
      const sameRecentGroup =
        Boolean(groupKey) &&
        lastHistoryGroupRef.current.key === groupKey &&
        now - lastHistoryGroupRef.current.at < 450;

      lastHistoryGroupRef.current = { key: groupKey ?? "", at: now };
      if (sameRecentGroup) {
        return;
      }

      const snapshot = getEditableSnapshot();
      setUndoStack((prev) => [...prev.slice(-39), snapshot]);
      setRedoStack([]);
    },
    [getEditableSnapshot]
  );

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const target = prev[prev.length - 1];
      const current = getEditableSnapshot();
      setRedoStack((r) => [...r.slice(-39), current]);
      applyEditableSnapshot(target);
      lastHistoryGroupRef.current = { key: "", at: 0 };
      return prev.slice(0, -1);
    });
  }, [applyEditableSnapshot, getEditableSnapshot]);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const target = prev[prev.length - 1];
      const current = getEditableSnapshot();
      setUndoStack((u) => [...u.slice(-39), current]);
      applyEditableSnapshot(target);
      lastHistoryGroupRef.current = { key: "", at: 0 };
      return prev.slice(0, -1);
    });
  }, [applyEditableSnapshot, getEditableSnapshot]);

  const handleSaveNow = useCallback(async () => {
    const sanitizedMedia = mediaItems.filter(
      (item) => !item.url.startsWith("blob:")
    );

    const localPayload: LetterDraftPayload = {
      id: letterId,
      clientDraftKey,
      wizardStep: currentStep,
      maxCompletedStep,
      deliveryStatus,
      occasionSlug: selectedOccasionSlug,
      paperTone: theme.paperTone,
      recipientName,
      recipientEmail: recipientEmail.trim() || null,
      recipient,
      body,
      closing,
      sender,
      isAnonymous,
      musicProvider: selectedMusic?.provider ?? null,
      musicUrl: selectedMusic?.originalUrl ?? null,
      creationMode,
      presetSlug: selectedPresetSlug,
      theme,
      interactiveElements,
      mediaItems: sanitizedMedia,
      allowMediaDownloads,
      trackInteractions,
      notifyOnOpen,
      notifyRecipientOnDelivery,
      notifySenderOnDelivery,
      notifyOnDeliveryFailure,
      senderTimezone,
      scheduledAt: scheduledAt
        ? localDateTimeInputToUtcIso(scheduledAt, senderTimezone)
        : null,
      expiresAt: expiresAt
        ? localDateTimeInputToUtcIso(expiresAt, senderTimezone)
        : null,
      hasPassword: hasExistingPassword,
    };

    try {
      window.localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify(localPayload)
      );
    } catch {
      // Ignore storage write errors
    }

    if (
      sentShareUrl ||
      deliveryStatus === "scheduled" ||
      deliveryStatus === "processing" ||
      deliveryStatus === "delivered"
    ) {
      return;
    }

    setSyncState("saving");
    try {
      const res = await fetch("/api/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_draft",
          id: letterId,
          clientDraftKey,
          wizardStep: currentStep,
          occasionSlug: selectedOccasionSlug,
          creationMode,
          presetSlug: selectedPresetSlug,
          recipientName,
          recipientEmail: recipientEmail.trim() || null,
          recipient,
          body,
          closing,
          sender,
          isAnonymous,
          theme,
          interactiveElements,
          mediaItems: sanitizedMedia,
          allowMediaDownloads,
          musicUrl: selectedMusic?.originalUrl ?? null,
          trackInteractions,
          notifyOnOpen,
          notifyRecipientOnDelivery,
          notifySenderOnDelivery,
          notifyOnDeliveryFailure,
          senderTimezone,
          scheduledAt: scheduledAt
            ? localDateTimeInputToUtcIso(scheduledAt, senderTimezone)
            : null,
          expiresAt: expiresAt
            ? localDateTimeInputToUtcIso(expiresAt, senderTimezone)
            : null,
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { letter?: LetterDraftPayload };
        if (data.letter?.id && data.letter.id !== letterId) {
          setLetterId(data.letter.id);
        }
        setSyncState("saved");
      } else if (res.status === 401 || res.status === 503) {
        setSyncState("local");
      } else {
        setSyncState("error");
      }
    } catch {
      setSyncState("local");
    }
  }, [
    allowMediaDownloads,
    body,
    clientDraftKey,
    closing,
    creationMode,
    currentStep,
    deliveryStatus,
    expiresAt,
    hasExistingPassword,
    interactiveElements,
    isAnonymous,
    letterId,
    maxCompletedStep,
    mediaItems,
    notifyOnDeliveryFailure,
    notifyOnOpen,
    notifyRecipientOnDelivery,
    notifySenderOnDelivery,
    recipient,
    recipientEmail,
    recipientName,
    scheduledAt,
    selectedMusic,
    selectedOccasionSlug,
    selectedPresetSlug,
    sender,
    senderTimezone,
    sentShareUrl,
    theme,
    trackInteractions,
  ]);

  const handleRecipientNameChange = useCallback(
    (nextName: string) => {
      pushHistoryCheckpoint("recipient-name");
      setRecipientName(nextName);
      setStepError(null);
      if (!salutationTouched) {
        if (nextName.trim()) {
          setRecipient(
            locale === "fil"
              ? `Mahal kong ${nextName.trim()},`
              : `Dear ${nextName.trim()},`
          );
        } else {
          setRecipient(copy.defaultSalutation);
        }
      }
    },
    [copy.defaultSalutation, locale, pushHistoryCheckpoint, salutationTouched]
  );

  const handleSelectOccasion = (slug: string) => {
    const found = OCCASION_CATEGORIES.find((item) => item.slug === slug);
    setSelectedOccasionSlug(slug);
    setStepError(null);
    if (found) {
      setOccasionName(found.name);
      if (creationMode === "custom" && !body.trim()) {
        pushHistoryCheckpoint();
        setBody(found.sampleExcerpt);
      }
    }
  };

  const handleSelectPreset = (preset: ExperiencePreset) => {
    if (body.trim() && body !== preset.body) {
      setPreviousWritingSnapshot({
        recipient,
        body,
        closing,
        creationMode,
        presetSlug: selectedPresetSlug,
      });
    }
    setCreationMode("preset");
    setSelectedPresetSlug(preset.slug);
    setOccasionName(preset.occasion);
    const matchingCategory = OCCASION_CATEGORIES.find(
      (item) => item.name === preset.occasion
    );
    if (matchingCategory) {
      setSelectedOccasionSlug(matchingCategory.slug);
    }
    setTheme({ ...preset.theme });
    if (!recipientName.trim() && !salutationTouched) {
      setRecipient(preset.recipient);
    }
    setBody(preset.body);
    setClosing(preset.closing);
    if (
      !sender.trim() ||
      sender === "Always yours" ||
      sender === "Your friend" ||
      sender === "Laging sa iyo" ||
      sender === "Ang iyong kaibigan"
    ) {
      setSender(preset.sender);
    }
    setInteractiveElements(
      preset.interactiveElements.map((item) => ({ ...item }))
    );
  };

  const handleRestorePreviousWriting = () => {
    if (!previousWritingSnapshot) return;
    setRecipient(previousWritingSnapshot.recipient);
    setBody(previousWritingSnapshot.body);
    setClosing(previousWritingSnapshot.closing);
    setCreationMode(previousWritingSnapshot.creationMode);
    setSelectedPresetSlug(previousWritingSnapshot.presetSlug);
    setPreviousWritingSnapshot(null);
  };

  const handleStartFresh = () => {
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }
    const freshPreset = EXPERIENCE_PRESETS[0];
    setCurrentStep(1);
    setMaxCompletedStep(1);
    setStepError(null);
    setLetterId(undefined);
    setClientDraftKey(generateUuidV4());
    setSyncState("local");
    setSelectedOccasionSlug(OCCASION_CATEGORIES[0].slug);
    setOccasionName(OCCASION_CATEGORIES[0].name);
    setCreationMode("preset");
    setSelectedPresetSlug(freshPreset.slug);
    setRecipientName("");
    setRecipient(freshPreset.recipient);
    setSalutationTouched(false);
    setBody(freshPreset.body);
    setClosing(freshPreset.closing);
    setSender(freshPreset.sender);
    setIsAnonymous(false);
    setTheme({ ...freshPreset.theme });
    setInteractiveElements(
      freshPreset.interactiveElements.map((item) => ({ ...item }))
    );
    setMediaItems([]);
    setAllowMediaDownloads(true);
    setSelectedMusic(null);
    setTrackInteractions(false);
    setNotifyOnOpen(true);
    setRecipientEmail("");
    setNotifyRecipientOnDelivery(true);
    setNotifySenderOnDelivery(true);
    setNotifyOnDeliveryFailure(true);
    setSenderTimezone(getLocalTimeZone());
    setDeliveryStatus("draft");
    setJustCompletedAction(null);
    setScheduledAt("");
    setExpiresAt("");
    setLetterPassword("");
    setHasExistingPassword(false);
    setClearPassword(false);
    setPreviewEvents([]);
    setPreviousWritingSnapshot(null);
    setPreviewingPreset(null);
    setSentShareUrl(null);
    setSendError(null);
    setRequiresAuth(false);
    scrollToWizardTop();
  };

  const handleSelectBlank = () => {
    setCreationMode("custom");
    setSelectedPresetSlug(null);
    setTheme({ ...DEFAULT_EXPERIENCE_THEME });
    if (!recipientName.trim()) {
      setRecipient(copy.defaultSalutation);
    }
    setClosing(copy.defaultBlankClosing);
    if (!sender.trim()) {
      setSender(copy.defaultBlankSender);
    }
    setInteractiveElements([]);
    setMediaItems([]);
  };

  const recordPreviewEvent = useCallback(
    (event: {
      elementId: string;
      elementType: InteractiveElementType | "letter";
      interactionKind: string;
      responseText?: string;
    }) => {
      if (!trackInteractions) {
        return;
      }

      setPreviewEvents((prev) => [
        {
          id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          letterId: "studio-preview",
          elementId: event.elementId,
          elementType: event.elementType,
          interactionKind: event.interactionKind,
          responseText: event.responseText,
          createdAt: new Date().toISOString(),
        },
        ...prev.slice(0, 29),
      ]);
    },
    [trackInteractions]
  );

  const handleSendLetter = async () => {
    setSending(true);
    setSendError(null);
    setRequiresAuth(false);

    try {
      const utcScheduledAt = scheduledAt
        ? localDateTimeInputToUtcIso(scheduledAt, senderTimezone)
        : null;
      const utcExpiresAt = expiresAt
        ? localDateTimeInputToUtcIso(expiresAt, senderTimezone)
        : null;

      const res = await fetch("/api/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send",
          id: letterId,
          clientDraftKey,
          wizardStep: 7,
          occasionSlug: selectedOccasionSlug,
          creationMode,
          presetSlug: selectedPresetSlug,
          recipientName,
          recipientEmail: recipientEmail.trim() || null,
          recipient,
          body,
          closing,
          sender,
          isAnonymous,
          theme,
          interactiveElements,
          mediaItems: mediaItems.filter(
            (item) => !item.url.startsWith("blob:")
          ),
          allowMediaDownloads,
          musicUrl: selectedMusic?.originalUrl ?? null,
          trackInteractions,
          notifyOnOpen,
          notifyRecipientOnDelivery,
          notifySenderOnDelivery,
          notifyOnDeliveryFailure,
          senderTimezone,
          scheduledAt: utcScheduledAt,
          expiresAt: utcExpiresAt,
          letterPassword: letterPassword.trim() || undefined,
          clearPassword,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        letter?: LetterDraftPayload;
        shareUrl?: string | null;
        scheduledDelivery?: boolean;
        deliveryStatus?: LetterDeliveryStatus;
      };

      if (res.status === 401) {
        setRequiresAuth(true);
        setSendError(copy.signInToSendError);
        return;
      }

      if (!res.ok) {
        setSendError(data.error || copy.sendFailedError);
        return;
      }

      if (data.letter?.id) {
        setLetterId(data.letter.id);
      }

      const nextStatus: LetterDeliveryStatus =
        data.deliveryStatus ??
        data.letter?.deliveryStatus ??
        (data.scheduledDelivery ? "scheduled" : "delivered");
      setDeliveryStatus(nextStatus);

      if (data.scheduledDelivery || nextStatus === "scheduled") {
        try {
          window.localStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {
          // Ignore storage removal errors
        }
        setSentShareUrl(null);
        setJustCompletedAction("scheduled");
        setSyncState("saved");
      } else if (data.shareUrl) {
        try {
          window.localStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {
          // Ignore storage removal errors
        }
        setSentShareUrl(data.shareUrl);
        setJustCompletedAction("sent");
        setSyncState("saved");
      }
    } catch {
      setSendError(copy.networkSendError);
    } finally {
      setSending(false);
    }
  };

  const studioDraft: CustomLetterDraft = {
    id: letterId ?? selectedPresetSlug ?? "studio-custom",
    creationMode,
    presetSlug: selectedPresetSlug,
    occasion: occasionName,
    theme,
    recipient,
    body,
    closing,
    sender: isAnonymous ? copy.anonymousSenderFallback : sender,
    interactiveElements,
    mediaItems,
    music: selectedMusic,
    trackInteractions,
  };

  const safePreviewMedia = mediaItems.filter((item) =>
    isSafeStudioMediaUrl(item.url, true)
  );

  const writingPrompts = [
    {
      label: copy.promptWarmOpeningLabel,
      text: copy.promptWarmOpeningText,
    },
    {
      label: `${activeOccasionDisplayName} ${copy.promptSampleSuffix}`,
      text: activeOccasion.sampleExcerpt,
    },
    {
      label: copy.promptClosingLabel,
      text: copy.promptClosingText,
    },
  ];

  const trimmedBody = body.trim();
  const wordCount = trimmedBody ? trimmedBody.split(/\s+/).length : 0;
  const charCount = trimmedBody.length;
  const resolvedSalutation =
    recipient ||
    (recipientName
      ? locale === "fil"
        ? `Mahal kong ${recipientName},`
        : `Dear ${recipientName},`
      : copy.defaultSalutation);
  const resolvedSender = isAnonymous
    ? copy.anonymousSenderFallback
    : sender || copy.defaultBlankSender;
  const resolvedClosing = closing || copy.defaultBlankClosing;
  const liveDateLabel = new Date().toLocaleDateString(
    locale === "fil" ? "en-PH" : "en-US",
    { year: "numeric", month: "short", day: "numeric" }
  );

  const renderStationeryStageCard = () => (
    <div className="space-y-3.5">
      {/* Live Preview View Switcher: Letter vs Envelope Back vs Envelope Front */}
      <div
        role="tablist"
        aria-label={
          locale === "fil" ? "Tingnan ang sobre o liham" : "Stationery preview view"
        }
        className="grid grid-cols-3 gap-1 rounded-xl border border-[#c8a26b]/25 bg-[#fffcf8] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={livePreviewTab === "letter"}
          onClick={() => setLivePreviewTab("letter")}
          className={`min-h-[40px] whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${
            livePreviewTab === "letter"
              ? "bg-[#9b3b54] text-[#fcf8f3]"
              : "text-[#5e4b51] hover:text-[#2d1f24]"
          }`}
        >
          {copy.theme.previewTabLetter}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={livePreviewTab === "envelope-back"}
          onClick={() => setLivePreviewTab("envelope-back")}
          className={`min-h-[40px] whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${
            livePreviewTab === "envelope-back"
              ? "bg-[#9b3b54] text-[#fcf8f3]"
              : "text-[#5e4b51] hover:text-[#2d1f24]"
          }`}
        >
          {copy.theme.previewTabBack}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={livePreviewTab === "envelope-front"}
          onClick={() => setLivePreviewTab("envelope-front")}
          className={`min-h-[40px] whitespace-nowrap rounded-lg px-2 py-1 text-xs font-semibold transition-colors ${
            livePreviewTab === "envelope-front"
              ? "bg-[#9b3b54] text-[#fcf8f3]"
              : "text-[#5e4b51] hover:text-[#2d1f24]"
          }`}
        >
          {copy.theme.previewTabFront}
        </button>
      </div>

      {livePreviewTab === "letter" ? (
        <LetterPaper theme={theme} compact>
          <LetterContent
            theme={theme}
            occasionLabel={activeOccasionDisplayName}
            sentAtLabel={liveDateLabel}
            salutation={resolvedSalutation}
            body={body}
            placeholderBody={copy.letterPlaceholder}
            compact
            asHeading="p"
          />
          <LetterSignature
            theme={theme}
            closing={resolvedClosing}
            sender={resolvedSender}
            compact
          />
        </LetterPaper>
      ) : (
        <div className="space-y-2.5 pt-1">
          <Envelope
            styleConfig={theme.envelopeStyle}
            side={livePreviewTab === "envelope-front" ? "front" : "back"}
            occasionLabel={activeOccasionDisplayName}
            recipientLabel={recipientName.trim() || resolvedSalutation}
            senderLabel={resolvedSender}
            isFlapOpen={livePreviewTab === "envelope-back" && liveFlapOpen}
            interactiveSeal={livePreviewTab === "envelope-back"}
            sealAriaLabel={copy.theme.tapSealTestHint}
            onSealClick={() => setLiveFlapOpen((prev) => !prev)}
            statusLine={
              livePreviewTab === "envelope-back"
                ? copy.theme.tapSealTestHint
                : undefined
            }
          />
        </div>
      )}
    </div>
  );

  const renderLivePaperPreview = () => (
    <aside
      aria-label={copy.livePaperHeading}
      className="rounded-3xl border border-[#c8a26b]/35 bg-[#f6efe6]/85 p-4 sm:p-5 space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#856f76]">
        <span>{copy.livePaperHeading}</span>
        <span className="text-[11px] font-medium normal-case tracking-normal text-[#5e4b51]">
          {activeOccasionDisplayName}
        </span>
      </div>

      {renderStationeryStageCard()}
    </aside>
  );

  const previewModal = (fullScreenOpen || previewingPreset) && (
    <CinematicPreviewTheater
      letter={
        previewingPreset
          ? {
              id: `preset-preview-${previewingPreset.slug}`,
              occasionName: previewingPreset.occasion,
              sender: previewingPreset.sender,
              recipient: previewingPreset.recipient,
              closing: previewingPreset.closing,
              sentAtLabel: new Date().toLocaleDateString(
                locale === "fil" ? "en-PH" : "en-US",
                {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                }
              ),
              paperTone: previewingPreset.theme.paperTone,
              body: previewingPreset.body,
              photos: [],
              mediaItems: [],
              music: null,
              theme: previewingPreset.theme,
              interactiveElements: previewingPreset.interactiveElements,
              trackInteractions: false,
            }
          : {
              id: `studio-preview-${selectedPresetSlug ?? selectedOccasionSlug}`,
              occasionName: activeOccasionDisplayName,
              sender: isAnonymous
                ? copy.anonymousSenderFallback
                : sender || copy.defaultBlankSender,
              recipient:
                recipient ||
                (recipientName
                  ? locale === "fil"
                    ? `Mahal kong ${recipientName},`
                    : `Dear ${recipientName},`
                  : copy.defaultSalutation),
              closing: closing || copy.defaultBlankClosing,
              sentAtLabel: new Date().toLocaleDateString(
                locale === "fil" ? "en-PH" : "en-US",
                {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                }
              ),
              paperTone: theme.paperTone,
              body: body || "",
              photos: [],
              mediaItems: safePreviewMedia,
              allowMediaDownloads,
              music: selectedMusic,
              theme,
              interactiveElements,
              trackInteractions: false,
            }
      }
      letterTitle={
        previewingPreset
          ? previewingPreset.name
          : recipientName.trim()
            ? undefined
            : activeOccasion.sampleTitle
      }
      onExitPreview={() => {
        setFullScreenOpen(false);
        setPreviewingPreset(null);
      }}
      onBackToEdit={() => {
        setFullScreenOpen(false);
        setPreviewingPreset(null);
        if (workspaceMode === "2d" && currentStep === 7) {
          goToStep(4);
        }
      }}
    />
  );

  if (workspaceMode === "3d") {
    return (
      <>
        <WritingRoomExperience
          syncState={syncState}
          letterId={letterId}
          clientDraftKey={clientDraftKey}
          occasionSlug={selectedOccasionSlug}
          occasionName={occasionName}
          creationMode={creationMode}
          presetSlug={selectedPresetSlug}
          recipientName={recipientName}
          recipientEmail={recipientEmail}
          recipient={recipient}
          body={body}
          closing={closing}
          sender={sender}
          isAnonymous={isAnonymous}
          theme={theme}
          interactiveElements={interactiveElements}
          mediaItems={mediaItems}
          allowMediaDownloads={allowMediaDownloads}
          selectedMusic={selectedMusic}
          trackInteractions={trackInteractions}
          previewEvents={previewEvents}
          notifyOnOpen={notifyOnOpen}
          notifyRecipientOnDelivery={notifyRecipientOnDelivery}
          notifySenderOnDelivery={notifySenderOnDelivery}
          notifyOnDeliveryFailure={notifyOnDeliveryFailure}
          senderTimezone={senderTimezone}
          deliveryStatus={deliveryStatus}
          justCompletedAction={justCompletedAction}
          scheduledAt={scheduledAt}
          expiresAt={expiresAt}
          letterPassword={letterPassword}
          hasExistingPassword={hasExistingPassword}
          clearPassword={clearPassword}
          studioDraft={studioDraft}
          sending={sending}
          sendError={sendError}
          requiresAuth={requiresAuth}
          sentShareUrl={sentShareUrl}
          canUndo={undoStack.length > 0}
          canRedo={redoStack.length > 0}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onSaveNow={() => void handleSaveNow()}
          onSwitchTo2D={() => setWorkspaceMode("2d")}
          onOpenPreview={() => setFullScreenOpen(true)}
          onSelectOccasion={handleSelectOccasion}
          onChangeRecipientName={handleRecipientNameChange}
          onChangeRecipientEmail={setRecipientEmail}
          onChangeRecipient={(next) => {
            pushHistoryCheckpoint("salutation");
            setRecipient(next);
            setSalutationTouched(true);
            setStepError(null);
          }}
          onChangeBody={(next) => {
            pushHistoryCheckpoint("body");
            setBody(next);
            setStepError(null);
          }}
          onChangeClosing={(next) => {
            pushHistoryCheckpoint("closing");
            setClosing(next);
          }}
          onChangeSender={(next) => {
            pushHistoryCheckpoint("sender");
            setSender(next);
            setStepError(null);
          }}
          onChangeAnonymous={(next) => {
            pushHistoryCheckpoint();
            setIsAnonymous(next);
            setStepError(null);
          }}
          onChangeTheme={(next) => {
            pushHistoryCheckpoint();
            setTheme(next);
          }}
          onSelectPreset={(preset) => {
            pushHistoryCheckpoint();
            handleSelectPreset(preset);
          }}
          onSelectBlank={() => {
            pushHistoryCheckpoint();
            handleSelectBlank();
          }}
          onPreviewPreset={(preset) => setPreviewingPreset(preset)}
          onApplyTemplate={(tpl) => {
            pushHistoryCheckpoint();
            handleApplyPersonalTemplate(tpl);
          }}
          onChangeInteractiveElements={setInteractiveElements}
          onChangeMediaItems={setMediaItems}
          onChangeSelectedMusic={setSelectedMusic}
          onToggleTracking={setTrackInteractions}
          onClearPreviewEvents={() => setPreviewEvents([])}
          onRecordPreviewEvent={recordPreviewEvent}
          onToggleNotifyOnOpen={setNotifyOnOpen}
          onToggleNotifyRecipientOnDelivery={setNotifyRecipientOnDelivery}
          onToggleNotifySenderOnDelivery={setNotifySenderOnDelivery}
          onToggleNotifyOnDeliveryFailure={setNotifyOnDeliveryFailure}
          onToggleAllowMediaDownloads={setAllowMediaDownloads}
          onChangeScheduledAt={setScheduledAt}
          onChangeExpiresAt={setExpiresAt}
          onChangeLetterPassword={setLetterPassword}
          onToggleClearPassword={setClearPassword}
          onSendLetter={handleSendLetter}
          onJumpToStepIn2D={(step) => {
            setWorkspaceMode("2d");
            goToStep(step);
          }}
        />
        {previewModal}
      </>
    );
  }

  const wizardContent = (
    <div ref={wizardTopRef} className="space-y-6 pb-36 lg:pb-24">
      {/* Progress & Stage Stepper */}
      <WizardProgress
        currentStep={currentStep}
        maxCompletedStep={maxCompletedStep}
        syncState={syncState}
        onSelectStep={(step) => goToStep(step)}
        onStartFresh={handleStartFresh}
        onEnter3DRoom={() => setWorkspaceMode("3d")}
      />

      {/* Contextual Stage Live Hint */}
      <WizardLiveHintCard
        stage={activeStage}
        dismissed={dismissedHints.includes(activeStage.step)}
        onDismiss={(step) =>
          setDismissedHints((prev) =>
            prev.includes(step) ? prev : [...prev, step]
          )
        }
      />

      {loadingCloudDraft && (
        <div className="rounded-2xl border border-[#c8a26b]/30 bg-[#fffcf8] p-5 text-sm text-[#5e4b51]">
          {copy.restoringDraft}
        </div>
      )}

      {draftLoadError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#9b3b54]/30 bg-[#fdf3f4] p-4 text-sm text-[#7c2b41]"
        >
          {draftLoadError}
        </div>
      )}

      {!dismissedQueryNotice &&
        (isInvalidPresetParam || isInvalidOccasionParam) && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c8a26b]/45 bg-[#fdf6ef] px-4 py-3 text-xs text-[#5e4b51]"
          >
            <span>
              {isInvalidPresetParam
                ? `${copy.invalidPresetNotice} (${trimmedPresetSlug})`
                : `${copy.invalidOccasionNotice} (${trimmedOccasionSlug})`}
            </span>
            <button
              type="button"
              onClick={() => setDismissedQueryNotice(true)}
              className="inline-flex min-h-[40px] items-center rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-1 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
            >
              {copy.dismissNoticeBtn}
            </button>
          </div>
        )}

      {stepError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#9b3b54]/35 bg-[#fdf3f4] px-4 py-3 text-sm font-medium text-[#7c2b41]"
        >
          {stepError}
        </div>
      )}

      {/* Stage Body */}
      <div
        key={currentStep}
        className="transition-opacity duration-200 motion-reduce:transition-none"
      >
        {/* STAGE 1: OCCASION */}
        {currentStep === 1 && (
          <section
            aria-label={copy.stage1Label}
            className="rounded-3xl border border-[#c8a26b]/30 bg-[#fffcf8] p-5 sm:p-7"
          >
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#c8a26b]/20 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9b3b54]">
                  {copy.stage1Heading}
                </p>
                <p className="mt-1 text-sm text-[#5e4b51]">
                  {copy.stage1Sub}
                </p>
              </div>
              <FeatureHintTooltip
                label={copy.stage1TipLabel}
                explanation={copy.stage1TipText}
              />
            </div>

            <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {OCCASION_CATEGORIES.map((item) => {
                const isSelected = selectedOccasionSlug === item.slug;
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => handleSelectOccasion(item.slug)}
                    aria-pressed={isSelected}
                    className={`flex min-h-[44px] flex-col justify-between rounded-2xl border p-4 text-left transition-all ${
                      isSelected
                        ? "border-[#9b3b54] bg-[#fdf3f4] ring-1 ring-[#9b3b54]/25"
                        : "border-[#c8a26b]/30 bg-white/80 hover:border-[#9b3b54]/45"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#c8a26b]/35"
                          style={{
                            backgroundColor: item.paperBg,
                            color: item.accentColor,
                          }}
                          aria-hidden="true"
                        >
                          <OccasionIcon
                            slugOrName={item.slug}
                            className="h-4.5 w-4.5"
                          />
                        </span>
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#9b3b54] px-2 py-0.5 text-[10px] font-semibold text-[#fcf8f3]">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            <span>{copy.selectedBadge}</span>
                          </span>
                        )}
                      </div>
                      <h3 className="font-display mt-2.5 text-xl font-semibold text-[#2d1f24]">
                        {getOccasionDisplayName(item, locale)}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#5e4b51]">
                        {getOccasionTagline(item, locale)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* STAGE 2: RECIPIENT & SENDER DETAILS */}
        {currentStep === 2 && (
          <section
            aria-label={copy.stage2Label}
            className="mx-auto max-w-3xl rounded-3xl border border-[#c8a26b]/30 bg-[#fffcf8] p-5 sm:p-7 space-y-5"
          >
            <div className="border-b border-[#c8a26b]/20 pb-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9b3b54]">
                {copy.stage2Heading}
              </p>
              <p className="mt-1 text-sm text-[#5e4b51]">{copy.stage2Sub}</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="recipient-name"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]"
                >
                  {copy.recipientNameLabel}
                </label>
                <input
                  id="recipient-name"
                  type="text"
                  value={recipientName}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setRecipientName(nextName);
                    setStepError(null);
                    if (!salutationTouched) {
                      if (nextName.trim()) {
                        setRecipient(
                          locale === "fil"
                            ? `Mahal kong ${nextName.trim()},`
                            : `Dear ${nextName.trim()},`
                        );
                      } else {
                        setRecipient(copy.defaultSalutation);
                      }
                    }
                  }}
                  maxLength={80}
                  placeholder={copy.recipientNamePlaceholder}
                  className="mt-2 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none focus:ring-2 focus:ring-[#b8536b]/25"
                />
              </div>

              <div>
                <label
                  htmlFor="letter-salutation"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]"
                >
                  {copy.salutationLabel}
                </label>
                <input
                  id="letter-salutation"
                  type="text"
                  value={recipient}
                  onChange={(e) => {
                    setRecipient(e.target.value);
                    setSalutationTouched(true);
                    setStepError(null);
                  }}
                  maxLength={80}
                  placeholder={copy.salutationPlaceholder}
                  className="mt-2 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none focus:ring-2 focus:ring-[#b8536b]/25"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="letter-closing"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]"
                >
                  {copy.closingLabel}
                </label>
                <input
                  id="letter-closing"
                  type="text"
                  value={closing}
                  onChange={(e) => setClosing(e.target.value)}
                  maxLength={60}
                  placeholder={copy.closingPlaceholder}
                  className="mt-2 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none focus:ring-2 focus:ring-[#b8536b]/25"
                />
              </div>

              <div>
                <label
                  htmlFor="letter-sender"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]"
                >
                  {copy.signatureLabel}
                </label>
                <input
                  id="letter-sender"
                  type="text"
                  disabled={isAnonymous}
                  value={isAnonymous ? copy.anonymousSenderFallback : sender}
                  onChange={(e) => {
                    setSender(e.target.value);
                    setStepError(null);
                  }}
                  maxLength={60}
                  placeholder={copy.signaturePlaceholder}
                  className="mt-2 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none focus:ring-2 focus:ring-[#b8536b]/25 disabled:bg-[#f6efe6] disabled:text-[#856f76]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c8a26b]/25 bg-[#f6efe6]/55 p-4">
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-3 text-sm font-medium text-[#2d1f24]">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => {
                    setIsAnonymous(e.target.checked);
                    setStepError(null);
                  }}
                  className="h-5 w-5 accent-[#9b3b54]"
                />
                <span>{copy.anonymousLabel}</span>
              </label>
              <FeatureHintTooltip
                label={copy.anonymousTooltipLabel}
                explanation={copy.anonymousTooltipText}
              />
            </div>
          </section>
        )}

        {/* STAGE 3: EXPERIENCE SELECTION */}
        {currentStep === 3 && (
          <section aria-label={copy.stage3Label} className="space-y-6">
            <PresetGallery
              creationMode={creationMode}
              selectedPresetSlug={selectedPresetSlug}
              onSelectBlank={handleSelectBlank}
              onSelectPreset={handleSelectPreset}
              onPreviewPreset={(preset) => setPreviewingPreset(preset)}
            />

            {previousWritingSnapshot && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c8a26b]/45 bg-[#fdf6ef] px-4 py-3 text-xs text-[#2d1f24]">
                <span>{copy.restorePrevWriting}</span>
                <button
                  type="button"
                  onClick={handleRestorePreviousWriting}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#9b3b54]/40 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.restorePrevBtn}</span>
                </button>
              </div>
            )}

            <PersonalTemplatesDrawer
              draft={studioDraft}
              onApplyTemplate={handleApplyPersonalTemplate}
            />
          </section>
        )}

        {/* STAGE 4: WRITE THE LETTER */}
        {currentStep === 4 && (
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            <section
              aria-label={copy.stage4Label}
              className="lg:col-span-7 rounded-3xl border border-[#c8a26b]/30 bg-[#fffcf8] p-5 sm:p-7 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c8a26b]/20 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9b3b54]">
                    {activeOccasionDisplayName}
                  </p>
                  <p className="mt-0.5 text-sm text-[#5e4b51]">
                    {copy.stage4Sub}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-[#5e4b51] tabular-nums">
                    {copy.wordAndCharCount(wordCount, charCount)}
                  </span>
                  {charCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setBody("");
                        setStepError(null);
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#c8a26b]/35 bg-white px-3 py-1 text-xs font-medium text-[#7c2b41] hover:bg-[#fdf3f4]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copy.clearBodyBtn}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setMobilePreviewOpen(true)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#9b3b54]/35 bg-[#fdf3f4] px-3.5 py-1.5 text-xs font-semibold text-[#7c2b41] hover:bg-[#f7dfe3]/60 lg:hidden"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.mobilePreviewOpenBtn}</span>
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="write-salutation"
                    className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]"
                  >
                    {copy.salutationLabel}
                  </label>
                  <input
                    id="write-salutation"
                    type="text"
                    value={recipient}
                    onChange={(e) => {
                      setRecipient(e.target.value);
                      setSalutationTouched(true);
                    }}
                    maxLength={80}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3.5 py-2 text-base sm:text-sm text-[#2d1f24]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="write-closing"
                    className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]"
                  >
                    {copy.closingLabel}
                  </label>
                  <input
                    id="write-closing"
                    type="text"
                    value={closing}
                    onChange={(e) => setClosing(e.target.value)}
                    maxLength={60}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3.5 py-2 text-base sm:text-sm text-[#2d1f24]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="letter-body"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]"
                >
                  {copy.yourLetterLabel}
                </label>
                <textarea
                  id="letter-body"
                  rows={8}
                  value={body}
                  onChange={(e) => {
                    setBody(e.target.value);
                    setStepError(null);
                  }}
                  maxLength={8000}
                  placeholder={copy.letterPlaceholder}
                  className="mt-2 w-full rounded-2xl border border-[#c8a26b]/40 bg-white p-4 font-display text-base sm:text-lg leading-relaxed text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none focus:ring-2 focus:ring-[#b8536b]/25"
                />
              </div>

              {/* Gentle Writing Prompts */}
              <div className="rounded-2xl border border-[#c8a26b]/25 bg-[#f6efe6]/60 p-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.15em] text-[#7c2b41]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.promptsHeading}</span>
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {writingPrompts.map((prompt) => (
                    <button
                      key={prompt.label}
                      type="button"
                      onClick={() =>
                        setBody((prev) =>
                          prev.trim()
                            ? `${prev.trim()}\n\n${prompt.text}`
                            : prompt.text
                        )
                      }
                      className="min-h-[44px] rounded-xl border border-[#c8a26b]/40 bg-[#fffcf8] px-3.5 py-2 text-xs font-medium text-[#5e4b51] transition-colors hover:border-[#9b3b54]/50 hover:text-[#2d1f24]"
                    >
                      + {prompt.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-6">
              {renderLivePaperPreview()}
            </div>
          </div>
        )}

        {/* STAGE 5: PERSONALIZATION & MEDIA (OPTIONAL) */}
        {currentStep === 5 && (
          <section aria-label={copy.stage5Label} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c8a26b]/30 bg-[#fffcf8] px-5 py-3.5">
              <p className="text-xs leading-relaxed text-[#5e4b51]">
                {copy.stage5Bar}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobilePreviewOpen(true)}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#9b3b54]/35 bg-[#fdf3f4] px-3.5 py-1.5 text-xs font-semibold text-[#7c2b41] hover:bg-[#f7dfe3]/60 lg:hidden"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.mobilePreviewOpenBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(6)}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#c8a26b]/45 bg-[#fdf6ef] px-4 py-1.5 text-xs font-semibold text-[#7c2b41] hover:bg-[#f7dfe3]/50"
                >
                  <Forward className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.skipToMoments}</span>
                </button>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
              <div className="space-y-5 lg:col-span-7">
                <ThemeCustomizer
                  theme={theme}
                  onChange={setTheme}
                  activeTab={customizerFocusTab}
                  onChangeTab={(nextTab) => {
                    setCustomizerFocusTab(nextTab);
                    if (nextTab === "envelope") {
                      setLivePreviewTab((prev) =>
                        prev === "letter" ? "envelope-back" : prev
                      );
                    } else if (nextTab === "letter") {
                      setLivePreviewTab("letter");
                    }
                  }}
                />

                <MediaAttachmentsEditor
                  items={mediaItems}
                  onChange={setMediaItems}
                  letterId={letterId}
                  clientDraftKey={clientDraftKey}
                  allowMediaDownloads={allowMediaDownloads}
                  onToggleAllowMediaDownloads={setAllowMediaDownloads}
                />

                <div className="space-y-2">
                  <MusicLinkPicker
                    value={selectedMusic}
                    onChange={setSelectedMusic}
                  />
                  <div className="px-1">
                    <FeatureHintTooltip
                      label={copy.musicHintLabel}
                      explanation={copy.musicHintText}
                      example="https://open.spotify.com/track/..."
                    />
                  </div>
                </div>
              </div>

              <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-6">
                {renderLivePaperPreview()}
              </div>
            </div>
          </section>
        )}

        {/* STAGE 6: INTERACTIVE MOMENTS (OPTIONAL) */}
        {currentStep === 6 && (
          <section aria-label={copy.stage6Label} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#c8a26b]/30 bg-[#fffcf8] px-5 py-3.5">
              <p className="text-xs leading-relaxed text-[#5e4b51]">
                {copy.stage6Bar}
              </p>
              <button
                type="button"
                onClick={() => goToStep(7)}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#c8a26b]/45 bg-[#fdf6ef] px-4 py-1.5 text-xs font-semibold text-[#7c2b41] hover:bg-[#f7dfe3]/50"
              >
                <Forward className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.skipToSend}</span>
              </button>
            </div>

            <SmartSuggestions
              occasionSlug={selectedOccasionSlug}
              occasionName={activeOccasionDisplayName}
              presetSlug={selectedPresetSlug}
              elements={interactiveElements}
              onAddSuggestion={(element) =>
                setInteractiveElements((prev) => [...prev, element])
              }
            />

            <InteractiveElementsBuilder
              elements={interactiveElements}
              onChange={setInteractiveElements}
            />
          </section>
        )}

        {/* STAGE 7: PREVIEW, DELIVERY SETTINGS & SENDING */}
        {currentStep === 7 && (
          <WizardStepSend
            occasionSlug={selectedOccasionSlug}
            occasionName={activeOccasionDisplayName}
            recipientName={recipientName}
            recipientEmail={recipientEmail}
            onChangeRecipientEmail={setRecipientEmail}
            recipient={recipient}
            body={body}
            closing={closing}
            sender={sender}
            isAnonymous={isAnonymous}
            theme={theme}
            interactiveElements={interactiveElements}
            mediaItems={mediaItems}
            selectedMusic={selectedMusic}
            trackInteractions={trackInteractions}
            onToggleTracking={setTrackInteractions}
            previewEvents={previewEvents}
            onClearPreviewEvents={() => setPreviewEvents([])}
            onRecordPreviewEvent={recordPreviewEvent}
            notifyOnOpen={notifyOnOpen}
            onToggleNotifyOnOpen={setNotifyOnOpen}
            notifyRecipientOnDelivery={notifyRecipientOnDelivery}
            onToggleNotifyRecipientOnDelivery={setNotifyRecipientOnDelivery}
            notifySenderOnDelivery={notifySenderOnDelivery}
            onToggleNotifySenderOnDelivery={setNotifySenderOnDelivery}
            notifyOnDeliveryFailure={notifyOnDeliveryFailure}
            onToggleNotifyOnDeliveryFailure={setNotifyOnDeliveryFailure}
            senderTimezone={senderTimezone}
            deliveryStatus={deliveryStatus}
            justCompletedAction={justCompletedAction}
            allowMediaDownloads={allowMediaDownloads}
            onToggleAllowMediaDownloads={setAllowMediaDownloads}
            scheduledAt={scheduledAt}
            onChangeScheduledAt={setScheduledAt}
            expiresAt={expiresAt}
            onChangeExpiresAt={setExpiresAt}
            letterPassword={letterPassword}
            onChangeLetterPassword={setLetterPassword}
            hasExistingPassword={hasExistingPassword}
            clearPassword={clearPassword}
            onToggleClearPassword={setClearPassword}
            studioDraft={studioDraft}
            onApplyTemplate={handleApplyPersonalTemplate}
            onJumpToStep={(step) => goToStep(step)}
            onOpenFullScreen={() => setFullScreenOpen(true)}
            onSendLetter={handleSendLetter}
            sending={sending}
            sendError={sendError}
            requiresAuth={requiresAuth}
            sentShareUrl={sentShareUrl}
            onStartFresh={handleStartFresh}
          />
        )}
      </div>

      {/* Bottom Wizard Navigation Bar (Fixed Thumb-Zone on Mobile, Inline Card on Desktop) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#c8a26b]/35 bg-[#fffcf8]/95 px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:static lg:flex lg:flex-wrap lg:items-center lg:justify-between lg:gap-3 lg:rounded-3xl lg:border lg:bg-[#fffcf8] lg:px-5 lg:py-4 lg:backdrop-blur-none">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 lg:mx-0">
          <div>
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#c8a26b]/45 bg-white px-4 py-2 text-sm font-semibold text-[#2d1f24] transition-colors hover:border-[#9b3b54]/45 hover:bg-[#f7dfe3]/35"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{copy.backBtn}</span>
              </button>
            ) : (
              <span className="hidden text-xs text-[#856f76] sm:inline">
                {copy.stage1FooterNote}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {currentStep >= 4 && currentStep < 7 && (
              <button
                type="button"
                onClick={() => setFullScreenOpen(true)}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#c8a26b]/45 bg-white px-3.5 py-2 text-sm font-semibold text-[#7c2b41] transition-colors hover:border-[#9b3b54]/50 hover:bg-[#fdf3f4]"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>{copy.previewBtn}</span>
              </button>
            )}

            {activeStage.optional && currentStep < 7 && (
              <button
                type="button"
                onClick={() => goToStep(currentStep + 1)}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#c8a26b]/45 bg-[#fdf6ef] px-3.5 py-2 text-sm font-semibold text-[#7c2b41] transition-colors hover:bg-[#f7dfe3]/50"
              >
                <span>{copy.skipBtn}</span>
              </button>
            )}

            {currentStep < 7 && (
              <button
                type="button"
                onClick={handleContinue}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#9b3b54] px-5 py-2 text-sm font-semibold text-[#fcf8f3] transition-colors hover:bg-[#7c2b41]"
              >
                <span>{copy.continueBtn}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Live Stationery Preview Bottom Sheet */}
      {mobilePreviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.mobilePreviewTitle}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#2d1f24]/50 backdrop-blur-xs lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setMobilePreviewOpen(false);
            }
          }}
        >
          <div className="max-h-[85vh] w-full space-y-4 overflow-y-auto rounded-t-3xl border-t border-[#c8a26b]/40 bg-[#fffcf8] p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl">
            <div
              className="mx-auto h-1.5 w-10 rounded-full bg-[#c8a26b]/45"
              aria-hidden="true"
            />
            <div className="flex items-center justify-between gap-3 border-b border-[#c8a26b]/20 pb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9b3b54]">
                  {copy.livePaperHeading}
                </p>
                <h3 className="font-display text-xl font-semibold text-[#2d1f24]">
                  {copy.mobilePreviewTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setMobilePreviewOpen(false)}
                aria-label={copy.closeMobilePreviewAria}
                className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#c8a26b]/35 bg-white text-[#5e4b51] hover:bg-[#fdf3f4]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {renderStationeryStageCard()}

            <button
              type="button"
              onClick={() => setMobilePreviewOpen(false)}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#c8a26b]/40 bg-[#fdf6ef] px-4 py-2 text-xs font-semibold text-[#7c2b41] hover:bg-[#f7dfe3]/50"
            >
              {copy.dismissNoticeBtn}
            </button>
          </div>
        </div>
      )}

      {/* Optional Non-Obstructive Floating Help */}
      <WizardFloatingHelp
        stage={activeStage}
        dismissedCount={dismissedHints.length}
        onRestoreHints={() => setDismissedHints([])}
      />

      {previewModal}
    </div>
  );

  if (showStudioHeader) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <CreatePageHeader />
        {wizardContent}
      </div>
    );
  }

  return wizardContent;
}
