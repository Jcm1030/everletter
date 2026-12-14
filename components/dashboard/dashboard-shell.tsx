"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  BookHeart,
  ExternalLink,
  Feather,
  Flower2,
  Lock,
  LogOut,
  Mail,
  PenLine,
  ShieldCheck,
} from "lucide-react";
import { Wordmark } from "@/components/branding/wordmark";
import { LanguageToggle, useLocale } from "@/components/i18n/locale-provider";
import type { RecipientInteractionEvent } from "@/lib/experiences/types";
import { normalizeLocale } from "@/lib/i18n";
import type { LetterSummaryRecord } from "@/lib/letters/types";
import { getOccasionNameBySlugOrName } from "@/lib/occasions";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface DashboardShellProps {
  userEmail: string;
  displayName: string | null;
  preferredLocale: string;
  isDeveloper?: boolean;
  letters?: LetterSummaryRecord[];
}

interface RoseActivitySummary {
  elementId: string;
  opened: boolean;
  firstInteractionAt: string;
  completed: boolean;
  secondMessageRevealed: boolean;
}

function summarizeRoseInteractions(
  events: RecipientInteractionEvent[]
): RoseActivitySummary[] {
  const byId = new Map<string, RoseActivitySummary>();

  for (const ev of events) {
    if (ev.elementType !== "blooming_flower") {
      continue;
    }
    const existing = byId.get(ev.elementId);
    const isOpenedEvent =
      ev.interactionKind === "flower_bloomed" ||
      ev.interactionKind === "rose_completed" ||
      ev.interactionKind === "rose_second_message_revealed";
    const isCompletedEvent = ev.interactionKind === "rose_completed";
    const isSecondEvent = ev.interactionKind === "rose_second_message_revealed";

    if (!existing) {
      byId.set(ev.elementId, {
        elementId: ev.elementId,
        opened: isOpenedEvent,
        firstInteractionAt: ev.createdAt,
        completed: isCompletedEvent,
        secondMessageRevealed: isSecondEvent,
      });
    } else {
      const earlier =
        Date.parse(ev.createdAt) < Date.parse(existing.firstInteractionAt)
          ? ev.createdAt
          : existing.firstInteractionAt;
      byId.set(ev.elementId, {
        elementId: ev.elementId,
        opened: existing.opened || isOpenedEvent,
        firstInteractionAt: earlier,
        completed: existing.completed || isCompletedEvent,
        secondMessageRevealed: existing.secondMessageRevealed || isSecondEvent,
      });
    }
  }

  return Array.from(byId.values());
}

