"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bell,
  CalendarClock,
  Check,
  Clock3,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Lock,
  Mail,
  Mic,
  Send,
  Share2,
  Sparkles,
  Video,
} from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";
import { Envelope } from "@/components/artifact/envelope";
import { LetterContent } from "@/components/artifact/letter-content";
import { LetterPaper } from "@/components/artifact/letter-paper";
import { LetterSignature } from "@/components/artifact/letter-signature";
import { InteractiveElementsRenderer } from "@/components/letter/interactive-elements-renderer";
import { LetterMusicPlayer } from "@/components/letter/letter-music-player";
import { ActivityInsightsPanel } from "@/components/studio/activity-insights-panel";
import { PersonalTemplatesDrawer } from "@/components/studio/personal-templates-drawer";
import { FeatureHintTooltip } from "@/components/studio/wizard-guidance";
import {
  LETTER_PAPER_PALETTES,
  resolveLetterSheetStyle,
} from "@/lib/experiences/artifact";
import type {
  CustomLetterDraft,
  ExperienceMediaItem,
  ExperienceTheme,
  InteractiveElement,
  InteractiveElementType,
  PersonalTemplateRecord,
  RecipientInteractionEvent,
} from "@/lib/experiences/types";
import { isSafeStudioMediaUrl } from "@/lib/experiences/validation";
import { getStudioCopy } from "@/lib/i18n-copy";
import { validateBeforeSending } from "@/lib/letters/drafts";
import {
  formatDateTimeWithTimezone,
  formatUtcDateTime,
  getLocalTimeZone,
  localDateTimeInputToUtcIso,
} from "@/lib/letters/timezone";
import type { LetterDeliveryStatus, LetterMusic } from "@/lib/letters/types";

interface WizardStepSendProps {
  occasionSlug: string;
  occasionName: string;
  recipientName: string;
  recipientEmail?: string;
  onChangeRecipientEmail?: (next: string) => void;
  recipient: string;
  body: string;
  closing: string;
  sender: string;
  isAnonymous: boolean;
  theme: ExperienceTheme;
  interactiveElements: InteractiveElement[];
  mediaItems: ExperienceMediaItem[];
  selectedMusic: LetterMusic | null;
  trackInteractions: boolean;
  onToggleTracking: (next: boolean) => void;
  previewEvents: RecipientInteractionEvent[];
  onClearPreviewEvents: () => void;
  onRecordPreviewEvent: (event: {
    elementId: string;
    elementType: InteractiveElementType | "letter";
    interactionKind: string;
    responseText?: string;
  }) => void;
  notifyOnOpen: boolean;
  onToggleNotifyOnOpen: (next: boolean) => void;
  notifyRecipientOnDelivery?: boolean;
  onToggleNotifyRecipientOnDelivery?: (next: boolean) => void;
  notifySenderOnDelivery?: boolean;
  onToggleNotifySenderOnDelivery?: (next: boolean) => void;
  notifyOnDeliveryFailure?: boolean;
  onToggleNotifyOnDeliveryFailure?: (next: boolean) => void;
  senderTimezone?: string;
  deliveryStatus?: LetterDeliveryStatus;
  justCompletedAction?: "sent" | "scheduled" | null;
  allowMediaDownloads: boolean;
  onToggleAllowMediaDownloads: (next: boolean) => void;
  scheduledAt: string;
  onChangeScheduledAt: (next: string) => void;
  expiresAt: string;
  onChangeExpiresAt: (next: string) => void;
  letterPassword: string;
  onChangeLetterPassword: (next: string) => void;
  hasExistingPassword: boolean;
  clearPassword: boolean;
  onToggleClearPassword: (next: boolean) => void;
  studioDraft: CustomLetterDraft;
  onApplyTemplate: (template: PersonalTemplateRecord) => void;
  onJumpToStep: (step: number) => void;
  onOpenFullScreen: () => void;
  onSendLetter: () => Promise<void>;
  sending: boolean;
  sendError: string | null;
  requiresAuth: boolean;
  sentShareUrl: string | null;
  onStartFresh?: () => void;
}

