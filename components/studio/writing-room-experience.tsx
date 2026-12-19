"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  FlipHorizontal,
  Heart,
  Layers,
  MailOpen,
  Palette,
  PenLine,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Send,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
import { Envelope } from "@/components/artifact/envelope";
import { LetterContent } from "@/components/artifact/letter-content";
import { LetterPaper } from "@/components/artifact/letter-paper";
import { LetterSignature } from "@/components/artifact/letter-signature";
import { InteractiveElementsBuilder } from "@/components/studio/interactive-elements-builder";
import { MediaAttachmentsEditor } from "@/components/studio/media-attachments-editor";
import { MusicLinkPicker } from "@/components/studio/music-link-picker";
import { PersonalTemplatesDrawer } from "@/components/studio/personal-templates-drawer";
import { PresetGallery } from "@/components/studio/preset-gallery";
import { SmartSuggestions } from "@/components/studio/smart-suggestions";
import { ThemeCustomizer, type CustomizerFocusTab } from "@/components/studio/theme-customizer";
import { WritingRoomCanvas } from "@/components/studio/three/writing-room-canvas";
import { OccasionIcon } from "@/components/ui/occasion-icon";
import { type DraftSyncState } from "@/components/studio/wizard-progress";
import { WizardStepSend } from "@/components/studio/wizard-step-send";
import {
  resolveLetterSheetStyle,
  type LetterBorderStyle,
  type LetterCornerIllustration,
  type LetterSmallDecoration,
} from "@/lib/experiences/artifact";
import type {
  CreationMode,
  CustomLetterDraft,
  ExperienceMediaItem,
  ExperiencePreset,
  ExperienceTheme,
  InteractiveElement,
  PersonalTemplateRecord,
  RecipientInteractionEvent,
} from "@/lib/experiences/types";
import {
  DEFAULT_DESK_OBJECT_TRANSFORMS,
  DRAGGABLE_LETTER_DECORATIONS,
  resolveDeskObjectTransforms,
  resolveWritingRoomEnvironment,
  ROOM_ENVIRONMENT_SPECS,
  WRITING_ROOM_ENVIRONMENT_IDS,
  type DeskInteractiveObjectId,
  type DeskMovableObjectId,
  type DeskObjectTransform,
  type DraggableDecorationOption,
  type WritingRoomCameraView,
  type WritingRoomEnvironment,
} from "@/lib/experiences/writing-room";
import { getStudioCopy } from "@/lib/i18n-copy";
import type { LetterDeliveryStatus, LetterMusic } from "@/lib/letters/types";
import { OCCASION_CATEGORIES, getOccasionDisplayName } from "@/lib/occasions";

type FloatingDrawerKind = "none" | "write" | "design" | "delivery";
type DeliveryDrawerTab = "occasion" | "media" | "moments" | "send";

export interface WritingRoomExperienceProps {
  syncState: DraftSyncState;
  letterId?: string;
  clientDraftKey?: string;
  occasionSlug: string;
  occasionName: string;
  creationMode: CreationMode;
  presetSlug: string | null;
  recipientName: string;
  recipientEmail?: string;
  recipient: string;
  body: string;
  closing: string;
  sender: string;
  isAnonymous: boolean;
  theme: ExperienceTheme;
  interactiveElements: InteractiveElement[];
  mediaItems: ExperienceMediaItem[];
  allowMediaDownloads: boolean;
  selectedMusic: LetterMusic | null;
  trackInteractions: boolean;
  previewEvents: RecipientInteractionEvent[];
  notifyOnOpen: boolean;
  notifyRecipientOnDelivery?: boolean;
  notifySenderOnDelivery?: boolean;
  notifyOnDeliveryFailure?: boolean;
  senderTimezone?: string;
  deliveryStatus?: LetterDeliveryStatus;
  justCompletedAction?: "sent" | "scheduled" | null;
  scheduledAt: string;
  expiresAt: string;
  letterPassword: string;
  hasExistingPassword: boolean;
  clearPassword: boolean;
  studioDraft: CustomLetterDraft;
  sending: boolean;
  sendError: string | null;
  requiresAuth: boolean;
  sentShareUrl: string | null;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSaveNow: () => void;
  onSwitchTo2D: () => void;
  onOpenPreview: () => void;
  onSelectOccasion: (slug: string) => void;
  onChangeRecipientName: (next: string) => void;
  onChangeRecipientEmail?: (next: string) => void;
  onChangeRecipient: (next: string) => void;
  onChangeBody: (next: string) => void;
  onChangeClosing: (next: string) => void;
  onChangeSender: (next: string) => void;
  onChangeAnonymous: (next: boolean) => void;
  onChangeTheme: (next: ExperienceTheme) => void;
  onSelectPreset: (preset: ExperiencePreset) => void;
  onSelectBlank: () => void;
  onPreviewPreset: (preset: ExperiencePreset) => void;
  onApplyTemplate: (template: PersonalTemplateRecord) => void;
  onChangeInteractiveElements: (next: InteractiveElement[]) => void;
  onChangeMediaItems: (next: ExperienceMediaItem[]) => void;
  onChangeSelectedMusic: (next: LetterMusic | null) => void;
  onToggleTracking: (next: boolean) => void;
  onClearPreviewEvents: () => void;
  onRecordPreviewEvent: (event: {
    elementId: string;
    elementType: InteractiveElement["type"] | "letter";
    interactionKind: string;
    responseText?: string;
  }) => void;
  onToggleNotifyOnOpen: (next: boolean) => void;
  onToggleNotifyRecipientOnDelivery?: (next: boolean) => void;
  onToggleNotifySenderOnDelivery?: (next: boolean) => void;
  onToggleNotifyOnDeliveryFailure?: (next: boolean) => void;
  onToggleAllowMediaDownloads: (next: boolean) => void;
  onChangeScheduledAt: (next: string) => void;
  onChangeExpiresAt: (next: string) => void;
  onChangeLetterPassword: (next: string) => void;
  onToggleClearPassword: (next: boolean) => void;
  onSendLetter: () => Promise<void>;
  onJumpToStepIn2D: (step: number) => void;
}

