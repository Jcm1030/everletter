"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Flower2,
  Heart,
  Lock,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { PortraitMedallion } from "@/components/appreciation/portrait-medallion";
import {
  ILLUSTRATED_AVATAR_PRESETS,
  PORTRAIT_FRAME_STYLES,
  SYMBOLIC_AVATAR_OPTIONS,
  type AppreciationAvatarType,
  type AppreciationPublicPortrait,
  type IllustratedAvatarPresetId,
  type PortraitFrameStyleId,
  type SupporterOwnProfile,
  type SymbolicAvatarId,
} from "@/lib/support/appreciation-types";

interface SupporterProfileEditorProps {
  open: boolean;
  initialProfile: SupporterOwnProfile | null;
  manageToken: string | null;
  onClose: () => void;
  onProfileUpdated: (
    nextProfile: SupporterOwnProfile,
    nextPortraits?: AppreciationPublicPortrait[]
  ) => void;
}

export function SupporterProfileEditor({
  open,
  initialProfile,
  manageToken,
  onClose,
  onProfileUpdated,
}: SupporterProfileEditorProps) {
  const [profile, setProfile] = useState<SupporterOwnProfile | null>(
    initialProfile
  );
  const [displayUsername, setDisplayUsername] = useState(
    initialProfile?.displayUsername ?? ""
  );
  const [participateAnonymously, setParticipateAnonymously] = useState(
    initialProfile?.participateAnonymously ?? false
  );
  const [isPublic, setIsPublic] = useState(initialProfile?.isPublic ?? false);
  const [consentGranted, setConsentGranted] = useState(
    initialProfile?.consentGranted ?? false
  );
  const [avatarType, setAvatarType] = useState<AppreciationAvatarType>(
    initialProfile?.avatarType ?? "symbolic"
  );
  const [avatarPreset, setAvatarPreset] = useState<IllustratedAvatarPresetId>(
    initialProfile?.avatarPreset ?? "rose-botanist"
  );
  const [avatarSymbol, setAvatarSymbol] = useState<SymbolicAvatarId>(
    initialProfile?.avatarSymbol ?? "flower"
  );
  const [monogramText, setMonogramText] = useState(
    initialProfile?.monogramText ?? ""
  );
  const [frameStyle, setFrameStyle] = useState<PortraitFrameStyleId>(
    initialProfile?.frameStyle ?? "champagne-gold"
  );

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setProfile(initialProfile);
    if (initialProfile) {
      setDisplayUsername(initialProfile.displayUsername ?? "");
      setParticipateAnonymously(initialProfile.participateAnonymously);
      setIsPublic(initialProfile.isPublic);
      setConsentGranted(initialProfile.consentGranted);
      setAvatarType(initialProfile.avatarType);
      setAvatarPreset(initialProfile.avatarPreset ?? "rose-botanist");
      setAvatarSymbol(initialProfile.avatarSymbol);
      setMonogramText(initialProfile.monogramText ?? "");
      setFrameStyle(initialProfile.frameStyle);
    }
  }, [initialProfile]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  if (!open) {
    return null;
  }

  const refreshPublicGarden = async (): Promise<
    AppreciationPublicPortrait[] | undefined
  > => {
    try {
      const res = await fetch("/api/appreciation");
      if (!res.ok) return undefined;
      const json = (await res.json()) as {
        portraits?: AppreciationPublicPortrait[];
      };
      return Array.isArray(json.portraits) ? json.portraits : undefined;
    } catch {
      return undefined;
    }
  };

  const handlePhotoSelect = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setNotice(null);

    if (file.size > 2 * 1024 * 1024) {
      setError("Portrait photo must be 2 MB or smaller.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (manageToken) {
        formData.append("manageToken", manageToken);
      }

      const res = await fetch("/api/appreciation/avatar", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        profile?: SupporterOwnProfile;
        error?: string;
      };

      if (!res.ok || !json.profile) {
        setError(json.error || "Unable to upload portrait photo.");
        return;
      }

      setProfile(json.profile);
      setAvatarType("uploaded");
      setParticipateAnonymously(false);
      setNotice("Portrait photo uploaded. Preview updates live above.");
      const updatedPortraits = await refreshPublicGarden();
      onProfileUpdated(json.profile, updatedPortraits);
    } catch {
      setError("Network error while uploading portrait photo.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleRemovePhoto = async () => {
    setError(null);
    setNotice(null);
    setUploading(true);
    try {
      const res = await fetch("/api/appreciation/avatar", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(manageToken ? { manageToken } : {}),
        }),
      });
      const json = (await res.json()) as {
        profile?: SupporterOwnProfile;
        error?: string;
      };
      if (!res.ok || !json.profile) {
        setError(json.error || "Unable to remove uploaded photo.");
        return;
      }
      setProfile(json.profile);
      setAvatarType("symbolic");
      setNotice("Uploaded photo removed cleanly.");
      const updatedPortraits = await refreshPublicGarden();
      onProfileUpdated(json.profile, updatedPortraits);
    } catch {
      setError("Network error while removing photo.");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (isPublic && !consentGranted) {
      setError(
        "Please check the consent confirmation before sharing your profile in the Garden."
      );
      return;
    }

    if (
      !participateAnonymously &&
      avatarType === "uploaded" &&
      !profile?.hasUploadedAvatar
    ) {
      setError("Please upload a photo or pick an illustrated/symbolic avatar.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/appreciation/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(manageToken ? { manageToken } : {}),
          displayUsername: participateAnonymously
            ? null
            : displayUsername.trim() || null,
          participateAnonymously,
          isPublic,
          consentGranted: isPublic ? consentGranted : false,
          avatarType: participateAnonymously ? "anonymous" : avatarType,
          avatarPreset: avatarType === "illustrated" ? avatarPreset : null,
          avatarSymbol,
          monogramText:
            avatarType === "symbolic" && avatarSymbol === "monogram"
              ? monogramText.trim() || "E"
              : null,
          frameStyle,
        }),
      });

      const json = (await res.json()) as {
        profile?: SupporterOwnProfile;
        error?: string;
      };

      if (!res.ok || !json.profile) {
        setError(json.error || "Unable to save your Garden profile.");
        return;
      }

      setProfile(json.profile);
      const updatedPortraits = await refreshPublicGarden();
      onProfileUpdated(json.profile, updatedPortraits);

      if (isPublic && json.profile.verificationStatus !== "CONFIRMED") {
        setNotice(
          "Preferences saved! Your profile remains private until the developer manually verifies your Maya support contribution."
        );
      } else if (isPublic) {
        setNotice("Your portrait has been published to the Garden of Appreciation.");
      } else {
        setNotice("Saved privately. Your appreciation stays completely private.");
      }
    } catch {
      setError("Network error while saving your preferences.");
    } finally {
      setSaving(false);
    }
  };

  const handleWithdraw = async () => {
    setError(null);
    setNotice(null);
    setWithdrawing(true);
    try {
      const res = await fetch("/api/appreciation/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(manageToken ? { manageToken } : {}),
        }),
      });
      const json = (await res.json()) as {
        profile?: SupporterOwnProfile;
        error?: string;
      };
      if (!res.ok || !json.profile) {
        setError(json.error || "Unable to withdraw public participation.");
        return;
      }
      setProfile(json.profile);
      setIsPublic(false);
      setConsentGranted(false);
      const updatedPortraits = await refreshPublicGarden();
      onProfileUpdated(json.profile, updatedPortraits);
      setNotice(
        "Your public Garden entry has been withdrawn and removed immediately."
      );
    } catch {
      setError("Network error while withdrawing participation.");
    } finally {
      setWithdrawing(false);
    }
  };

  const effectivePreviewType: AppreciationAvatarType = participateAnonymously
    ? "anonymous"
    : avatarType;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-[#2d1f24]/55 sm:items-stretch"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="supporter-editor-heading"
        onClick={(e) => e.stopPropagation()}
        className="flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-[2rem] border-t border-[#c8a26b]/45 bg-[#fcf8f3] shadow-2xl sm:h-full sm:max-w-lg sm:rounded-none sm:rounded-l-[2rem] sm:border-l sm:border-t-0"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#c8a26b]/25 px-6 py-5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9b3b54]">
              <Flower2 className="h-3.5 w-3.5 text-[#6f836a]" aria-hidden="true" />
              <span>Garden of Appreciation</span>
            </p>
            <h2
              id="supporter-editor-heading"
              className="font-display mt-1 text-2xl font-semibold text-[#2d1f24] sm:text-3xl"
            >
              Supporter Portrait Studio
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close supporter profile studio"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#c8a26b]/35 bg-white text-[#5e4b51] transition-colors hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {!profile ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#c8a26b]/35 bg-[#f6efe6]/70 p-5 text-sm leading-relaxed text-[#5e4b51]">
                <p className="font-display text-xl font-semibold text-[#2d1f24]">
                  For Verified EVERLETTER Supporters
                </p>
                <p className="mt-2">
                  The Garden of Appreciation honors supporters whose Maya contributions have been manually verified by the developer. Participation is always optional—and supporter identity remains private by default.
                </p>
                <ul className="mt-3 space-y-1.5 text-xs text-[#5e4b51]">
                  <li>• Never requires a personal photo or real name.</li>
                  <li>• Amounts, references, and Maya numbers are never shown.</li>
                  <li>• Sign in or open your personal supporter invitation link to customize or withdraw your frame.</li>
                </ul>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    window.dispatchEvent(
                      new CustomEvent("everletter:open-support-modal")
                    );
                  }}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full bg-[#9b3b54] px-5 py-2.5 text-sm font-semibold text-[#fcf8f3] hover:bg-[#7c2b41]"
                >
                  <Heart className="h-4 w-4" fill="currentColor" aria-hidden="true" />
                  <span>Support the Developer</span>
                </button>
                <Link
                  href="/sign-in?redirect=/appreciation"
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-full border border-[#c8a26b]/45 bg-white px-5 py-2.5 text-sm font-semibold text-[#2d1f24] hover:border-[#9b3b54]/50"
                >
                  Sign In to Manage
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-6">
              {/* Manual Verification Status Banner */}
              <div
                className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs leading-relaxed ${
                  profile.verificationStatus === "CONFIRMED"
                    ? "border-[#8fa189]/45 bg-[#eef3ec] text-[#3f503c]"
                    : profile.verificationStatus === "REJECTED"
                    ? "border-[#9b3b54]/35 bg-[#fdf3f4] text-[#7c2b41]"
                    : "border-[#c8a26b]/40 bg-[#f6efe6]/80 text-[#7c5c2e]"
                }`}
              >
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold uppercase tracking-[0.12em]">
                    Support Verification: {profile.verificationStatus}
                  </p>
                  <p className="mt-0.5">
                    {profile.verificationStatus === "CONFIRMED"
                      ? "Your Maya contribution is manually verified. You may keep your appreciation private or choose to appear in the Garden below."
                      : profile.verificationStatus === "REJECTED"
                      ? "This support record was not verified, so it remains private and cannot appear publicly."
                      : "Your support note is pending manual developer verification. You can preview your portrait now; nothing appears publicly until confirmed."}
                  </p>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-2xl border border-[#9b3b54]/30 bg-[#fdf3f4] p-3.5 text-xs text-[#7c2b41]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {notice && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-2xl border border-[#8fa189]/45 bg-[#eef3ec] p-3.5 text-xs text-[#3f503c]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{notice}</span>
                </div>
              )}

              {/* Live Garden Appearance Preview */}
              <div className="rounded-3xl border border-[#c8a26b]/30 bg-gradient-to-b from-[#f6efe6]/80 to-[#eef3ec]/45 p-5">
                <p className="text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6f836a]">
                  Live Garden Preview
                </p>
                <div className="mt-4 flex justify-center">
                  <PortraitMedallion
                    displayName={displayUsername || "Kind Supporter"}
                    isAnonymous={participateAnonymously}
                    avatarType={effectivePreviewType}
                    avatarPreset={avatarPreset}
                    avatarSymbol={avatarSymbol}
                    monogramText={monogramText}
                    avatarImageUrl={profile.avatarImageUrl}
                    frameStyle={frameStyle}
                    size="md"
                    subtitle={
                      !isPublic
                        ? "Private Preview"
                        : profile.verificationStatus !== "CONFIRMED"
                        ? "Pending Verification"
                        : participateAnonymously
                        ? "Anonymous Bloom"
                        : "Garden Preview"
                    }
                  />
                </div>
              </div>

              {/* Privacy & Anonymity */}
              <fieldset className="space-y-3 rounded-2xl border border-[#c8a26b]/30 bg-white p-4">
                <legend className="px-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5e4b51]">
                  Privacy & Participation (Private by Default)
                </legend>

                <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-[#c8a26b]/25 px-3 py-2 text-sm text-[#2d1f24]">
                  <input
                    type="radio"
                    name="profile-visibility"
                    checked={!isPublic}
                    onChange={() => {
                      setIsPublic(false);
                      setConsentGranted(false);
                    }}
                    className="h-4 w-4 accent-[#9b3b54]"
                  />
                  <EyeOff className="h-4 w-4 text-[#856f76]" aria-hidden="true" />
                  <span>Keep my appreciation completely private</span>
                </label>

                <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-[#c8a26b]/25 px-3 py-2 text-sm text-[#2d1f24]">
                  <input
                    type="radio"
                    name="profile-visibility"
                    checked={isPublic}
                    onChange={() => setIsPublic(true)}
                    className="h-4 w-4 accent-[#9b3b54]"
                  />
                  <Eye className="h-4 w-4 text-[#6f836a]" aria-hidden="true" />
                  <span>Appear in the Garden of Appreciation</span>
                </label>

                {isPublic && (
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-[#fdf3f4]/80 p-3 text-xs leading-relaxed text-[#5e4b51]">
                    <input
                      type="checkbox"
                      checked={consentGranted}
                      onChange={(e) => setConsentGranted(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#9b3b54]"
                    />
                    <span>
                      I give explicit consent to display this portrait frame publicly in the Garden of Appreciation. I understand amounts, references, and payment info are never shown.
                    </span>
                  </label>
                )}

                <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-[#c8a26b]/20 bg-[#fcf8f3] px-3 py-2 text-sm text-[#2d1f24]">
                  <input
                    type="checkbox"
                    checked={participateAnonymously}
                    onChange={(e) =>
                      setParticipateAnonymously(e.target.checked)
                    }
                    className="h-4 w-4 accent-[#9b3b54]"
                  />
                  <span>Participate anonymously (shows &ldquo;Anonymous Bloom&rdquo; without photo or name)</span>
                </label>
              </fieldset>

              {/* Display Username */}
              {!participateAnonymously && (
                <div>
                  <label
                    htmlFor="appreciation-display-username"
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
                  >
                    Display Username (optional)
                  </label>
                  <input
                    id="appreciation-display-username"
                    type="text"
                    maxLength={40}
                    value={displayUsername}
                    onChange={(e) => setDisplayUsername(e.target.value)}
                    placeholder="Optional name or nickname (e.g. yannie)"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/45 bg-white px-3.5 py-2 text-base sm:text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
                  />
                </div>
              )}

              {/* Avatar Chooser */}
              {!participateAnonymously && (
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e4b51]">
                    Portrait Avatar (Optional)
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "symbolic", label: "Symbolic" },
                        { id: "illustrated", label: "Illustrated" },
                        { id: "uploaded", label: "Photo" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setAvatarType(tab.id)}
                        className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          avatarType === tab.id
                            ? "border-[#9b3b54] bg-[#fdf3f4] text-[#7c2b41]"
                            : "border-[#c8a26b]/35 bg-white text-[#5e4b51] hover:border-[#9b3b54]/45"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {avatarType === "symbolic" && (
                    <div className="space-y-3 rounded-2xl border border-[#c8a26b]/25 bg-white p-3.5">
                      <div className="grid grid-cols-2 gap-2">
                        {SYMBOLIC_AVATAR_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAvatarSymbol(opt.id)}
                            className={`rounded-xl border p-2.5 text-left transition-colors ${
                              avatarSymbol === opt.id
                                ? "border-[#9b3b54] bg-[#fdf3f4]/70"
                                : "border-[#c8a26b]/25 bg-[#fcf8f3]"
                            }`}
                          >
                            <p className="text-xs font-semibold text-[#2d1f24]">
                              {opt.label}
                            </p>
                            <p className="text-[11px] text-[#856f76]">
                              {opt.description}
                            </p>
                          </button>
                        ))}
                      </div>

                      {avatarSymbol === "monogram" && (
                        <div>
                          <label
                            htmlFor="appreciation-monogram"
                            className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
                          >
                            Monogram Letters (1–3 chars)
                          </label>
                          <input
                            id="appreciation-monogram"
                            type="text"
                            maxLength={3}
                            value={monogramText}
                            onChange={(e) => setMonogramText(e.target.value)}
                            placeholder="E.g. CR"
                            className="mt-1 min-h-[42px] w-28 rounded-xl border border-[#c8a26b]/45 bg-white px-3 py-1.5 text-center font-display text-lg uppercase text-[#2d1f24]"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {avatarType === "illustrated" && (
                    <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[#c8a26b]/25 bg-white p-3.5">
                      {ILLUSTRATED_AVATAR_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setAvatarPreset(preset.id)}
                          className={`rounded-xl border p-2.5 text-left transition-colors ${
                            avatarPreset === preset.id
                              ? "border-[#9b3b54] bg-[#fdf3f4]/75"
                              : "border-[#c8a26b]/25 bg-[#fcf8f3]"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="h-4 w-4 shrink-0 rounded-full border border-[#c8a26b]/40"
                              style={{ backgroundColor: preset.accentHex }}
                              aria-hidden="true"
                            />
                            <span className="text-xs font-semibold text-[#2d1f24]">
                              {preset.label}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#856f76]">
                            {preset.subtitle}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}

                  {avatarType === "uploaded" && (
                    <div className="space-y-3 rounded-2xl border border-[#c8a26b]/25 bg-white p-4">
                      <p className="text-xs leading-relaxed text-[#5e4b51]">
                        Optional PNG, JPEG, or WebP portrait (max 2 MB). Stored privately and never shared if your entry is private or withdrawn.
                      </p>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        aria-label="Upload personal portrait photo"
                        onChange={handlePhotoSelect}
                        className="sr-only"
                      />

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#c8a26b]/50 bg-[#fcf8f3] px-4 py-2 text-xs font-semibold text-[#2d1f24] hover:border-[#9b3b54] disabled:opacity-60"
                        >
                          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {uploading
                              ? "Uploading..."
                              : profile.hasUploadedAvatar
                              ? "Replace Photo"
                              : "Choose Photo"}
                          </span>
                        </button>

                        {profile.hasUploadedAvatar && (
                          <button
                            type="button"
                            disabled={uploading}
                            onClick={handleRemovePhoto}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#9b3b54]/35 bg-[#fdf3f4] px-4 py-2 text-xs font-semibold text-[#7c2b41] hover:bg-[#f7dfe3] disabled:opacity-60"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Remove Photo</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Portrait Frame Style */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5e4b51]">
                  Portrait Frame Style
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {PORTRAIT_FRAME_STYLES.map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setFrameStyle(style.id)}
                      className={`flex min-h-[44px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        frameStyle === style.id
                          ? "border-[#9b3b54] bg-[#fdf3f4] text-[#7c2b41]"
                          : "border-[#c8a26b]/30 bg-white text-[#2d1f24] hover:border-[#9b3b54]/45"
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                        style={{ backgroundColor: style.frameHex }}
                        aria-hidden="true"
                      />
                      <span>{style.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2.5 border-t border-[#c8a26b]/20 pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#9b3b54] px-6 py-2.5 text-sm font-semibold text-[#fcf8f3] shadow-sm transition-colors hover:bg-[#7c2b41] disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {saving
                      ? "Saving..."
                      : isPublic
                      ? "Save & Publish Portrait"
                      : "Save Private Preferences"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[#c8a26b]/45 bg-white px-5 py-2 text-xs font-semibold text-[#5e4b51] hover:text-[#2d1f24]"
                >
                  Preview Garden Scene
                </button>

                {(profile.isPublic || profile.publicationStatus === "APPROVED") && (
                  <button
                    type="button"
                    disabled={withdrawing}
                    onClick={handleWithdraw}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-[#9b3b54]/30 bg-[#fdf3f4]/70 px-4 py-2 text-xs font-semibold text-[#7c2b41] hover:bg-[#f7dfe3] disabled:opacity-60"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {withdrawing
                        ? "Withdrawing..."
                        : "Withdraw Public Participation"}
                    </span>
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </aside>
    </div>
  );
}
