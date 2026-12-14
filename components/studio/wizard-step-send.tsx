"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarClock,
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Lock,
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
import type { LetterMusic } from "@/lib/letters/types";

interface WizardStepSendProps {
  occasionSlug: string;
  occasionName: string;
  recipientName: string;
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
}

export function WizardStepSend({
  occasionSlug,
  occasionName,
  recipientName,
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
}: WizardStepSendProps) {
  const { locale } = useLocale();
  const studioCopy = getStudioCopy(locale);
  const copy = studioCopy.sendStep;
  const [sealed, setSealed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const previewSheetStyle = resolveLetterSheetStyle(theme);
  const previewPaper =
    LETTER_PAPER_PALETTES[previewSheetStyle.paperColor] ??
    LETTER_PAPER_PALETTES.ivory;
  const safePreviewMedia = mediaItems.filter((item) =>
    isSafeStudioMediaUrl(item.url, true)
  );

  const preSendErrors = validateBeforeSending(
    {
      occasionSlug,
      recipientName,
      recipient,
      sender,
      isAnonymous,
      body,
      mediaItems,
      scheduledAt: scheduledAt || null,
      expiresAt: expiresAt || null,
      letterPassword: letterPassword || undefined,
    },
    locale
  );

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
        <section className="rounded-3xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-5 letter-card-shadow">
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
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#9b3b54]/45 bg-[#f7dfe3]/60 px-4 py-2 text-xs font-semibold text-[#7c2b41] transition-colors hover:bg-[#f7dfe3]"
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
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#c8a26b]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
            >
              <Edit3 className="h-3 w-3" aria-hidden="true" />
              <span>{copy.editDetails}</span>
            </button>
            <button
              type="button"
              onClick={() => onJumpToStep(4)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#c8a26b]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
            >
              <Edit3 className="h-3 w-3" aria-hidden="true" />
              <span>{copy.editText}</span>
            </button>
            <button
              type="button"
              onClick={() => onJumpToStep(5)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#c8a26b]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
            >
              <Edit3 className="h-3 w-3" aria-hidden="true" />
              <span>{copy.editMedia}</span>
            </button>
            <button
              type="button"
              onClick={() => onJumpToStep(6)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#c8a26b]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
            >
              <Edit3 className="h-3 w-3" aria-hidden="true" />
              <span>{copy.editMoments}</span>
            </button>
          </div>
        </section>

        {/* Delivery & Privacy Settings */}
        <section className="rounded-3xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-5 space-y-5 letter-card-shadow">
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
                className="min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white py-2 pl-3.5 pr-11 text-sm text-[#2d1f24]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? copy.hidePasscode : copy.showPasscode}
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#5e4b51] hover:bg-[#f6efe6]"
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
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-xs text-[#2d1f24]"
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
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-xs text-[#2d1f24]"
                />
              </div>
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

          <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#c8a26b]/30 bg-[#f6efe6]/55 px-4 py-3 text-xs text-[#2d1f24]">
            <span>
              <strong className="block font-semibold">{copy.readNotifyTitle}</strong>
              <span className="text-[#5e4b51]">{copy.readNotifyDesc}</span>
            </span>
            <input
              type="checkbox"
              checked={notifyOnOpen}
              onChange={(e) => onToggleNotifyOnOpen(e.target.checked)}
              className="h-4 w-4 shrink-0 accent-[#9b3b54]"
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
        <section className="rounded-3xl border border-[#c8a26b]/40 bg-[#fcf8f3] p-5 space-y-4 letter-card-shadow">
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
                          className="shrink-0 rounded-full border border-[#9b3b54]/30 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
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

          {sentShareUrl ? (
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
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#485a44] px-4 py-2 text-xs font-semibold text-[#fcf8f3] hover:bg-[#374634]"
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
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#6f836a]/45 bg-white px-4 py-2 text-xs font-semibold text-[#2d1f24] hover:bg-[#fcf8f3]"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.shareNativeBtn}</span>
                  </button>
                )}
                <Link
                  href={sentShareUrl}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#6f836a]/45 bg-white px-4 py-2 text-xs font-semibold text-[#2d1f24] hover:bg-[#fcf8f3]"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.openLetter}</span>
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[44px] items-center rounded-full border border-[#c8a26b]/45 bg-white px-4 py-2 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
                >
                  {copy.viewInMemories}
                </Link>
              </div>
            </div>
          ) : confirmOpen ? (
            <div
              role="region"
              aria-label={copy.confirmRegionAria}
              className="rounded-2xl border border-[#9b3b54]/35 bg-[#fdf3f4] p-4 space-y-3"
            >
              <p className="font-display text-xl font-semibold text-[#2d1f24]">
                {copy.confirmHeading}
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
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#9b3b54] px-5 py-2.5 text-sm font-semibold text-[#fcf8f3] transition-colors hover:bg-[#7c2b41] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>{sending ? copy.sealingBtn : copy.confirmSendBtn}</span>
                </button>
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => setConfirmOpen(false)}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#c8a26b]/45 bg-white px-4 py-2 text-sm font-semibold text-[#5e4b51] hover:text-[#2d1f24]"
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
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#9b3b54] px-6 py-2.5 text-sm font-semibold text-[#fcf8f3] transition-colors hover:bg-[#7c2b41] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{copy.sealAndSendBtn}</span>
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Right Column: Live Interactive Recipient Card Preview */}
      <div className="lg:col-span-6">
        <div className="sticky top-6 rounded-3xl border border-[#c8a26b]/35 bg-[#f6efe6] p-5 sm:p-7 letter-card-shadow">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs uppercase tracking-[0.18em] text-[#856f76]">
            <span>{copy.previewLabel(occasionName)}</span>
            <button
              type="button"
              onClick={() => setSealed((prev) => !prev)}
              className="rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-3 py-1 text-[11px] font-semibold tracking-normal text-[#7c2b41] normal-case hover:bg-[#f7dfe3]/50"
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
                            playsInline
                            preload="metadata"
                            src={media.url}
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
                          preload="metadata"
                          src={media.url}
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