function formatActivityTimestamp(raw: string, locale: "en" | "fil"): string {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return raw;
  }
  return parsed.toLocaleString(locale === "fil" ? "en-PH" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function DashboardShell({
  userEmail,
  displayName,
  preferredLocale,
  isDeveloper = false,
  letters = [],
}: DashboardShellProps) {
  const router = useRouter();
  const { locale } = useLocale(normalizeLocale(preferredLocale));
  const isFil = locale === "fil";
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [expandedActivityId, setExpandedActivityId] = useState<string | null>(
    null
  );
  const [activityEventsByLetter, setActivityEventsByLetter] = useState<
    Record<string, RecipientInteractionEvent[]>
  >({});
  const [activityLoadingId, setActivityLoadingId] = useState<string | null>(
    null
  );
  const [activityErrorByLetter, setActivityErrorByLetter] = useState<
    Record<string, string>
  >({});

  const drafts = letters.filter((item) => item.status === "draft");
  const sentLetters = letters.filter((item) => item.status === "sent");

  async function handleToggleActivity(letterId: string) {
    if (expandedActivityId === letterId) {
      setExpandedActivityId(null);
      return;
    }

    setExpandedActivityId(letterId);
    if (activityEventsByLetter[letterId]) {
      return;
    }

    setActivityLoadingId(letterId);
    setActivityErrorByLetter((prev) => {
      const next = { ...prev };
      delete next[letterId];
      return next;
    });

    try {
      const res = await fetch(
        `/api/letters/interactions?letterId=${encodeURIComponent(letterId)}`
      );
      if (!res.ok) {
        setActivityErrorByLetter((prev) => ({
          ...prev,
          [letterId]: isFil
            ? "Hindi ma-load ang aktibidad ng liham ngayon."
            : "Unable to load letter activity right now.",
        }));
        return;
      }
      const data = (await res.json()) as {
        events?: RecipientInteractionEvent[];
      };
      setActivityEventsByLetter((prev) => ({
        ...prev,
        [letterId]: Array.isArray(data.events) ? data.events : [],
      }));
    } catch {
      setActivityErrorByLetter((prev) => ({
        ...prev,
        [letterId]: isFil
          ? "Nagkaroon ng problema sa pagkuha ng aktibidad."
          : "Network error while loading letter activity.",
      }));
    } finally {
      setActivityLoadingId((prev) => (prev === letterId ? null : prev));
    }
  }

  async function handleSignOut() {
    setSignOutError(null);
    const supabase = createSupabaseBrowserClient();

    if (!supabase) {
      setSignOutError(
        isFil
          ? "Hindi maka-sign out ngayon dahil hindi naka-configure ang authentication."
          : "Unable to sign out right now because authentication is not configured."
      );
      return;
    }

    setSigningOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setSignOutError(
          error.message ||
            (isFil
              ? "Nabigo ang pag-sign out. Pakisubukan muli."
              : "Sign-out failed. Please try again.")
        );
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setSignOutError(
        isFil
          ? "Sign-out failed dahil sa network error. Pakisubukan muli."
          : "Sign-out failed due to a network error. Please try again."
      );
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#fcf8f3]">
      <header className="border-b border-[#b8536b]/12 bg-[#fcf8f3]/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <Wordmark href="/dashboard" />
          <div className="flex items-center gap-2.5">
            <LanguageToggle compact />
            <span className="hidden text-xs text-[#5e4b51] sm:inline">
              {displayName || userEmail}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 px-4 py-2 text-xs font-semibold text-[#2d1f24] transition-colors hover:border-[#9b3b54]/50 hover:bg-[#f7dfe3]/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {signingOut
                  ? isFil
                    ? "Nag-sa-sign out..."
                    : "Signing out..."
                  : isFil
                    ? "Mag-sign out"
                    : "Sign out"}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {signOutError && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-2xl border border-[#9b3b54]/30 bg-[#fdf3f4] p-4 text-sm text-[#7c2b41]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{signOutError}</span>
          </div>
        )}

        <div className="rounded-3xl border border-[#c8a26b]/35 bg-[#f6efe6]/80 p-6 sm:p-8 letter-card-shadow">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#9b3b54]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{isFil ? "Pribadong Espasyo" : "Private Workspace"}</span>
              </p>
              <h1 className="font-display mt-2 text-3xl font-semibold text-[#2d1f24] sm:text-4xl">
                {isFil ? "Aking mga Alaala" : "My Memories"}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5e4b51]">
                {isFil
                  ? `Maligayang pagdating${displayName ? `, ${displayName}` : ""}. Ang iyong mga liham at draft ay pribado sa account na ito.`
                  : `Welcome${displayName ? `, ${displayName}` : ""}. Your saved drafts and private letters stay protected in your account.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
              {isDeveloper && (
                <Link
                  href="/dashboard/support"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#c8a26b]/50 bg-[#fcf8f3] px-5 py-2.5 text-sm font-semibold text-[#7c2b41] transition-colors hover:bg-[#fdf3f4]"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{isFil ? "Suriin ang Suporta" : "Verify Support"}</span>
                </Link>
              )}

              <Link
                href="/create"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#9b3b54] px-6 py-3 text-sm font-semibold text-[#fcf8f3] transition-colors hover:bg-[#7c2b41]"
              >
                <Feather className="h-4 w-4" aria-hidden="true" />
                <span>{isFil ? "Sumulat ng Liham" : "Create a Letter"}</span>
              </Link>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-5 md:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Mail className="h-5 w-5 text-[#9b3b54]" aria-hidden="true" />
                  <h2 className="font-display text-xl font-semibold text-[#2d1f24]">
                    {isFil ? "Naipadala at Drafts" : "Sent & Drafts"}
                  </h2>
                </div>
                <span className="text-xs font-medium text-[#856f76]">
                  {isFil
                    ? `${drafts.length} draft · ${sentLetters.length} naipadala`
                    : `${drafts.length} drafts · ${sentLetters.length} sent`}
                </span>
              </div>

              {letters.length === 0 ? (
                <div className="mt-3 space-y-3">
                  <p className="text-sm text-[#5e4b51]">
                    {isFil
                      ? "Wala pang naka-save na draft o liham. Magsimula at awtomatikong mase-save ito rito."
                      : "No saved drafts or sent letters yet. Start composing and your work will autosave here."}
                  </p>
                  <Link
                    href="/create"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-[#fdf6ef] px-4 py-1.5 text-xs font-semibold text-[#7c2b41] hover:bg-[#f7dfe3]/60"
                  >
                    <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {isFil ? "Simulan ang unang liham" : "Begin your first letter"}
                    </span>
                  </Link>
                </div>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {letters.map((item) => {
                    const isActivityOpen = expandedActivityId === item.id;
                    const events = activityEventsByLetter[item.id] ?? [];
                    const roseSummaries = summarizeRoseInteractions(events);
                    const activityLoading = activityLoadingId === item.id;
                    const activityError = activityErrorByLetter[item.id];

                    return (
                      <li
                        key={item.id}
                        className="rounded-xl border border-[#c8a26b]/25 bg-[#fdf6ef]/70 px-4 py-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${
                                  item.status === "sent"
                                    ? "bg-[#eef3ec] text-[#485a44]"
                                    : "bg-[#f7dfe3] text-[#7c2b41]"
                                }`}
                              >
                                {item.status === "sent"
                                  ? isFil
                                    ? "Naipadala"
                                    : "Sent"
                                  : isFil
                                    ? `Draft · Hakbang ${item.wizardStep} ng 7`
                                    : `Draft · Step ${item.wizardStep} of 7`}
                              </span>
                              <span className="text-xs font-medium text-[#856f76]">
                                {getOccasionNameBySlugOrName(
                                  item.occasionSlug || item.occasion,
                                  locale
                                )}
                              </span>
                              {item.hasPassword && (
                                <span
                                  title={
                                    isFil
                                      ? "Protektado ng passcode"
                                      : "Passcode protected"
                                  }
                                  className="inline-flex items-center gap-1 text-[11px] text-[#5e4b51]"
                                >
                                  <Lock className="h-3 w-3" aria-hidden="true" />
                                  <span>Passcode</span>
                                </span>
                              )}
                            </div>
                            <p className="mt-1 truncate text-sm font-semibold text-[#2d1f24]">
                              {isFil ? "Para kay " : "To "}
                              {item.recipientName ||
                                item.recipient ||
                                (isFil ? "Tatanggap" : "Recipient")}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {item.status === "draft" ? (
                              <Link
                                href={`/create?draft=${encodeURIComponent(item.id)}`}
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#9b3b54] px-4 py-1.5 text-xs font-semibold text-[#fcf8f3] hover:bg-[#7c2b41]"
                              >
                                <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>
                                  {isFil ? "Ipagpatuloy ang draft" : "Resume draft"}
                                </span>
                              </Link>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  aria-expanded={isActivityOpen}
                                  onClick={() => handleToggleActivity(item.id)}
                                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-3.5 py-1.5 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
                                >
                                  <Activity className="h-3.5 w-3.5 text-[#9b3b54]" aria-hidden="true" />
                                  <span>
                                    {isFil ? "Aktibidad ng Liham" : "Letter Activity"}
                                  </span>
                                </button>
                                <Link
                                  href={`/letter/${encodeURIComponent(item.shareToken)}?from=%2Fdashboard`}
                                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-white px-4 py-1.5 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>
                                    {isFil
                                      ? "Buksan ang pribadong link"
                                      : "Open private link"}
                                  </span>
                                </Link>
                              </>
                            )}
                          </div>
                        </div>

                        {isActivityOpen && item.status === "sent" && (
                          <div
                            aria-label={
                              isFil ? "Pribadong Aktibidad ng Liham" : "Private Letter Activity"
                            }
                            className="mt-3 rounded-xl border border-[#c8a26b]/30 bg-white/85 p-3.5 text-xs text-[#2d1f24]"
                          >
                            <div className="flex items-center justify-between gap-2 border-b border-[#c8a26b]/20 pb-2">
                              <span className="font-semibold uppercase tracking-[0.14em] text-[#6f836a]">
                                {isFil
                                  ? "Pribadong Aktibidad ng Liham"
                                  : "Private Letter Activity"}
                              </span>
                            </div>

                            {activityLoading ? (
                              <p className="mt-2.5 text-[#5e4b51]">
                                {isFil ? "Nilo-load ang aktibidad..." : "Loading activity..."}
                              </p>
                            ) : activityError ? (
                              <p role="alert" className="mt-2.5 text-[#9b3b54]">
                                {activityError}
                              </p>
                            ) : events.length === 0 ? (
                              <p className="mt-2.5 text-[#5e4b51]">
                                {isFil
                                  ? "Wala pang naitalang interaksyon, o naka-off ang pagsubaybay para sa privacy."
                                  : "No recorded interactions yet, or activity tracking was kept private for this letter."}
                              </p>
                            ) : (
                              <div className="mt-2.5 space-y-2.5">
                                {roseSummaries.length > 0 && (
                                  <div className="space-y-1.5">
                                    {roseSummaries.map((rose) => (
                                      <div
                                        key={rose.elementId}
                                        className="rounded-lg border border-[#c8a26b]/25 bg-[#fdf6ef]/80 px-3 py-2"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#7c2b41]">
                                            <Flower2 className="h-3.5 w-3.5" aria-hidden="true" />
                                            <span>
                                              {isFil ? "Rosas" : "Tap to Bloom Rose"} ({rose.elementId})
                                            </span>
                                          </span>
                                          <span className="rounded-full bg-[#eef3ec] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#485a44]">
                                            {rose.completed
                                              ? isFil
                                                ? "Nakumpleto"
                                                : "Completed"
                                              : rose.opened
                                                ? isFil
                                                  ? "Nabuksan"
                                                  : "Opened"
                                                : isFil
                                                  ? "Hindi pa nabuksan"
                                                  : "Not opened"}
                                          </span>
                                        </div>
                                        <p className="mt-1 text-[11px] text-[#5e4b51]">
                                          {isFil ? "Unang interaksyon:" : "First interaction:"}{" "}
                                          {formatActivityTimestamp(
                                            rose.firstInteractionAt,
                                            locale
                                          )}
                                          {rose.secondMessageRevealed
                                            ? isFil
                                              ? " · Nabuksan ang ikalawang mensahe"
                                              : " · Second message revealed"
                                            : ""}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                )}

                                <ul className="space-y-1">
                                  {events.map((ev) => (
                                    <li
                                      key={ev.id}
                                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#f6efe6]/60 px-2.5 py-1.5"
                                    >
                                      <span>
                                        <strong className="font-semibold">
                                          {ev.interactionKind.replace(/_/g, " ")}
                                        </strong>
                                        <span className="ml-1.5 text-[11px] text-[#856f76]">
                                          ({ev.elementId})
                                        </span>
                                        {ev.responseText ? `: “${ev.responseText}”` : ""}
                                      </span>
                                      <span className="text-[11px] text-[#5e4b51]">
                                        {formatActivityTimestamp(ev.createdAt, locale)}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-5">
                <BookHeart className="h-5 w-5 text-[#9b3b54]" aria-hidden="true" />
                <h2 className="font-display mt-3 text-xl font-semibold text-[#2d1f24]">
                  {isFil ? "Mga Tugon at Keepsake" : "Received & Claimed"}
                </h2>
                <p className="mt-1.5 text-sm text-[#5e4b51]">
                  {isFil
                    ? "Nananatiling pribado ang mga tugon sa bawat naipadalang liham."
                    : "Claimed keepsakes and replies stay privately attached to each sent letter."}
                </p>
              </div>

              <div className="rounded-2xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-5">
                <ShieldCheck className="h-5 w-5 text-[#a8824c]" aria-hidden="true" />
                <h2 className="font-display mt-3 text-xl font-semibold text-[#2d1f24]">
                  {isFil ? "Pribadong Account" : "Account Privacy"}
                </h2>
                <p className="mt-1.5 text-sm text-[#5e4b51]">
                  {isFil
                    ? `Naka-sign in bilang ${userEmail}. Ikaw lamang ang makakakita sa iyong mga draft.`
                    : `Signed in as ${userEmail}. Only your session can access your saved drafts.`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