export function WizardStepSend({
  occasionSlug,
  occasionName,
  recipientName,
  recipientEmail = "",
  onChangeRecipientEmail,
  recipient,
  body,
  closing,
  sender,
  isAnonymous,
  theme,
  interactiveElements,
  mediaItems,
  selectedMusic,
  trackInteractions,
  onToggleTracking,
  previewEvents,
  onClearPreviewEvents,
  onRecordPreviewEvent,
  notifyOnOpen,
  onToggleNotifyOnOpen,
  notifyRecipientOnDelivery = true,
  onToggleNotifyRecipientOnDelivery,
  notifySenderOnDelivery = true,
  onToggleNotifySenderOnDelivery,
  notifyOnDeliveryFailure = true,
  onToggleNotifyOnDeliveryFailure,
  senderTimezone,
  deliveryStatus = "draft",
  justCompletedAction = null,
  allowMediaDownloads,
  onToggleAllowMediaDownloads,
  scheduledAt,
  onChangeScheduledAt,
  expiresAt,
  onChangeExpiresAt,
  letterPassword,
  onChangeLetterPassword,
  hasExistingPassword,
  clearPassword,
  onToggleClearPassword,
  studioDraft,
  onApplyTemplate,
  onJumpToStep,
  onOpenFullScreen,
  onSendLetter,
  sending,
  sendError,
  requiresAuth,
  sentShareUrl,
  onStartFresh,
}: WizardStepSendProps) {
  const { locale } = useLocale();
  const studioCopy = getStudioCopy(locale);
  const copy = studioCopy.sendStep;
  const [sealed, setSealed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const effectiveTimezone = senderTimezone || getLocalTimeZone();
  const scheduledUtcIso = scheduledAt
    ? localDateTimeInputToUtcIso(scheduledAt, effectiveTimezone)
    : null;
  const expiresUtcIso = expiresAt
    ? localDateTimeInputToUtcIso(expiresAt, effectiveTimezone)
    : null;

  const isFutureSchedule = Boolean(
    scheduledUtcIso && Date.parse(scheduledUtcIso) > Date.now()
  );

  const previewSheetStyle = resolveLetterSheetStyle(theme);
  const previewPaper =
    LETTER_PAPER_PALETTES[previewSheetStyle.paperColor] ??
    LETTER_PAPER_PALETTES.ivory;
  const safePreviewMedia = mediaItems.filter((item) =>
    isSafeStudioMediaUrl(item.url, true)
  );

  const preSendErrors = [
    ...validateBeforeSending(
      {
        occasionSlug,
        recipientName,
        recipientEmail: recipientEmail.trim() || null,
        recipient,
        sender,
        isAnonymous,
        body,
        mediaItems,
        scheduledAt: scheduledAt
          ? (scheduledUtcIso ?? "invalid-date")
          : null,
        expiresAt: expiresAt
          ? (expiresUtcIso ?? "invalid-date")
          : null,
        letterPassword: letterPassword || undefined,
      },
      locale
    ),
    ...(scheduledUtcIso && Date.parse(scheduledUtcIso) < Date.now() - 60_000
      ? [
          locale === "fil"
            ? "Ang nakaiskedyul na oras ay dapat nasa hinaharap, o i-clear para ipadala agad."
            : "Scheduled delivery time must be in the future, or clear scheduling to send immediately.",
        ]
      : []),
  ];

  const absoluteShareUrl = sentShareUrl
    ? typeof window !== "undefined"
      ? `${window.location.origin}${sentShareUrl}`
      : sentShareUrl
    : null;

  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const getErrorTargetStep = (message: string): number | null => {
    if (/step 1|hakbang 1/i.test(message)) return 1;
    if (/step 2|hakbang 2/i.test(message)) return 2;
    if (/step 4|hakbang 4/i.test(message)) return 4;
    if (/step 5|hakbang 5/i.test(message)) return 5;
    return null;
  };

  const handleCopyShareLink = async () => {
    if (!absoluteShareUrl) return;
    try {
      await navigator.clipboard.writeText(absoluteShareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleNativeShare = async () => {
    if (!absoluteShareUrl || !canNativeShare) return;
    try {
      await navigator.share({
        title: `EVERLETTER · ${occasionName}`,
        url: absoluteShareUrl,
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      {/* Left Column: Preview Controls & Delivery Settings */}
      <div className="space-y-6 lg:col-span-6">
        {/* Quick Jump Shortcuts */}
        <section className="rounded-3xl border border-[#c8a26b]/30 bg-[#fffcf8] p-5 shadow-[0_14px_34px_-24px_rgba(45,31,36,0.22)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9b3b54]">
                {copy.reviewEyebrow}
              </p>
              <h3 className="font-display mt-0.5 text-xl font-semibold text-[#2d1f24]">
                {copy.reviewTitle}
              </h3>
            </div>
            <button
              type="button"
              onClick={onOpenFullScreen}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#9b3b54]/45 bg-[#f7dfe3]/60 px-4 py-2 text-xs font-semibold text-[#7c2b41] transition-colors hover:bg-[#f7dfe3]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{copy.launchPreview}</span>
            </button>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-[#5e4b51]">
            {copy.reviewDesc}
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onJumpToStep(2)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#c8a26b]/40 bg-white px-3.5 py-2 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.editDetails}</span>
            </button>
            <button
              type="button"
              onClick={() => onJumpToStep(4)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#c8a26b]/40 bg-white px-3.5 py-2 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.editText}</span>
            </button>
            <button
              type="button"
              onClick={() => onJumpToStep(5)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#c8a26b]/40 bg-white px-3.5 py-2 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.editMedia}</span>
            </button>
            <button
              type="button"
              onClick={() => onJumpToStep(6)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#c8a26b]/40 bg-white px-3.5 py-2 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.editMoments}</span>
            </button>
          </div>
        </section>

        {/* Delivery & Privacy Settings */}
        <section className="rounded-3xl border border-[#c8a26b]/30 bg-[#fffcf8] p-5 space-y-5 shadow-[0_14px_34px_-24px_rgba(45,31,36,0.22)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9b3b54]">
              {copy.deliveryEyebrow}
            </p>
            <h3 className="font-display mt-0.5 text-xl font-semibold text-[#2d1f24]">
              {copy.deliveryTitle}
            </h3>
          </div>

          {/* Optional Password Lock */}
          <div className="rounded-2xl border border-[#c8a26b]/30 bg-[#f6efe6]/55 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="letter-passcode"
                className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
                <span>{copy.passcodeLabel}</span>
              </label>
              <FeatureHintTooltip
                label={copy.passcodeHintLabel}
                explanation={copy.passcodeHintText}
                example="OurFirstCoffee"
              />
            </div>

            {hasExistingPassword && !clearPassword && !letterPassword && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#6f836a]/30 bg-[#eef3ec] px-3 py-2 text-xs text-[#485a44]">
                <span>{copy.passcodeSetNotice}</span>
                <button
                  type="button"
                  onClick={() => onToggleClearPassword(true)}
                  className="font-semibold underline hover:text-[#2d1f24]"
                >
                  {copy.removePasscode}
                </button>
              </div>
            )}

            <div className="relative">
              <input
                id="letter-passcode"
                type={showPassword ? "text" : "password"}
                value={letterPassword}
                onChange={(e) => {
                  onChangeLetterPassword(e.target.value);
                  if (clearPassword && e.target.value) {
                    onToggleClearPassword(false);
                  }
                }}
                maxLength={64}
                placeholder={
                  hasExistingPassword && !clearPassword
                    ? copy.replacePasscodePlaceholder
                    : copy.blankPasscodePlaceholder
                }
                className="min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white py-2.5 pl-3.5 pr-12 text-base text-[#2d1f24] sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? copy.hidePasscode : copy.showPasscode}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#5e4b51] hover:bg-[#f6efe6]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Schedule & Expiration */}
          <div className="rounded-2xl border border-[#c8a26b]/30 bg-[#f6efe6]/55 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#5e4b51]">
                <CalendarClock className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
                <span>{copy.timingLabel}</span>
              </span>
              <FeatureHintTooltip
                label={copy.timingHintLabel}
                explanation={copy.timingHintText}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="letter-scheduled-at"
                  className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]"
                >
                  {copy.openAfterLabel}
                </label>
                <input
                  id="letter-scheduled-at"
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => onChangeScheduledAt(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base text-[#2d1f24] sm:text-xs"
                />
              </div>
              <div>
                <label
                  htmlFor="letter-expires-at"
                  className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]"
                >
                  {copy.expireAfterLabel}
                </label>
                <input
                  id="letter-expires-at"
                  type="datetime-local"
                  value={expiresAt}
                  onChange={(e) => onChangeExpiresAt(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-base text-[#2d1f24] sm:text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5e4b51]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Clock3 className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
                <span>{copy.timezoneIndicator(effectiveTimezone)}</span>
              </span>
              {scheduledUtcIso && (
                <span className="font-mono text-[11px] text-[#7c2b41]">
                  {copy.utcEquivalentLabel(formatUtcDateTime(scheduledUtcIso))}
                </span>
              )}
            </div>

            {(scheduledAt || expiresAt) && (
              <button
                type="button"
                onClick={() => {
                  onChangeScheduledAt("");
                  onChangeExpiresAt("");
                }}
                className="text-xs font-semibold text-[#9b3b54] underline hover:text-[#7c2b41]"
              >
                {copy.clearDates}
              </button>
            )}
          </div>

          {/* Recipient Email & Delivery Notifications */}
          {onChangeRecipientEmail && (
            <div className="rounded-2xl border border-[#c8a26b]/30 bg-[#f6efe6]/55 p-4 space-y-3">
              <div>
                <label
                  htmlFor="letter-recipient-email"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
                >
                  <Mail className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
                  <span>{copy.recipientEmailLabel}</span>
                </label>
                <input
                  id="letter-recipient-email"
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => onChangeRecipientEmail(e.target.value)}
                  placeholder={copy.recipientEmailPlaceholder}
                  maxLength={254}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3.5 py-2.5 text-base text-[#2d1f24] sm:text-sm"
                />
                <p className="mt-1 text-[11px] leading-relaxed text-[#5e4b51]">
                  {copy.recipientEmailHint}
                </p>
              </div>

              <div className="space-y-2 pt-1">
                {onToggleNotifyRecipientOnDelivery && (
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#c8a26b]/25 bg-white/80 px-3 py-2 text-xs text-[#2d1f24]">
                    <span>
                      <strong className="block font-semibold">
                        {copy.notifyRecipientDeliveryTitle}
                      </strong>
                      <span className="text-[#5e4b51]">
                        {copy.notifyRecipientDeliveryDesc}
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={notifyRecipientOnDelivery}
                      onChange={(e) =>
                        onToggleNotifyRecipientOnDelivery(e.target.checked)
                      }
                      className="h-5 w-5 shrink-0 accent-[#9b3b54]"
                    />
                  </label>
                )}

                {onToggleNotifySenderOnDelivery && (
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#c8a26b]/25 bg-white/80 px-3 py-2 text-xs text-[#2d1f24]">
                    <span>
                      <strong className="block font-semibold">
                        {copy.notifySenderDeliveryTitle}
                      </strong>
                      <span className="text-[#5e4b51]">
                        {copy.notifySenderDeliveryDesc}
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={notifySenderOnDelivery}
                      onChange={(e) =>
                        onToggleNotifySenderOnDelivery(e.target.checked)
                      }
                      className="h-5 w-5 shrink-0 accent-[#9b3b54]"
                    />
                  </label>
                )}

                {onToggleNotifyOnDeliveryFailure && (
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#c8a26b]/25 bg-white/80 px-3 py-2 text-xs text-[#2d1f24]">
                    <span>
                      <strong className="block font-semibold">
                        {copy.notifyFailureTitle}
                      </strong>
                      <span className="text-[#5e4b51]">
                        {copy.notifyFailureDesc}
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={notifyOnDeliveryFailure}
                      onChange={(e) =>
                        onToggleNotifyOnDeliveryFailure(e.target.checked)
                      }
                      className="h-5 w-5 shrink-0 accent-[#9b3b54]"
                    />
                  </label>
                )}
              </div>
            </div>
          )}

          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#c8a26b]/30 bg-[#f6efe6]/55 px-4 py-3 text-xs text-[#2d1f24]">
            <span>
              <strong className="inline-flex items-center gap-1.5 font-semibold">
                <Bell className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
                <span>{copy.readNotifyTitle}</span>
              </strong>
              <span className="mt-0.5 block text-[#5e4b51]">{copy.readNotifyDesc}</span>
            </span>
            <input
              type="checkbox"
              checked={notifyOnOpen}
              onChange={(e) => onToggleNotifyOnOpen(e.target.checked)}
              className="h-5 w-5 shrink-0 accent-[#9b3b54]"
            />
          </label>

          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#c8a26b]/30 bg-[#f6efe6]/55 px-4 py-3 text-xs text-[#2d1f24]">
            <span>
              <strong className="block font-semibold">{copy.allowDownloadsTitle}</strong>
              <span className="text-[#5e4b51]">{copy.allowDownloadsDesc}</span>
            </span>
            <input
              type="checkbox"
              checked={allowMediaDownloads}
              onChange={(e) => onToggleAllowMediaDownloads(e.target.checked)}
              className="h-5 w-5 shrink-0 accent-[#9b3b54]"
            />
          </label>

          <ActivityInsightsPanel
            trackInteractions={trackInteractions}
            onToggleTracking={onToggleTracking}
            previewEvents={previewEvents}
            onClearPreviewEvents={onClearPreviewEvents}
          />

          <PersonalTemplatesDrawer
            draft={studioDraft}
            onApplyTemplate={onApplyTemplate}
          />
        </section>

        {/* Validation + Explicit Send Confirmation */}
        <section className="rounded-3xl border border-[#c8a26b]/40 bg-[#fffcf8] p-5 space-y-4 shadow-[0_14px_34px_-24px_rgba(45,31,36,0.22)]">
          {preSendErrors.length > 0 && (
            <div
              role="alert"
              className="rounded-2xl border border-[#9b3b54]/30 bg-[#fdf3f4] p-4 text-xs text-[#7c2b41]"
            >
              <p className="flex items-center gap-1.5 font-semibold">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{copy.checkItemsBeforeSending}</span>
              </p>
              <ul className="mt-2 space-y-1.5 pl-1">
                {preSendErrors.map((err) => {
                  const targetStep = getErrorTargetStep(err);
                  return (
                    <li
                      key={err}
                      className="flex flex-wrap items-center justify-between gap-2"
                    >
                      <span>• {err}</span>
                      {targetStep !== null && (
                        <button
                          type="button"
                          onClick={() => onJumpToStep(targetStep)}
                          className="min-h-[36px] shrink-0 rounded-xl border border-[#9b3b54]/30 bg-white px-3 py-1 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
                        >
                          {copy.fixNowBtn}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {sendError && (
            <div
              role="alert"
              className="rounded-2xl border border-[#9b3b54]/35 bg-[#fdf3f4] p-4 text-xs text-[#7c2b41]"
            >
              <p className="font-semibold">{sendError}</p>
              {requiresAuth && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href="/sign-in?next=%2Fcreate"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#9b3b54] px-4 py-1.5 text-xs font-semibold text-[#fcf8f3] hover:bg-[#7c2b41]"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.signInToSendBtn}</span>
                  </Link>
                  <Link
                    href="/sign-up?next=%2Fcreate"
                    className="inline-flex min-h-[40px] items-center rounded-full border border-[#c8a26b]/45 bg-white px-4 py-1.5 text-xs font-semibold text-[#2d1f24] hover:bg-[#f7dfe3]/40"
                  >
                    {copy.createFreeAccountBtn}
                  </Link>
                </div>
              )}
            </div>
          )}

          {deliveryStatus === "scheduled" && !justCompletedAction && scheduledUtcIso && (
            <div className="rounded-2xl border border-[#c8a26b]/45 bg-[#fdf6ef] px-4 py-3 text-xs text-[#7c2b41]">
              {copy.editingScheduledBanner(
                formatDateTimeWithTimezone(scheduledUtcIso, effectiveTimezone)
              )}
            </div>
          )}

          {!sentShareUrl &&
            !(justCompletedAction === "scheduled" && scheduledUtcIso) &&
            !(deliveryStatus === "delivered" && !sentShareUrl) && (
              <div className="rounded-2xl border border-[#c8a26b]/30 bg-[#f6efe6]/55 p-4 space-y-2.5">
                <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7c2b41]">
                  {copy.summaryChecklistTitle}
                </h4>
                <dl className="grid gap-1.5 text-xs text-[#5e4b51]">
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt className="font-semibold text-[#2d1f24]">{copy.occasionField}</dt>
                    <dd>{occasionName}</dd>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt className="font-semibold text-[#2d1f24]">{copy.recipientField}</dt>
                    <dd>{recipientName || recipient}</dd>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt className="font-semibold text-[#2d1f24]">{copy.fromField}</dt>
                    <dd>{isAnonymous ? copy.anonymousValue : sender}</dd>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2">
                    <dt className="font-semibold text-[#2d1f24]">{copy.extrasField}</dt>
                    <dd>
                      {copy.extrasSummary(
                        interactiveElements.length,
                        safePreviewMedia.length,
                        selectedMusic ? selectedMusic.label : null
                      )}
                    </dd>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 border-t border-[#c8a26b]/20 pt-1.5">
                    <dt className="font-semibold text-[#2d1f24]">{copy.statusLabel}</dt>
                    <dd className="text-right">
                      {letterPassword
                        ? copy.passcodeSummaryNew
                        : hasExistingPassword && !clearPassword
                          ? copy.passcodeSummarySet
                          : copy.passcodeSummaryNone}
                      {" · "}
                      {isFutureSchedule && scheduledUtcIso
                        ? `${copy.timingScheduled} (${formatDateTimeWithTimezone(
                            scheduledUtcIso,
                            effectiveTimezone
                          )})`
                        : copy.timingImmediate}
                      {" · "}
                      {trackInteractions ? copy.privacyTracked : copy.privacyPrivate}
                      {" · "}
                      {allowMediaDownloads
                        ? copy.downloadsAllowed
                        : copy.downloadsBlocked}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

          {deliveryStatus === "delivered" && !sentShareUrl ? (
            <div className="rounded-2xl border border-[#6f836a]/40 bg-[#eef3ec] p-5 space-y-3">
              <p className="text-xs font-medium text-[#485a44]">
                {copy.alreadyDeliveredBanner}
              </p>
              <div className="flex flex-wrap gap-2">
                {onStartFresh && (
                  <button
                    type="button"
                    onClick={onStartFresh}
                    className="inline-flex min-h-[44px] items-center rounded-xl bg-[#9b3b54] px-4 py-2 text-xs font-semibold text-[#fcf8f3] hover:bg-[#7c2b41]"
                  >
                    {studioCopy.startFreshBtn}
                  </button>
                )}
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-[#c8a26b]/45 bg-white px-4 py-2 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
                >
                  {copy.viewInMemories}
                </Link>
              </div>
            </div>
          ) : sentShareUrl ? (
            <div className="rounded-2xl border border-[#6f836a]/45 bg-[#eef3ec] p-5 space-y-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#485a44]">
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>{copy.sealedReadyEyebrow}</span>
              </p>
              <h4 className="font-display text-2xl font-semibold text-[#2d1f24]">
                {copy.sealedReadyTitle}
              </h4>
              <p className="text-xs leading-relaxed text-[#485a44]">
                {copy.sealedReadyDesc(recipientName)}
              </p>

              <div className="rounded-xl border border-[#6f836a]/30 bg-white px-3 py-2 text-xs font-mono text-[#2d1f24] break-all">
                {absoluteShareUrl ?? sentShareUrl}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#485a44] px-4 py-2 text-xs font-semibold text-[#fcf8f3] hover:bg-[#374634]"
                >
                  {copiedLink ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedLink ? copy.linkCopied : copy.copyLink}</span>
                </button>
                {canNativeShare && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#6f836a]/45 bg-white px-4 py-2 text-xs font-semibold text-[#2d1f24] hover:bg-[#fcf8f3]"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.shareNativeBtn}</span>
                  </button>
                )}
                <Link
                  href={sentShareUrl}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#6f836a]/45 bg-white px-4 py-2 text-xs font-semibold text-[#2d1f24] hover:bg-[#fcf8f3]"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.openLetter}</span>
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-[#c8a26b]/45 bg-white px-4 py-2 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
                >
                  {copy.viewInMemories}
                </Link>
                {onStartFresh && (
                  <button
                    type="button"
                    onClick={onStartFresh}
                    className="inline-flex min-h-[44px] items-center rounded-xl border border-[#c8a26b]/45 bg-[#fcf8f3] px-4 py-2 text-xs font-semibold text-[#2d1f24] hover:bg-[#f7dfe3]/50"
                  >
                    {studioCopy.startFreshBtn}
                  </button>
                )}
              </div>
            </div>
          ) : justCompletedAction === "scheduled" && scheduledUtcIso ? (
            <div className="rounded-2xl border border-[#c8a26b]/45 bg-[#fdf6ef] p-5 space-y-3">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#8d6731]">
                <CalendarClock className="h-4 w-4" aria-hidden="true" />
                <span>{copy.scheduledEyebrow}</span>
              </p>
              <h4 className="font-display text-2xl font-semibold text-[#2d1f24]">
                {copy.scheduledTitle}
              </h4>
              <p className="text-xs leading-relaxed text-[#5e4b51]">
                {copy.scheduledDesc(
                  recipientName,
                  formatDateTimeWithTimezone(scheduledUtcIso, effectiveTimezone)
                )}
              </p>
              <p className="font-mono text-[11px] text-[#7c2b41]">
                {copy.utcEquivalentLabel(formatUtcDateTime(scheduledUtcIso))}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-[#9b3b54] px-5 py-2 text-xs font-semibold text-[#fcf8f3] hover:bg-[#7c2b41]"
                >
                  {copy.viewInMemories}
                </Link>
                {onStartFresh && (
                  <button
                    type="button"
                    onClick={onStartFresh}
                    className="inline-flex min-h-[44px] items-center rounded-xl border border-[#c8a26b]/45 bg-white px-4 py-2 text-xs font-semibold text-[#2d1f24] hover:bg-[#f7dfe3]/50"
                  >
                    {studioCopy.startFreshBtn}
                  </button>
                )}
              </div>
            </div>
          ) : confirmOpen ? (
            <div
              role="region"
              aria-label={copy.confirmRegionAria}
              className="rounded-2xl border border-[#9b3b54]/35 bg-[#fdf3f4] p-4 space-y-3"
            >
              <p className="font-display text-xl font-semibold text-[#2d1f24]">
                {isFutureSchedule ? copy.confirmScheduleHeading : copy.confirmHeading}
              </p>
              <ul className="space-y-1 text-xs text-[#5e4b51]">
                <li>
                  <strong>{copy.occasionField}</strong> {occasionName}
                </li>
                <li>
                  <strong>{copy.recipientField}</strong> {recipientName || recipient}
                </li>
                <li>
                  <strong>{copy.fromField}</strong>{" "}
                  {isAnonymous ? copy.anonymousValue : sender}
                </li>
                {isFutureSchedule && scheduledUtcIso && (
                  <li>
                    <strong>{copy.openAfterLabel}:</strong>{" "}
                    {formatDateTimeWithTimezone(scheduledUtcIso, effectiveTimezone)}
                  </li>
                )}
                <li>
                  <strong>{copy.extrasField}</strong>{" "}
                  {copy.extrasSummary(
                    interactiveElements.length,
                    safePreviewMedia.length,
                    selectedMusic ? selectedMusic.label : null
                  )}
                </li>
              </ul>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={sending || preSendErrors.length > 0}
                  onClick={onSendLetter}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#9b3b54] px-5 py-2.5 text-sm font-semibold text-[#fcf8f3] transition-colors hover:bg-[#7c2b41] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {sending
                      ? copy.sealingBtn
                      : isFutureSchedule
                        ? copy.confirmScheduleBtn
                        : copy.confirmSendBtn}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => setConfirmOpen(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#c8a26b]/45 bg-white px-4 py-2 text-sm font-semibold text-[#5e4b51] hover:text-[#2d1f24]"
                >
                  {copy.cancelBtn}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-[#5e4b51]">
                {copy.confirmNote}
              </p>
              <button
                type="button"
                disabled={preSendErrors.length > 0}
                onClick={() => setConfirmOpen(true)}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#9b3b54] px-6 py-2.5 text-sm font-semibold text-[#fcf8f3] transition-colors hover:bg-[#7c2b41] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isFutureSchedule ? (
                  <CalendarClock className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {isFutureSchedule ? copy.sealAndScheduleBtn : copy.sealAndSendBtn}
                </span>
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Right Column: Live Interactive Recipient Card Preview */}
      <div className="lg:col-span-6">
        <div className="sticky top-6 rounded-3xl border border-[#c8a26b]/35 bg-[#fffcf8] p-5 sm:p-7 shadow-[0_14px_34px_-24px_rgba(45,31,36,0.22)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs uppercase tracking-[0.18em] text-[#856f76]">
            <span>{copy.previewLabel(occasionName)}</span>
            <button
              type="button"
              onClick={() => setSealed((prev) => !prev)}
              className="inline-flex min-h-[40px] items-center rounded-xl border border-[#c8a26b]/45 bg-[#fcf8f3] px-3.5 py-1.5 text-xs font-semibold tracking-normal text-[#7c2b41] normal-case hover:bg-[#f7dfe3]/50"
            >
              {sealed ? copy.unsealPreview : copy.previewEnvelope}
            </button>
          </div>

          {sealed ? (
            <div className="space-y-4">
              <Envelope
                styleConfig={theme.envelopeStyle}
                side="back"
                occasionLabel={occasionName}
                recipientLabel={recipientName || recipient}
                interactiveSeal
                pulseSeal
                sealAriaLabel={copy.tapWaxToOpen}
                onSealClick={() => setSealed(false)}
                statusLine={copy.privateLetterAwaits(recipientName)}
                className="h-72"
              />
              <p className="text-center text-xs font-semibold uppercase tracking-[0.16em] text-[#7c2b41]">
                {copy.tapWaxToOpen}
              </p>
            </div>
          ) : (
            <LetterPaper theme={theme} compact className="min-h-[24rem]">
              <LetterContent
                theme={theme}
                occasionLabel={occasionName}
                salutation={
                  recipient ||
                  (recipientName
                    ? locale === "fil"
                      ? `Mahal kong ${recipientName},`
                      : `Dear ${recipientName},`
                    : studioCopy.defaultSalutation)
                }
                body={body}
                placeholderBody={copy.fallbackBody}
                compact
                asHeading="p"
              />

              {safePreviewMedia.length > 0 && (
                <div className="mt-5 space-y-3">
                  {safePreviewMedia.map((media) => {
                    if (media.kind === "photo") {
                      return (
                        <figure
                          key={media.id}
                          className="overflow-hidden rounded-xl border border-[#c8a26b]/30 p-2"
                        >
                          <img
                            src={media.url}
                            alt={media.caption || "Preview attachment"}
                            draggable={allowMediaDownloads}
                            onContextMenu={
                              allowMediaDownloads
                                ? undefined
                                : (e) => e.preventDefault()
                            }
                            className="h-40 w-full rounded-lg object-cover"
                          />
                          {media.caption && (
                            <figcaption
                              className="mt-1.5 text-center text-xs italic"
                              style={{ color: previewPaper.muted }}
                            >
                              {media.caption}
                            </figcaption>
                          )}
                        </figure>
                      );
                    }
                    if (media.kind === "video") {
                      return (
                        <div
                          key={media.id}
                          className="rounded-xl border border-[#c8a26b]/30 p-2.5"
                        >
                          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
                            <Video className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{media.caption || copy.videoMemory}</span>
                          </div>
                          <video
                            controls
                            controlsList={allowMediaDownloads ? undefined : "nodownload"}
                            playsInline
                            preload="metadata"
                            src={media.url}
                            onContextMenu={
                              allowMediaDownloads
                                ? undefined
                                : (e) => e.preventDefault()
                            }
                            className="max-h-56 w-full rounded-lg bg-black/80"
                          />
                        </div>
                      );
                    }
                    return (
                      <div
                        key={media.id}
                        className="rounded-xl border border-[#c8a26b]/30 p-3"
                      >
                        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold">
                          <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{media.caption || copy.voiceRecording}</span>
                        </div>
                        <audio
                          controls
                          controlsList={allowMediaDownloads ? undefined : "nodownload"}
                          preload="metadata"
                          src={media.url}
                          onContextMenu={
                            allowMediaDownloads
                              ? undefined
                              : (e) => e.preventDefault()
                          }
                          className="w-full"
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              <InteractiveElementsRenderer
                elements={interactiveElements}
                theme={theme}
                compact
                onInteract={(event) => onRecordPreviewEvent(event)}
              />

              {selectedMusic && (
                <div className="mt-6">
                  <LetterMusicPlayer
                    music={selectedMusic}
                    allowAutoplayOnMount={false}
                    compact
                  />
                </div>
              )}

              <LetterSignature
                theme={theme}
                closing={closing || studioCopy.defaultBlankClosing}
                sender={
                  isAnonymous
                    ? studioCopy.anonymousSenderFallback
                    : sender || studioCopy.defaultBlankSender
                }
                compact
              />
            </LetterPaper>
          )}
        </div>
      </div>
    </div>
  );
}