const CAMERA_ORDER: WritingRoomCameraView[] = [
  "room",
  "desk",
  "envelope",
  "letter",
  "design",
];

export function WritingRoomExperience({
  syncState,
  letterId,
  clientDraftKey,
  occasionSlug,
  occasionName: _occasionName,
  creationMode,
  presetSlug,
  recipientName,
  recipientEmail,
  recipient,
  body,
  closing,
  sender,
  isAnonymous,
  theme,
  interactiveElements,
  mediaItems,
  allowMediaDownloads,
  selectedMusic,
  trackInteractions,
  previewEvents,
  notifyOnOpen,
  notifyRecipientOnDelivery,
  notifySenderOnDelivery,
  notifyOnDeliveryFailure,
  senderTimezone,
  deliveryStatus,
  justCompletedAction,
  scheduledAt,
  expiresAt,
  letterPassword,
  hasExistingPassword,
  clearPassword,
  studioDraft,
  sending,
  sendError,
  requiresAuth,
  sentShareUrl,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSaveNow,
  onSwitchTo2D,
  onOpenPreview,
  onSelectOccasion,
  onChangeRecipientName,
  onChangeRecipientEmail,
  onChangeRecipient,
  onChangeBody,
  onChangeClosing,
  onChangeSender,
  onChangeAnonymous,
  onChangeTheme,
  onSelectPreset,
  onSelectBlank,
  onPreviewPreset,
  onApplyTemplate,
  onChangeInteractiveElements,
  onChangeMediaItems,
  onChangeSelectedMusic,
  onToggleTracking,
  onClearPreviewEvents,
  onRecordPreviewEvent,
  onToggleNotifyOnOpen,
  onToggleNotifyRecipientOnDelivery,
  onToggleNotifySenderOnDelivery,
  onToggleNotifyOnDeliveryFailure,
  onToggleAllowMediaDownloads,
  onChangeScheduledAt,
  onChangeExpiresAt,
  onChangeLetterPassword,
  onToggleClearPassword,
  onSendLetter,
  onJumpToStepIn2D,
}: WritingRoomExperienceProps) {
  const router = useRouter();
  const { locale } = useLocale();
  const copy = getStudioCopy(locale);
  const wr = copy.writingRoom;

  const [cameraView, setCameraView] = useState<WritingRoomCameraView>("desk");
  const [drawer, setDrawer] = useState<FloatingDrawerKind>("none");
  const [deliveryTab, setDeliveryTab] = useState<DeliveryDrawerTab>("send");
  const [customizerTab, setCustomizerTab] = useState<CustomizerFocusTab>("all");
  const [selectedObject, setSelectedObject] =
    useState<DeskInteractiveObjectId | null>(null);
  const [envelopeSide, setEnvelopeSide] = useState<"back" | "front">("back");
  const [envelopeFlapOpen, setEnvelopeFlapOpen] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [draggedDecorId, setDraggedDecorId] = useState<string | null>(null);
  const [appliedToast, setAppliedToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const activeEnvironment = resolveWritingRoomEnvironment(theme);
  const envSpec = ROOM_ENVIRONMENT_SPECS[activeEnvironment];

  // Lock page scroll & suppress floating corner widget while inside full-screen Writing Room
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.dispatchEvent(
      new CustomEvent("everletter:overlay-visibility", {
        detail: { source: "writing-room", hidden: true },
      })
    );
    return () => {
      document.body.style.overflow = previousOverflow;
      window.dispatchEvent(
        new CustomEvent("everletter:overlay-visibility", {
          detail: { source: "writing-room", hidden: false },
        })
      );
    };
  }, []);

  // Track prefers-reduced-motion
  useEffect(() => {
    const mq =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    if (mq?.matches) {
      setReducedMotion(true);
    }
    const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq?.addEventListener?.("change", listener);
    return () => mq?.removeEventListener?.("change", listener);
  }, []);

  // Keyboard shortcut: H toggles HUD collapse, Escape returns to Desk
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (isInput) return;

      if (e.key === "Escape") {
        if (drawer !== "none") {
          setDrawer("none");
          setCameraView("desk");
        } else if (cameraView !== "desk") {
          setCameraView("desk");
          setSelectedObject(null);
        }
      } else if (e.key.toLowerCase() === "h") {
        setHudCollapsed((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cameraView, drawer]);

  const showToast = useCallback((msg: string) => {
    setAppliedToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setAppliedToast(null);
    }, 2000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const activeOccasion = useMemo(
    () =>
      OCCASION_CATEGORIES.find((item) => item.slug === occasionSlug) ??
      OCCASION_CATEGORIES[0],
    [occasionSlug]
  );
  const activeOccasionDisplay = getOccasionDisplayName(activeOccasion, locale);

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

  const syncLabel =
    syncState === "saving"
      ? copy.syncSaving
      : syncState === "saved"
        ? copy.syncSaved
        : syncState === "error"
          ? copy.syncError
          : copy.syncLocal;

  // Camera + Contextual Drawer sync
  const selectCameraView = useCallback((nextView: WritingRoomCameraView) => {
    setCameraView(nextView);
    if (nextView === "letter") {
      setSelectedObject("letter");
      setDrawer("write");
    } else if (nextView === "envelope") {
      setSelectedObject("envelope");
      setCustomizerTab("envelope");
      setDrawer("design");
    } else if (nextView === "design") {
      setDrawer("design");
    } else {
      setDrawer("none");
      if (nextView === "room") {
        setSelectedObject(null);
      }
    }
  }, []);

  const handleSelectObject3D = useCallback(
    (id: DeskInteractiveObjectId | null) => {
      setSelectedObject(id);
      if (id === "letter" || id === "pen") {
        setCameraView("letter");
        setDrawer("write");
      } else if (id === "envelope") {
        setCameraView("envelope");
        setCustomizerTab("envelope");
        setDrawer("design");
      } else if (id === "wax-stamp" || id === "ribbon" || id === "postal-stamp") {
        setCameraView("design");
      }
    },
    []
  );

  const handleEnvironmentChange = (nextEnv: WritingRoomEnvironment) => {
    onChangeTheme({
      ...theme,
      roomEnvironment: nextEnv,
      backgroundStyle:
        nextEnv === "moonlit-garden"
          ? "starry-dusk"
          : nextEnv === "rainy-afternoon"
            ? "botanical-mist"
            : nextEnv === "sunset-garden"
              ? "warm-parchment"
              : "watercolor-garden",
    });
  };

  const handleMoveObject = useCallback(
    (id: DeskMovableObjectId, nextTransform: DeskObjectTransform) => {
      const current = resolveDeskObjectTransforms(theme);
      onChangeTheme({
        ...theme,
        deskObjects: {
          ...current,
          [id]: nextTransform,
        },
      });
    },
    [onChangeTheme, theme]
  );

  const handleRotateSelected = (deltaRad: number) => {
    if (!selectedObject || selectedObject === "letter") return;
    const movableId = selectedObject as DeskMovableObjectId;
    const current = resolveDeskObjectTransforms(theme)[movableId];
    let nextRot = current.rotationY + deltaRad;
    if (nextRot > Math.PI) nextRot -= Math.PI * 2;
    if (nextRot < -Math.PI) nextRot += Math.PI * 2;
    handleMoveObject(movableId, { ...current, rotationY: nextRot });
  };

  const handleResetDeskLayout = () => {
    onChangeTheme({
      ...theme,
      deskObjects: { ...DEFAULT_DESK_OBJECT_TRANSFORMS },
    });
  };

  const applyDecorationOption = useCallback(
    (option: DraggableDecorationOption) => {
      const currentSheet = resolveLetterSheetStyle(theme);
      if (option.kind === "corner") {
        onChangeTheme({
          ...theme,
          letterStyle: {
            ...currentSheet,
            cornerIllustration: option.value as LetterCornerIllustration,
          },
        });
      } else if (option.kind === "flourish") {
        onChangeTheme({
          ...theme,
          letterStyle: {
            ...currentSheet,
            smallDecoration: option.value as LetterSmallDecoration,
          },
        });
      } else if (option.kind === "border") {
        onChangeTheme({
          ...theme,
          letterStyle: {
            ...currentSheet,
            borderStyle: option.value as LetterBorderStyle,
          },
        });
      }
      showToast(wr.appliedNote);
    },
    [onChangeTheme, showToast, theme, wr.appliedNote]
  );

  const handleDropZoneDrop = (
    zoneKind: "corner" | "flourish" | "border",
    e: DragEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    const id = e.dataTransfer?.getData("text/plain") || draggedDecorId;
    const found = DRAGGABLE_LETTER_DECORATIONS.find((item) => item.id === id);
    if (found) {
      if (found.kind === zoneKind || zoneKind === "corner") {
        applyDecorationOption(found);
      } else {
        applyDecorationOption(found);
      }
    }
    setDraggedDecorId(null);
  };

  const handleBackNavigation = () => {
    if (drawer !== "none" || cameraView !== "desk") {
      setDrawer("none");
      setCameraView("desk");
      setSelectedObject(null);
      return;
    }
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0;

  return (
    <section
      aria-label={wr.roomAria}
      data-writing-room-mode={webglUnavailable ? "2d-fallback" : "3d"}
      data-writing-room-env={activeEnvironment}
      data-writing-room-scenery={envSpec.sceneryImage}
      data-camera-view={cameraView}
      className="fixed inset-0 z-50 flex h-dvh w-screen flex-col overflow-hidden bg-[#1e171a]"
    >
      {/* LAYER 0: FULL-SCREEN 3D VIEWPORT OR GRACEFUL 2D SANCTUARY FALLBACK */}
      <div className="relative h-full w-full flex-1 overflow-hidden">
        {!webglUnavailable ? (
          <WritingRoomCanvas
            environment={activeEnvironment}
            cameraView={cameraView}
            selectedObject={selectedObject}
            envelopeSide={envelopeSide}
            envelopeFlapOpen={envelopeFlapOpen}
            reducedMotion={reducedMotion}
            theme={theme}
            salutation={resolvedSalutation}
            body={body}
            closing={resolvedClosing}
            sender={resolvedSender}
            recipientLabel={recipientName.trim() || resolvedSalutation}
            occasionLabel={activeOccasionDisplay}
            onSelectObject={handleSelectObject3D}
            onMoveObject={handleMoveObject}
            onWebGLUnavailable={() => setWebglUnavailable(true)}
          />
        ) : (
          /* Graceful 2D Desk Sanctuary Fallback (renders when WebGL is unavailable) */
          <div
            data-testid="writing-room-2d-fallback"
            className="relative flex h-full w-full items-center justify-center overflow-y-auto px-4 pb-36 pt-32 transition-colors duration-300 xl:pt-24"
            style={{
              background: `linear-gradient(180deg, ${envSpec.skyTop} 0%, ${envSpec.skyHorizon} 58%, #4a3228 58%, #37231b 100%)`,
            }}
          >
            {/* Outdoor garden window scenery backdrop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[58%] overflow-hidden"
            >
              <img
                src={envSpec.sceneryImage}
                alt=""
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center opacity-85 transition-opacity duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-transparent to-[#2e1e18]/65" />
            </div>

            <div className="relative z-10 mx-auto grid w-full max-w-4xl items-center gap-6 md:grid-cols-12">
              <div className="md:col-span-7">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSelectObject3D("letter")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      handleSelectObject3D("letter");
                    }
                  }}
                  aria-label={wr.objects.letter}
                  className="cursor-pointer transition-transform hover:-translate-y-0.5"
                >
                  <LetterPaper theme={theme} compact>
                    <LetterContent
                      theme={theme}
                      occasionLabel={activeOccasionDisplay}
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
                </div>
              </div>

              <div className="md:col-span-5">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSelectObject3D("envelope")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      handleSelectObject3D("envelope");
                    }
                  }}
                  aria-label={wr.objects.envelope}
                  className="cursor-pointer transition-transform hover:-translate-y-0.5"
                >
                  <Envelope
                    styleConfig={theme.envelopeStyle}
                    side={envelopeSide}
                    occasionLabel={activeOccasionDisplay}
                    recipientLabel={recipientName.trim() || resolvedSalutation}
                    senderLabel={resolvedSender}
                    isFlapOpen={envelopeSide === "back" && envelopeFlapOpen}
                    interactiveSeal={envelopeSide === "back"}
                    onSealClick={() => setEnvelopeFlapOpen((prev) => !prev)}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* LAYER 1: MINIMAL TOP CONTEXTUAL BAR (Hidden in Zen collapse mode) */}
      {!hudCollapsed && (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-2.5 py-2.5 sm:gap-3 sm:px-5 sm:py-3.5 xl:flex-nowrap">
          {/* Left: Back + Quiet Sync Status */}
          <div className="pointer-events-auto order-1 flex shrink-0 items-center gap-2 rounded-2xl border border-white/15 bg-[#1e171a]/88 px-2 py-1.5 text-[#fcf8f3] shadow-lg backdrop-blur-md sm:px-3">
            <button
              type="button"
              onClick={handleBackNavigation}
              aria-label={
                drawer !== "none" || cameraView !== "desk"
                  ? wr.backToDesk
                  : wr.exitStudio
              }
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-xs font-medium text-[#fcf8f3] transition-colors hover:bg-white/12 sm:min-h-[40px] sm:px-2.5"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">
                {drawer !== "none" || cameraView !== "desk"
                  ? wr.backToDesk
                  : wr.exitStudio}
              </span>
            </button>
            <span
              className="hidden h-4 w-px bg-white/15 md:inline-block"
              aria-hidden="true"
            />
            <span
              title={syncLabel}
              className="inline-flex items-center gap-1.5 whitespace-nowrap pr-1 text-[11px] font-medium text-[#e9dcd0]"
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 rounded-full ${
                  syncState === "saved"
                    ? "bg-[#8fa189]"
                    : syncState === "error"
                      ? "bg-[#cf7286]"
                      : "bg-[#c8a26b]"
                }`}
              />
              <span className="hidden md:inline">{syncLabel}</span>
            </span>
          </div>

          {/* Center: Room Atmosphere Selector (Morning / Rainy / Sunset / Moonlit)
              Renders cleanly on its own centered row below <xl, and centered inline on xl+ */}
          <div className="pointer-events-none order-3 flex w-full justify-center xl:order-2 xl:w-auto">
            <div
              role="group"
              aria-label={copy.theme.background}
              className="no-scrollbar pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/15 bg-[#1e171a]/88 p-1.5 text-[#fcf8f3] shadow-lg backdrop-blur-md"
            >
              {WRITING_ROOM_ENVIRONMENT_IDS.map((envId) => {
                const active = activeEnvironment === envId;
                return (
                  <button
                    key={envId}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleEnvironmentChange(envId)}
                    className={`min-h-[38px] whitespace-nowrap shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors sm:min-h-[40px] sm:px-4 ${
                      active
                        ? "bg-[#c8a26b] text-[#1e171a]"
                        : "text-[#e9dcd0] hover:bg-white/10"
                    }`}
                  >
                    {wr.environments[envId]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Undo, Redo | Save, 2D Studio | Preview, Send */}
          <div className="pointer-events-auto order-2 flex shrink-0 items-center gap-1 rounded-2xl border border-white/15 bg-[#1e171a]/88 px-1.5 py-1.5 text-[#fcf8f3] shadow-lg backdrop-blur-md sm:gap-1.5 sm:px-2.5 xl:order-3">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label={wr.undo}
              title={wr.undo}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs text-[#fcf8f3] transition-colors hover:bg-white/12 disabled:opacity-35 sm:h-10 sm:w-10"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              aria-label={wr.redo}
              title={wr.redo}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs text-[#fcf8f3] transition-colors hover:bg-white/12 disabled:opacity-35 sm:h-10 sm:w-10"
            >
              <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <span
              className="mx-0.5 hidden h-5 w-px shrink-0 bg-white/15 sm:inline-block"
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={() => {
                onSaveNow();
                showToast(syncLabel);
              }}
              aria-label={wr.saveNow}
              title={wr.saveNow}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl text-xs font-medium text-[#fcf8f3] transition-colors hover:bg-white/12 sm:h-10 sm:w-auto sm:px-3"
            >
              <Save className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">{wr.saveNow}</span>
            </button>
            <button
              type="button"
              onClick={onSwitchTo2D}
              aria-label={wr.switchTo2D}
              title={wr.switchTo2D}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 text-xs font-medium text-[#e9dcd0] transition-colors hover:bg-white/12 sm:h-10 sm:w-auto sm:px-3"
            >
              <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden md:inline">{wr.switchTo2D}</span>
            </button>

            <span
              className="mx-0.5 hidden h-5 w-px shrink-0 bg-white/15 sm:inline-block"
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={onOpenPreview}
              aria-label={wr.preview}
              title={wr.preview}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-white/14 text-xs font-semibold text-[#fcf8f3] transition-colors hover:bg-white/22 sm:h-10 sm:w-auto sm:px-3.5"
            >
              <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{wr.preview}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDeliveryTab("send");
                setDrawer("delivery");
              }}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#9b3b54] px-3 text-xs font-semibold text-[#fcf8f3] transition-colors hover:bg-[#7c2b41] sm:h-10 sm:px-4"
            >
              <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{wr.send}</span>
            </button>
          </div>
        </header>
      )}

      {/* Applied / Save Quiet Toast */}
      {appliedToast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 top-[7.5rem] z-30 -translate-x-1/2 rounded-xl border border-[#c8a26b]/45 bg-[#1e171a]/92 px-4 py-2 text-xs font-medium text-[#fcf8f3] shadow-lg backdrop-blur-md xl:top-20"
        >
          {appliedToast}
        </div>
      )}

      {/* Subtle WebGL Fallback Banner if rendered without GPU */}
      {webglUnavailable && !hudCollapsed && drawer === "none" && (
        <div className="pointer-events-none fixed left-1/2 top-[7.5rem] z-20 -translate-x-1/2 whitespace-nowrap rounded-xl border border-white/15 bg-[#1e171a]/88 px-3.5 py-1.5 text-[11px] text-[#e9dcd0] backdrop-blur-md xl:top-20">
          {wr.fallbackBanner}
        </div>
      )}

      {/* LAYER 2A: FLOATING LETTER WRITING OVERLAY (Real HTML Editor over Focused Desk) */}
      {drawer === "write" && !hudCollapsed && (
        <div
          role="dialog"
          aria-label={wr.writeMode}
          className="fixed inset-x-3 bottom-32 top-[7.5rem] z-30 mx-auto flex max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#c8a26b]/45 bg-[#fcf8f3] shadow-2xl sm:inset-x-6 xl:top-20"
        >
          <div className="flex items-center justify-between border-b border-[#c8a26b]/25 bg-[#f6efe6] px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#7c2b41]">
              <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{wr.writeMode}</span>
              <span className="text-[#856f76] font-normal normal-case tracking-normal">
                · {activeOccasionDisplay} · {wordCount}w
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCustomizerTab("letter");
                  setCameraView("design");
                  setDrawer("design");
                }}
                className="inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-lg border border-[#c8a26b]/40 bg-white px-2.5 py-1 text-xs font-medium text-[#7c2b41] hover:bg-[#fdf3f4]"
              >
                <Palette className="h-3 w-3" aria-hidden="true" />
                <span>{wr.designMode}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrawer("none");
                  setCameraView("desk");
                }}
                aria-label={wr.backToDesk}
                className="inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap rounded-lg bg-[#9b3b54] px-3 py-1 text-xs font-semibold text-[#fcf8f3] hover:bg-[#7c2b41]"
              >
                <Check className="h-3 w-3" aria-hidden="true" />
                <span>{wr.backToDesk}</span>
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="wr-recipient-name"
                  className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
                >
                  {copy.recipientNameLabel}
                </label>
                <input
                  id="wr-recipient-name"
                  type="text"
                  value={recipientName}
                  onChange={(e) => onChangeRecipientName(e.target.value)}
                  placeholder={copy.recipientNamePlaceholder}
                  maxLength={80}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="wr-salutation"
                  className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
                >
                  {copy.salutationLabel}
                </label>
                <input
                  id="wr-salutation"
                  type="text"
                  value={recipient}
                  onChange={(e) => onChangeRecipient(e.target.value)}
                  placeholder={copy.salutationPlaceholder}
                  maxLength={80}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="wr-letter-body"
                className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                {copy.yourLetterLabel}
              </label>
              <textarea
                id="wr-letter-body"
                rows={7}
                value={body}
                onChange={(e) => onChangeBody(e.target.value)}
                placeholder={copy.letterPlaceholder}
                maxLength={8000}
                className="mt-1.5 w-full rounded-2xl border border-[#c8a26b]/40 bg-white p-4 font-display text-lg leading-relaxed text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="wr-closing"
                  className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
                >
                  {copy.closingLabel}
                </label>
                <input
                  id="wr-closing"
                  type="text"
                  value={closing}
                  onChange={(e) => onChangeClosing(e.target.value)}
                  placeholder={copy.closingPlaceholder}
                  maxLength={60}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="wr-sender"
                  className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
                >
                  {copy.signatureLabel}
                </label>
                <input
                  id="wr-sender"
                  type="text"
                  disabled={isAnonymous}
                  value={isAnonymous ? copy.anonymousSenderFallback : sender}
                  onChange={(e) => onChangeSender(e.target.value)}
                  placeholder={copy.signaturePlaceholder}
                  maxLength={60}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-sm text-[#2d1f24] disabled:bg-[#f6efe6] disabled:text-[#856f76] focus:border-[#9b3b54] focus:outline-none"
                />
              </div>
            </div>

            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-medium text-[#5e4b51]">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => onChangeAnonymous(e.target.checked)}
                className="h-4 w-4 accent-[#9b3b54]"
              />
              <span>{copy.anonymousLabel}</span>
            </label>
          </div>
        </div>
      )}

      {/* LAYER 2B: FLOATING DESIGN, ENVELOPE & DRAGGABLE DECORATIONS DRAWER */}
      {drawer === "design" && !hudCollapsed && (
        <aside
          aria-label={wr.designMode}
          className="fixed bottom-32 right-3 left-3 z-30 flex max-h-[58dvh] flex-col overflow-hidden rounded-3xl border border-[#c8a26b]/45 bg-[#fcf8f3] shadow-2xl sm:left-auto sm:top-[7.5rem] sm:bottom-32 sm:w-[420px] sm:max-h-none xl:top-20"
        >
          <div className="flex items-center justify-between border-b border-[#c8a26b]/25 bg-[#f6efe6] px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#7c2b41]">
              <Palette className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{wr.designMode}</span>
            </div>
              <button
                type="button"
                onClick={() => {
                  setDrawer("none");
                  setCameraView("desk");
                }}
                aria-label={wr.backToDesk}
                className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-white px-3.5 py-1.5 text-xs font-medium text-[#5e4b51] hover:text-[#2d1f24]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{wr.backToDesk}</span>
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {/* Envelope Quick Inspection Actions when customizing envelope */}
              {(cameraView === "envelope" || customizerTab === "envelope") && (
                <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#c8a26b]/30 bg-[#f6efe6]/80 p-3">
                  <button
                    type="button"
                    onClick={() =>
                      setEnvelopeSide((prev) =>
                        prev === "back" ? "front" : "back"
                      )
                    }
                    className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#c8a26b]/40 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
                  >
                    <FlipHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{wr.flipEnvelope}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEnvelopeSide("back");
                      setEnvelopeFlapOpen((prev) => !prev);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#c8a26b]/40 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
                  >
                    <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{envelopeFlapOpen ? wr.closeFlap : wr.openFlap}</span>
                  </button>
                </div>
              )}

              {/* Drag-and-Drop / Tap Decorations onto Letter Sheet */}
              <div className="rounded-2xl border border-[#c8a26b]/30 bg-[#f6efe6]/70 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7c2b41]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{wr.decorationsTitle}</span>
                  </span>
                  <span className="text-[11px] text-[#5e4b51]">
                    {wr.decorationsHint}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {DRAGGABLE_LETTER_DECORATIONS.map((decor) => (
                    <button
                      key={decor.id}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        setDraggedDecorId(decor.id);
                        e.dataTransfer?.setData("text/plain", decor.id);
                      }}
                      onDragEnd={() => setDraggedDecorId(null)}
                      onClick={() => applyDecorationOption(decor)}
                      className="inline-flex min-h-[44px] cursor-grab items-center gap-2 rounded-xl border border-[#c8a26b]/35 bg-white px-3 py-2 text-left text-xs font-medium text-[#2d1f24] transition-colors hover:border-[#9b3b54] active:cursor-grabbing"
                    >
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: decor.accentHex }}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {wr.decorationLabels[decor.id] ?? decor.id}
                    </span>
                  </button>
                ))}
              </div>

              {/* Letter Drop Target Zones */}
              <div className="space-y-1.5">
                <p className="text-[11px] text-[#5e4b51]">
                  {wr.dragOntoLetterHint}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <div
                    role="region"
                    aria-label={wr.dropCornersZone}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDropZoneDrop("corner", e)}
                    className={`rounded-xl border border-dashed px-2 py-2 text-center text-[11px] font-medium transition-colors ${
                      draggedDecorId
                        ? "border-[#9b3b54] bg-[#fdf3f4] text-[#7c2b41]"
                        : "border-[#c8a26b]/55 bg-white/70 text-[#5e4b51]"
                    }`}
                  >
                    {wr.dropCornersZone}
                  </div>
                  <div
                    role="region"
                    aria-label={wr.dropFlourishZone}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDropZoneDrop("flourish", e)}
                    className={`rounded-xl border border-dashed px-2 py-2 text-center text-[11px] font-medium transition-colors ${
                      draggedDecorId
                        ? "border-[#9b3b54] bg-[#fdf3f4] text-[#7c2b41]"
                        : "border-[#c8a26b]/55 bg-white/70 text-[#5e4b51]"
                    }`}
                  >
                    {wr.dropFlourishZone}
                  </div>
                  <div
                    role="region"
                    aria-label={wr.dropBorderZone}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDropZoneDrop("border", e)}
                    className={`rounded-xl border border-dashed px-2 py-2 text-center text-[11px] font-medium transition-colors ${
                      draggedDecorId
                        ? "border-[#9b3b54] bg-[#fdf3f4] text-[#7c2b41]"
                        : "border-[#c8a26b]/55 bg-white/70 text-[#5e4b51]"
                    }`}
                  >
                    {wr.dropBorderZone}
                  </div>
                </div>
              </div>
            </div>

            <ThemeCustomizer
              theme={theme}
              onChange={onChangeTheme}
              activeTab={customizerTab}
              onChangeTab={(nextTab) => {
                setCustomizerTab(nextTab);
                if (nextTab === "envelope") {
                  setCameraView("envelope");
                } else if (nextTab === "letter") {
                  setCameraView("design");
                }
              }}
            />
          </div>
        </aside>
      )}

      {/* LAYER 2C: FLOATING OCCASION / MEDIA / INTERACTIVE MOMENTS / SEND MODAL */}
      {drawer === "delivery" && !hudCollapsed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={wr.momentsAndDelivery}
          className="fixed inset-0 z-40 flex items-end justify-center bg-[#1e171a]/70 p-0 sm:items-center sm:p-5"
        >
          <div className="flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-[#c8a26b]/45 bg-[#fcf8f3] shadow-2xl sm:rounded-3xl">
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#c8a26b]/25 bg-[#f6efe6] px-4 py-3.5 sm:px-6">
              <div role="tablist" className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: "occasion", label: copy.stage1Label },
                    { id: "media", label: copy.media.heading },
                    { id: "moments", label: copy.stage6Label },
                    { id: "send", label: wr.send },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={deliveryTab === tab.id}
                    onClick={() => setDeliveryTab(tab.id)}
                    className={`min-h-[44px] whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                      deliveryTab === tab.id
                        ? "bg-[#9b3b54] text-[#fcf8f3]"
                        : "bg-white text-[#5e4b51] hover:text-[#2d1f24]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setDrawer("none")}
                aria-label={wr.backToDesk}
                className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#c8a26b]/35 bg-white px-3.5 py-2 text-xs font-medium text-[#5e4b51] hover:text-[#2d1f24]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{wr.backToDesk}</span>
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
              {deliveryTab === "occasion" && (
                <div className="space-y-6">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {OCCASION_CATEGORIES.map((item) => {
                      const active = occasionSlug === item.slug;
                      return (
                        <button
                          key={item.slug}
                          type="button"
                          onClick={() => onSelectOccasion(item.slug)}
                          aria-pressed={active}
                          className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                            active
                              ? "border-[#9b3b54] bg-[#fdf3f4]"
                              : "border-[#c8a26b]/30 bg-white hover:border-[#9b3b54]/45"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#c8a26b]/35"
                            style={{
                              backgroundColor: item.paperBg,
                              color: item.accentColor,
                            }}
                          >
                            <OccasionIcon
                              slugOrName={item.slug}
                              className="h-4 w-4"
                            />
                          </span>
                          <p className="font-display text-lg font-semibold text-[#2d1f24]">
                            {getOccasionDisplayName(item, locale)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                  <PresetGallery
                    creationMode={creationMode}
                    selectedPresetSlug={presetSlug}
                    onSelectBlank={onSelectBlank}
                    onSelectPreset={onSelectPreset}
                    onPreviewPreset={onPreviewPreset}
                  />
                  <PersonalTemplatesDrawer
                    draft={studioDraft}
                    onApplyTemplate={onApplyTemplate}
                  />
                </div>
              )}

              {deliveryTab === "media" && (
                <div className="space-y-5">
                  <MediaAttachmentsEditor
                    items={mediaItems}
                    onChange={onChangeMediaItems}
                    letterId={letterId}
                    clientDraftKey={clientDraftKey}
                    allowMediaDownloads={allowMediaDownloads}
                    onToggleAllowMediaDownloads={onToggleAllowMediaDownloads}
                  />
                  <MusicLinkPicker
                    value={selectedMusic}
                    onChange={onChangeSelectedMusic}
                  />
                </div>
              )}

              {deliveryTab === "moments" && (
                <div className="space-y-5">
                  <SmartSuggestions
                    occasionSlug={occasionSlug}
                    occasionName={activeOccasionDisplay}
                    presetSlug={presetSlug}
                    elements={interactiveElements}
                    onAddSuggestion={(el) =>
                      onChangeInteractiveElements([...interactiveElements, el])
                    }
                  />
                  <InteractiveElementsBuilder
                    elements={interactiveElements}
                    onChange={onChangeInteractiveElements}
                  />
                </div>
              )}

              {deliveryTab === "send" && (
                <WizardStepSend
                  occasionSlug={occasionSlug}
                  occasionName={activeOccasionDisplay}
                  recipientName={recipientName}
                  recipientEmail={recipientEmail}
                  onChangeRecipientEmail={onChangeRecipientEmail}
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
                  onToggleTracking={onToggleTracking}
                  previewEvents={previewEvents}
                  onClearPreviewEvents={onClearPreviewEvents}
                  onRecordPreviewEvent={onRecordPreviewEvent}
                  notifyOnOpen={notifyOnOpen}
                  onToggleNotifyOnOpen={onToggleNotifyOnOpen}
                  notifyRecipientOnDelivery={notifyRecipientOnDelivery}
                  onToggleNotifyRecipientOnDelivery={onToggleNotifyRecipientOnDelivery}
                  notifySenderOnDelivery={notifySenderOnDelivery}
                  onToggleNotifySenderOnDelivery={onToggleNotifySenderOnDelivery}
                  notifyOnDeliveryFailure={notifyOnDeliveryFailure}
                  onToggleNotifyOnDeliveryFailure={onToggleNotifyOnDeliveryFailure}
                  senderTimezone={senderTimezone}
                  deliveryStatus={deliveryStatus}
                  justCompletedAction={justCompletedAction}
                  allowMediaDownloads={allowMediaDownloads}
                  onToggleAllowMediaDownloads={onToggleAllowMediaDownloads}
                  scheduledAt={scheduledAt}
                  onChangeScheduledAt={onChangeScheduledAt}
                  expiresAt={expiresAt}
                  onChangeExpiresAt={onChangeExpiresAt}
                  letterPassword={letterPassword}
                  onChangeLetterPassword={onChangeLetterPassword}
                  hasExistingPassword={hasExistingPassword}
                  clearPassword={clearPassword}
                  onToggleClearPassword={onToggleClearPassword}
                  studioDraft={studioDraft}
                  onApplyTemplate={onApplyTemplate}
                  onJumpToStep={(step) => {
                    if (step === 4) {
                      setDrawer("write");
                      setCameraView("letter");
                    } else if (step === 5) {
                      setDrawer("design");
                      setCameraView("design");
                    } else if (step === 6) {
                      setDeliveryTab("moments");
                    } else {
                      onJumpToStepIn2D(step);
                    }
                  }}
                  onOpenFullScreen={onOpenPreview}
                  onSendLetter={onSendLetter}
                  sending={sending}
                  sendError={sendError}
                  requiresAuth={requiresAuth}
                  sentShareUrl={sentShareUrl}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* LAYER 3: CONTEXTUAL OBJECT BAR + COLLAPSIBLE BOTTOM CAMERA DOCK */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3.5 z-20 flex flex-col items-center gap-2.5 px-3 sm:bottom-5 sm:gap-3 sm:px-5">
        {/* Selected Desk Object Mini Action Bar */}
        {!hudCollapsed && selectedObject && selectedObject !== "letter" && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/15 bg-[#1e171a]/88 px-3.5 py-2 text-xs text-[#fcf8f3] shadow-lg backdrop-blur-md">
            <span className="pr-1 font-semibold text-[#dec49a]">
              {wr.objects[selectedObject]}
            </span>
            <span className="hidden h-4 w-px bg-white/15 sm:inline-block" aria-hidden="true" />
            <button
              type="button"
              onClick={() => handleRotateSelected(-Math.PI / 8)}
              aria-label={wr.rotateLeft}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-white/10 px-3 py-1.5 transition-colors hover:bg-white/20"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{wr.rotateLeft}</span>
            </button>
            <button
              type="button"
              onClick={() => handleRotateSelected(Math.PI / 8)}
              aria-label={wr.rotateRight}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-white/10 px-3 py-1.5 transition-colors hover:bg-white/20"
            >
              <RotateCw className="h-3 w-3" aria-hidden="true" />
              <span>{wr.rotateRight}</span>
            </button>
            <button
              type="button"
              onClick={handleResetDeskLayout}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 px-3 py-1.5 text-[#e9dcd0] transition-colors hover:bg-white/10"
            >
              <span>{wr.resetDeskLayout}</span>
            </button>
          </div>
        )}

        {/* Collapse / Expand Toggle */}
        <button
          type="button"
          onClick={() => setHudCollapsed((prev) => !prev)}
          className="pointer-events-auto inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/15 bg-[#1e171a]/88 px-4 py-1.5 text-[11px] font-medium text-[#e9dcd0] shadow-md backdrop-blur-md transition-colors hover:bg-[#1e171a]"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{wr.showHud}</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{wr.hideHud}</span>
            </>
          )}
        </button>

        {/* Bottom Camera & Quick Studio Dock */}
        {!hudCollapsed && (
          <nav
            aria-label={`${wr.roomAria} dock`}
            className="no-scrollbar pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center gap-1.5 overflow-x-auto rounded-2xl border border-white/15 bg-[#1e171a]/88 p-2 text-[#fcf8f3] shadow-2xl backdrop-blur-md sm:gap-2 sm:p-2"
          >
            {CAMERA_ORDER.map((viewId) => {
              const active = cameraView === viewId;
              return (
                <button
                  key={viewId}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectCameraView(viewId)}
                  className={`min-h-[42px] whitespace-nowrap shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:px-4 ${
                    active
                      ? "bg-[#9b3b54] text-[#fcf8f3]"
                      : "text-[#e9dcd0] hover:bg-white/10"
                  }`}
                >
                  {wr.cameras[viewId]}
                </button>
              );
            })}

            <span className="mx-1.5 h-6 w-px shrink-0 bg-white/18" aria-hidden="true" />

            <button
              type="button"
              onClick={() => {
                setDeliveryTab("moments");
                setDrawer("delivery");
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap shrink-0 rounded-xl border border-[#c8a26b]/35 bg-white/8 px-3.5 py-2 text-xs font-medium text-[#f5e7d0] transition-colors hover:bg-white/15 sm:px-4"
            >
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{wr.momentsAndDelivery}</span>
            </button>
          </nav>
        )}
      </div>
    </section>
  );
}
