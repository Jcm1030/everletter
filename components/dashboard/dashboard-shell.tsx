"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  BookHeart,
  CalendarClock,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Feather,
  Flower2,
  FolderHeart,
  Lock,
  LogOut,
  Mail,
  PenLine,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { Wordmark } from "@/components/branding/wordmark";
import { LanguageToggle, useLocale } from "@/components/i18n/locale-provider";
import type {
  PersonalTemplateRecord,
  RecipientInteractionEvent,
} from "@/lib/experiences/types";
import { normalizeLocale } from "@/lib/i18n";
import {
  formatDateTimeWithTimezone,
  formatUtcDateTime,
  getLocalTimeZone,
  utcIsoToLocalDateTimeInput,
} from "@/lib/letters/timezone";
import type {
  LetterDeliveryStatus,
  LetterSummaryRecord,
} from "@/lib/letters/types";
import { getOccasionNameBySlugOrName } from "@/lib/occasions";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface DashboardShellProps {
  userEmail: string;
  displayName: string | null;
  preferredLocale: string;
  isDeveloper?: boolean;
  letters?: LetterSummaryRecord[];
  initialTemplates?: PersonalTemplateRecord[];
}

type MemoryFilterTab =
  | "all"
  | "delivered"
  | "scheduled"
  | "draft"
  | "attention"
  | "templates";

type MemorySortKey = "updated" | "delivery" | "recipient";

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

function formatActivityLabel(kind: string, isFil: boolean): string {
  switch (kind) {
    case "letter_opened":
      return isFil ? "Binuksan ang liham" : "Letter opened";
    case "message_opened":
      return isFil ? "Binuksan ang nakatagong mensahe" : "Hidden note opened";
    case "question_answered":
      return isFil ? "Sinagot ang tanong" : "Question answered";
    case "scratch_revealed":
      return isFil ? "Nasilip ang scratch card" : "Scratch card revealed";
    case "card_flipped":
      return isFil ? "Binaligtad ang memory card" : "Memory card flipped";
    case "flower_bloomed":
      return isFil ? "Pinindot ang rosas" : "Rose bud touched";
    case "rose_completed":
      return isFil ? "Ganap na namukadkad ang rosas" : "Rose bloomed completely";
    case "rose_second_message_revealed":
      return isFil
        ? "Nabuksan ang ikalawang mensahe ng rosas"
        : "Second rose note revealed";
    case "gift_unwrapped":
      return isFil ? "Binuksan ang digital gift" : "Digital gift unwrapped";
    case "clue_unlocked":
      return isFil ? "Nasagot ang treasure clue" : "Treasure clue unlocked";
    case "treasure_completed":
      return isFil
        ? "Nakumpleto ang treasure hunt"
        : "Treasure hunt completed";
    default:
      return kind.replace(/_/g, " ");
  }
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

function getEffectiveDeliveryStatus(
  item: LetterSummaryRecord
): LetterDeliveryStatus {
  if (item.deliveryStatus) {
    return item.deliveryStatus;
  }
  if (item.status === "sent") {
    if (
      typeof item.scheduledAt === "string" &&
      Date.parse(item.scheduledAt) > Date.now()
    ) {
      return "scheduled";
    }
    return "delivered";
  }
  return "draft";
}

function getSealAccentForStatus(status: LetterDeliveryStatus): {
  envelopeBg: string;
  flapBorder: string;
  sealHex: string;
  eyebrowClass: string;
} {
  switch (status) {
    case "delivered":
      return {
        envelopeBg: "bg-[#eef3ec]",
        flapBorder: "border-[#8fa189]/45",
        sealHex: "#53674f",
        eyebrowClass: "text-[#485a44]",
      };
    case "scheduled":
    case "processing":
      return {
        envelopeBg: "bg-[#fbf0df]",
        flapBorder: "border-[#c8a26b]/55",
        sealHex: "#b08446",
        eyebrowClass: "text-[#8d6731]",
      };
    case "failed":
    case "cancelled":
      return {
        envelopeBg: "bg-[#fdf3f4]",
        flapBorder: "border-[#9b3b54]/35",
        sealHex: "#7c2b41",
        eyebrowClass: "text-[#9b3b54]",
      };
    case "draft":
    default:
      return {
        envelopeBg: "bg-[#f7dfe3]/70",
        flapBorder: "border-[#b8536b]/40",
        sealHex: "#9b3b54",
        eyebrowClass: "text-[#7c2b41]",
      };
  }
}

export function DashboardShell({
  userEmail,
  displayName,
  preferredLocale,
  isDeveloper = false,
  letters = [],
  initialTemplates = [],
}: DashboardShellProps) {
  const router = useRouter();
  const { locale } = useLocale(normalizeLocale(preferredLocale));
  const isFil = locale === "fil";
  const [letterItems, setLetterItems] = useState<LetterSummaryRecord[]>(letters);
  const [templateItems, setTemplateItems] =
    useState<PersonalTemplateRecord[]>(initialTemplates);
  const [templateActionError, setTemplateActionError] = useState<string | null>(
    null
  );
  const [deletingTemplateId, setDeletingTemplateId] = useState<string | null>(
    null
  );
  const [confirmDeleteLetterId, setConfirmDeleteLetterId] = useState<
    string | null
  >(null);
  const [deletingLetterId, setDeletingLetterId] = useState<string | null>(null);
  const [letterDeleteError, setLetterDeleteError] = useState<string | null>(
    null
  );

  const [activeTab, setActiveTab] = useState<MemoryFilterTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<MemorySortKey>("updated");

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
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleInput, setRescheduleInput] = useState<string>("");
  const [scheduleActionLoadingId, setScheduleActionLoadingId] = useState<
    string | null
  >(null);
  const [scheduleActionError, setScheduleActionError] = useState<string | null>(
    null
  );

  const drafts = useMemo(
    () => letterItems.filter((item) => getEffectiveDeliveryStatus(item) === "draft"),
    [letterItems]
  );
  const scheduledLetters = useMemo(
    () =>
      letterItems.filter((item) => {
        const st = getEffectiveDeliveryStatus(item);
        return st === "scheduled" || st === "processing";
      }),
    [letterItems]
  );
  const deliveredLetters = useMemo(
    () =>
      letterItems.filter(
        (item) => getEffectiveDeliveryStatus(item) === "delivered"
      ),
    [letterItems]
  );
  const attentionLetters = useMemo(
    () =>
      letterItems.filter((item) => {
        const st = getEffectiveDeliveryStatus(item);
        return st === "failed" || st === "cancelled";
      }),
    [letterItems]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleLetters = useMemo(() => {
    if (activeTab === "templates") return [];

    const filteredByTab = letterItems.filter((item) => {
      const st = getEffectiveDeliveryStatus(item);
      if (activeTab === "delivered") return st === "delivered";
      if (activeTab === "scheduled")
        return st === "scheduled" || st === "processing";
      if (activeTab === "draft") return st === "draft";
      if (activeTab === "attention")
        return st === "failed" || st === "cancelled";
      return true;
    });

    const filteredByQuery = normalizedQuery
      ? filteredByTab.filter((item) => {
          const occasionLabel = getOccasionNameBySlugOrName(
            item.occasionSlug || item.occasion,
            locale
          );
          const haystack = [
            item.recipientName,
            item.recipient,
            item.occasion,
            occasionLabel,
            getEffectiveDeliveryStatus(item),
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return haystack.includes(normalizedQuery);
        })
      : filteredByTab;

    const sorted = [...filteredByQuery];
    sorted.sort((a, b) => {
      if (sortBy === "recipient") {
        const nameA = (a.recipientName || a.recipient || "").toLowerCase();
        const nameB = (b.recipientName || b.recipient || "").toLowerCase();
        return nameA.localeCompare(nameB);
      }
      if (sortBy === "delivery") {
        const timeA = Date.parse(
          a.deliveredAt || a.scheduledAt || a.sentAt || a.updatedAt
        );
        const timeB = Date.parse(
          b.deliveredAt || b.scheduledAt || b.sentAt || b.updatedAt
        );
        return (Number.isNaN(timeB) ? 0 : timeB) - (Number.isNaN(timeA) ? 0 : timeA);
      }
      const upA = Date.parse(a.updatedAt);
      const upB = Date.parse(b.updatedAt);
      return (Number.isNaN(upB) ? 0 : upB) - (Number.isNaN(upA) ? 0 : upA);
    });
    return sorted;
  }, [activeTab, letterItems, locale, normalizedQuery, sortBy]);

  const visibleTemplates = useMemo(() => {
    if (!normalizedQuery) return templateItems;
    return templateItems.filter((tpl) => {
      const occasionLabel = getOccasionNameBySlugOrName(tpl.occasion, locale);
      return (
        tpl.name.toLowerCase().includes(normalizedQuery) ||
        occasionLabel.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [locale, normalizedQuery, templateItems]);

  function openReschedulePanel(item: LetterSummaryRecord) {
    setScheduleActionError(null);
    setRescheduleId(item.id);
    const tz = item.senderTimezone || getLocalTimeZone();
    setRescheduleInput(
      item.scheduledAt ? utcIsoToLocalDateTimeInput(item.scheduledAt, tz) : ""
    );
  }

  async function handleSaveReschedule(item: LetterSummaryRecord) {
    if (!rescheduleInput.trim()) {
      setScheduleActionError(
        isFil
          ? "Pumili ng petsa at oras para sa muling pag-iskedyul."
          : "Please choose a future date and time to reschedule."
      );
      return;
    }

    const tz = item.senderTimezone || getLocalTimeZone();
    setScheduleActionLoadingId(item.id);
    setScheduleActionError(null);

    try {
      const res = await fetch("/api/letters", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id,
          action: "reschedule",
          scheduledAt: rescheduleInput,
          senderTimezone: tz,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        letter?: LetterSummaryRecord;
      };
      if (!res.ok || !data.letter) {
        setScheduleActionError(
          data.error ||
            (isFil
              ? "Hindi ma-update ang iskedyul ngayon."
              : "Could not reschedule delivery right now.")
        );
        return;
      }

      setLetterItems((prev) =>
        prev.map((row) => (row.id === item.id ? data.letter! : row))
      );
      setRescheduleId(null);
      setRescheduleInput("");
    } catch {
      setScheduleActionError(
        isFil
          ? "Nagkaroon ng problema sa koneksyon."
          : "Network error while updating schedule."
      );
    } finally {
      setScheduleActionLoadingId(null);
    }
  }

  async function handleCancelScheduledDelivery(item: LetterSummaryRecord) {
    setScheduleActionLoadingId(item.id);
    setScheduleActionError(null);

    try {
      const res = await fetch("/api/letters", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id,
          action: "cancel",
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        letter?: LetterSummaryRecord;
      };
      if (!res.ok || !data.letter) {
        setScheduleActionError(
          data.error ||
            (isFil
              ? "Hindi makansela ang nakaiskedyul na paghahatid."
              : "Could not cancel scheduled delivery.")
        );
        return;
      }

      setLetterItems((prev) =>
        prev.map((row) => (row.id === item.id ? data.letter! : row))
      );
      if (rescheduleId === item.id) {
        setRescheduleId(null);
      }
    } catch {
      setScheduleActionError(
        isFil
          ? "Nagkaroon ng problema sa koneksyon."
          : "Network error while cancelling delivery."
      );
    } finally {
      setScheduleActionLoadingId(null);
    }
  }

  async function handleDeleteTemplate(id: string) {
    setDeletingTemplateId(id);
    setTemplateActionError(null);
    try {
      const res = await fetch(`/api/templates?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setTemplateActionError(
          isFil
            ? "Hindi mabura ang template ngayon."
            : "Could not remove template right now."
        );
        return;
      }
      setTemplateItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setTemplateActionError(
        isFil
          ? "May problema sa koneksyon habang binubura ang template."
          : "Network error while removing template."
      );
    } finally {
      setDeletingTemplateId(null);
    }
  }

  async function handleDeleteLetter(id: string) {
    setDeletingLetterId(id);
    setLetterDeleteError(null);
    try {
      const res = await fetch(`/api/letters?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        deleted?: boolean;
      };
      if (!res.ok || data.deleted === false) {
        setLetterDeleteError(
          data.error ||
            (isFil
              ? "Hindi mabura ang liham ngayon."
              : "Could not delete letter right now.")
        );
        return;
      }

      setLetterItems((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteLetterId((prev) => (prev === id ? null : prev));
      setExpandedActivityId((prev) => (prev === id ? null : prev));
      setRescheduleId((prev) => (prev === id ? null : prev));
      setActivityEventsByLetter((prev) => {
        if (!(id in prev)) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setActivityErrorByLetter((prev) => {
        if (!(id in prev)) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
    } catch {
      setLetterDeleteError(
        isFil
          ? "May problema sa koneksyon habang binubura ang liham."
          : "Network error while deleting letter."
      );
    } finally {
      setDeletingLetterId(null);
    }
  }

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

  const filterTabs: Array<{ id: MemoryFilterTab; label: string; count: number }> =
    [
      {
        id: "all",
        label: isFil ? "Lahat" : "All",
        count: letterItems.length,
      },
      {
        id: "delivered",
        label: isFil ? "Naihatid" : "Delivered",
        count: deliveredLetters.length,
      },
      {
        id: "scheduled",
        label: isFil ? "Nakaiskedyul" : "Scheduled",
        count: scheduledLetters.length,
      },
      {
        id: "draft",
        label: "Drafts",
        count: drafts.length,
      },
      ...(attentionLetters.length > 0
        ? [
            {
              id: "attention" as const,
              label: isFil ? "Iba pa" : "Cancelled / Retry",
              count: attentionLetters.length,
            },
          ]
        : []),
      {
        id: "templates",
        label: isFil ? "Aking mga Template" : "Personal Templates",
        count: templateItems.length,
      },
    ];

  return (
    <div className="min-h-screen bg-[#fcf8f3]">
      <header className="sticky top-0 z-30 border-b border-[#b8536b]/15 bg-[#fcf8f3]/96 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Wordmark href="/" />
            <nav
              aria-label={isFil ? "Nabigasyon ng espasyo" : "Workspace navigation"}
              className="hidden items-center gap-5 md:flex"
            >
              <Link
                href="/"
                className="text-sm font-medium text-[#57444a] transition-colors hover:text-[#2d1f24]"
              >
                {isFil ? "Tahanan" : "Home"}
              </Link>
              <Link
                href="/templates"
                className="text-sm font-medium text-[#57444a] transition-colors hover:text-[#2d1f24]"
              >
                {isFil ? "Mga Template" : "Templates"}
              </Link>
              <Link
                href="/appreciation"
                className="text-sm font-medium text-[#57444a] transition-colors hover:text-[#2d1f24]"
              >
                {isFil ? "Hardin" : "Garden"}
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <LanguageToggle compact comfortableTouch />
            <span className="hidden text-xs text-[#5e4b51] sm:inline">
              {displayName || userEmail}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-[#fffcf8] px-4 py-2 text-xs font-semibold text-[#2d1f24] transition-colors hover:border-[#9b3b54]/50 hover:bg-[#f7dfe3]/40 disabled:cursor-not-allowed disabled:opacity-60"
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

        {/* Mobile Quick Route Bar */}
        <nav
          aria-label={isFil ? "Mabilisang link" : "Mobile quick links"}
          className="flex items-center gap-4 overflow-x-auto border-t border-[#c8a26b]/15 px-4 py-2 text-xs font-medium text-[#57444a] md:hidden"
        >
          <Link href="/" className="min-h-[36px] shrink-0 inline-flex items-center hover:text-[#2d1f24]">
            {isFil ? "Tahanan" : "Home"}
          </Link>
          <Link href="/templates" className="min-h-[36px] shrink-0 inline-flex items-center hover:text-[#2d1f24]">
            {isFil ? "Mga Template" : "Templates"}
          </Link>
          <Link href="/create" className="min-h-[36px] shrink-0 inline-flex items-center text-[#9b3b54] font-semibold">
            {isFil ? "Sumulat ng Liham" : "Create a Letter"}
          </Link>
          <Link href="/appreciation" className="min-h-[36px] shrink-0 inline-flex items-center hover:text-[#2d1f24]">
            {isFil ? "Hardin" : "Garden"}
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {signOutError && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-2xl border border-[#9b3b54]/30 bg-[#fdf3f4] p-4 text-sm text-[#7c2b41]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{signOutError}</span>
          </div>
        )}

        {/* Editorial Archival Header */}
        <section className="rounded-[2rem] border border-[#c8a26b]/35 bg-[#f6efe6]/80 p-6 sm:p-8 letter-card-shadow">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#9b3b54]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{isFil ? "Pribadong Aklatan" : "Private Stationery Library"}</span>
              </p>
              <h1 className="font-display mt-2 text-3xl font-semibold text-[#2d1f24] sm:text-4xl">
                {isFil ? "Aking mga Alaala" : "My Memories"}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5e4b51]">
                {isFil
                  ? `Maligayang pagdating${displayName ? `, ${displayName}` : ""}. Ang iyong mga naipadala, nakaiskedyul, at naka-save na liham ay pribado sa account na ito.`
                  : `Welcome${displayName ? `, ${displayName}` : ""}. Your saved drafts, scheduled dispatches, and personal stationery templates stay protected in your account.`}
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

          {/* Filter Tabs + Search + Sort Toolbar */}
          <div className="mt-7 flex flex-col gap-3 border-t border-[#c8a26b]/20 pt-5 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label={isFil ? "I-filter ang mga alaala" : "Filter saved memories"}
              className="flex items-center gap-1.5 overflow-x-auto pb-1"
            >
              {filterTabs.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-[#9b3b54] bg-[#9b3b54] text-[#fcf8f3]"
                        : "border-[#c8a26b]/35 bg-[#fffcf8] text-[#5e4b51] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
                    }`}
                  >
                    <span className="tabular-nums">
                      {`${tab.label} (${tab.count})`}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1 sm:w-56">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#856f76]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label={
                    isFil ? "Hanapin ang tatanggap o okasyon" : "Search by recipient or occasion"
                  }
                  placeholder={
                    isFil ? "Hanapin sa mga liham..." : "Search recipient or occasion..."
                  }
                  className="min-h-[44px] w-full rounded-full border border-[#c8a26b]/40 bg-[#fffcf8] pl-9 pr-4 py-2 text-base sm:text-sm text-[#2d1f24] placeholder:text-[#856f76] focus:border-[#9b3b54] focus:outline-none focus:ring-2 focus:ring-[#b8536b]/20"
                />
              </div>

              {activeTab !== "templates" && (
                <select
                  aria-label={isFil ? "Ayusin ang mga liham" : "Sort memories"}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as MemorySortKey)}
                  className="min-h-[44px] rounded-full border border-[#c8a26b]/40 bg-[#fffcf8] px-4 py-2 text-base sm:text-sm font-medium text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
                >
                  <option value="updated">
                    {isFil ? "Pinakabagong update" : "Recently updated"}
                  </option>
                  <option value="delivery">
                    {isFil ? "Petsa ng paghahatid" : "Delivery date"}
                  </option>
                  <option value="recipient">
                    {isFil ? "Pangalan (A–Z)" : "Recipient (A–Z)"}
                  </option>
                </select>
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {/* Main Stationery List Column */}
            <div className="rounded-2xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-5 md:col-span-2">
              {activeTab === "templates" ? (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c8a26b]/20 pb-3">
                    <div className="flex items-center gap-2">
                      <FolderHeart className="h-5 w-5 text-[#9b3b54]" aria-hidden="true" />
                      <h2 className="font-display text-xl font-semibold text-[#2d1f24]">
                        {isFil ? "Mga Personal na Template" : "Personal Templates"}
                      </h2>
                    </div>
                    <span className="text-xs font-medium text-[#856f76] tabular-nums">
                      {visibleTemplates.length}{" "}
                      {isFil ? "naka-save" : "saved"}
                    </span>
                  </div>

                  {templateActionError && (
                    <div
                      role="alert"
                      className="mt-3 flex items-start gap-2 rounded-xl border border-[#9b3b54]/35 bg-[#fdf3f4] px-3.5 py-2.5 text-xs text-[#7c2b41]"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{templateActionError}</span>
                    </div>
                  )}

                  {visibleTemplates.length === 0 ? (
                    <div className="mt-6 rounded-2xl border border-dashed border-[#c8a26b]/40 bg-[#f6efe6]/55 p-7 text-center">
                      <Sparkles className="mx-auto h-6 w-6 text-[#c8a26b]" aria-hidden="true" />
                      <p className="font-display mt-2 text-xl text-[#2d1f24]">
                        {isFil
                          ? "Wala pang naka-save na sariling template"
                          : "No personal templates saved yet"}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#5e4b51]">
                        {isFil
                          ? "Sa loob ng Creation Studio, maaari mong i-save ang paboritong disenyo at selyo upang magamit muli."
                          : "Save your favorite paper tone, wax seal, and framing inside the Creation Studio to reuse anytime."}
                      </p>
                      <Link
                        href="/create"
                        className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#9b3b54] px-5 py-2 text-xs font-semibold text-[#fcf8f3] hover:bg-[#7c2b41]"
                      >
                        <Feather className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isFil ? "Buksan ang Studio" : "Open Creation Studio"}</span>
                      </Link>
                    </div>
                  ) : (
                    <ul className="mt-4 space-y-3">
                      {visibleTemplates.map((tpl) => (
                        <li
                          key={tpl.id}
                          className="rounded-2xl border border-[#c8a26b]/30 bg-[#fffcf8] p-4 shadow-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#53674f]">
                                {getOccasionNameBySlugOrName(tpl.occasion, locale)}
                              </p>
                              <h3 className="font-display mt-0.5 truncate text-xl font-semibold text-[#2d1f24]">
                                {tpl.name}
                              </h3>
                              <p className="mt-1 text-xs text-[#5e4b51] tabular-nums">
                                {isFil ? "Huling na-save:" : "Updated"}{" "}
                                {formatActivityTimestamp(tpl.updatedAt, locale)} ·{" "}
                                {tpl.interactiveElements.length}{" "}
                                {isFil ? "interaksyon" : "interactive keepsakes"}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={`/create?template=${encodeURIComponent(tpl.id)}`}
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#9b3b54] px-4 py-2 text-xs font-semibold text-[#fcf8f3] hover:bg-[#7c2b41]"
                              >
                                <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{isFil ? "Gamitin" : "Use template"}</span>
                              </Link>
                              <button
                                type="button"
                                disabled={deletingTemplateId === tpl.id}
                                onClick={() => handleDeleteTemplate(tpl.id)}
                                aria-label={
                                  isFil
                                    ? `Burahin ang ${tpl.name}`
                                    : `Delete template ${tpl.name}`
                                }
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#9b3b54]/30 bg-white px-3.5 py-2 text-xs font-semibold text-[#9b3b54] hover:bg-[#fdf3f4] disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{isFil ? "Burahin" : "Delete"}</span>
                              </button>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c8a26b]/20 pb-3">
                    <div className="flex items-center gap-2">
                      <Mail className="h-5 w-5 text-[#9b3b54]" aria-hidden="true" />
                      <h2 className="font-display text-xl font-semibold text-[#2d1f24]">
                        {isFil ? "Naipadala at Drafts" : "Sent & Drafts"}
                      </h2>
                    </div>
                    <span className="text-xs font-medium text-[#856f76] tabular-nums">
                      {isFil
                        ? `${drafts.length} draft · ${scheduledLetters.length} nakaiskedyul · ${deliveredLetters.length} naihatid`
                        : `${drafts.length} drafts · ${scheduledLetters.length} scheduled · ${deliveredLetters.length} delivered`}
                    </span>
                  </div>

                  {scheduleActionError && (
                    <div
                      role="alert"
                      className="mt-3 flex items-start gap-2 rounded-xl border border-[#9b3b54]/35 bg-[#fdf3f4] px-3.5 py-2.5 text-xs text-[#7c2b41]"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{scheduleActionError}</span>
                    </div>
                  )}

                  {letterDeleteError && (
                    <div
                      role="alert"
                      className="mt-3 flex items-start gap-2 rounded-xl border border-[#9b3b54]/35 bg-[#fdf3f4] px-3.5 py-2.5 text-xs text-[#7c2b41]"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{letterDeleteError}</span>
                    </div>
                  )}

                  {letterItems.length === 0 ? (
                    <div className="mt-5 rounded-2xl border border-dashed border-[#c8a26b]/40 bg-[#f6efe6]/55 p-7 text-center">
                      <Mail className="mx-auto h-6 w-6 text-[#9b3b54]" aria-hidden="true" />
                      <p className="mt-2.5 text-sm text-[#5e4b51]">
                        {isFil
                          ? "Wala pang naka-save na draft o liham. Magsimula at awtomatikong mase-save ito rito."
                          : "No saved drafts or sent letters yet. Start composing and your work will autosave here."}
                      </p>
                      <Link
                        href="/create"
                        className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-[#fffcf8] px-5 py-2 text-xs font-semibold text-[#7c2b41] hover:bg-[#f7dfe3]/60"
                      >
                        <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {isFil ? "Simulan ang unang liham" : "Begin your first letter"}
                        </span>
                      </Link>
                    </div>
                  ) : visibleLetters.length === 0 ? (
                    <div className="mt-5 rounded-2xl border border-dashed border-[#c8a26b]/40 bg-[#f6efe6]/55 p-7 text-center">
                      <p className="text-sm text-[#5e4b51]">
                        {isFil
                          ? "Walang tugmang liham sa napiling filter o paghahanap."
                          : "No letters match this filter or search yet."}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("all");
                          setSearchQuery("");
                        }}
                        className="mt-3 inline-flex min-h-[44px] items-center rounded-full border border-[#c8a26b]/45 bg-white px-4 py-2 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
                      >
                        {isFil ? "Ipakita lahat ng liham" : "Show all letters"}
                      </button>
                    </div>
                  ) : (
                    <ul className="mt-4 space-y-3">
                      {visibleLetters.map((item) => {
                        const effectiveStatus = getEffectiveDeliveryStatus(item);
                        const sealStyle = getSealAccentForStatus(effectiveStatus);
                        const isActivityOpen = expandedActivityId === item.id;
                        const events = activityEventsByLetter[item.id] ?? [];
                        const roseSummaries = summarizeRoseInteractions(events);
                        const activityLoading = activityLoadingId === item.id;
                        const activityError = activityErrorByLetter[item.id];
                        const itemTimezone = item.senderTimezone || getLocalTimeZone();
                        const isMutatingSchedule = scheduleActionLoadingId === item.id;
                        const isRescheduling = rescheduleId === item.id;
                        const isConfirmingDelete = confirmDeleteLetterId === item.id;
                        const isDeletingLetter = deletingLetterId === item.id;
                        const recipientLabel =
                          item.recipientName ||
                          item.recipient ||
                          (isFil ? "Tatanggap" : "Recipient");

                        const statusLabel =
                          effectiveStatus === "delivered"
                            ? isFil
                              ? "Naihatid"
                              : "Delivered"
                            : effectiveStatus === "scheduled"
                              ? isFil
                                ? "Nakaiskedyul"
                                : "Scheduled"
                              : effectiveStatus === "processing"
                                ? isFil
                                  ? "Inihahatid"
                                  : "Processing"
                                : effectiveStatus === "failed"
                                  ? isFil
                                    ? "Nabigo ang Paghahatid"
                                    : "Failed"
                                  : effectiveStatus === "cancelled"
                                    ? isFil
                                      ? "Kinansela"
                                      : "Cancelled"
                                    : isFil
                                      ? `Draft · Hakbang ${item.wizardStep} ng 7`
                                      : `Draft · Step ${item.wizardStep} of 7`;

                        return (
                          <li
                            key={item.id}
                            className="rounded-2xl border border-[#c8a26b]/28 bg-[#fffcf8] p-4 shadow-xs transition-colors hover:border-[#c8a26b]/55"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="flex min-w-0 items-start gap-3.5">
                                {/* Miniature Sealed Envelope Motif */}
                                <div
                                  aria-hidden="true"
                                  className={`relative mt-0.5 hidden h-11 w-14 shrink-0 items-center justify-center rounded-lg border ${sealStyle.envelopeBg} ${sealStyle.flapBorder} sm:flex`}
                                >
                                  <span
                                    className="flex h-4 w-4 items-center justify-center rounded-full shadow-xs"
                                    style={{ backgroundColor: sealStyle.sealHex }}
                                  >
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#fcf8f3]/80" />
                                  </span>
                                </div>

                                <div className="min-w-0">
                                  <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.14em]">
                                    <span className={sealStyle.eyebrowClass}>
                                      {statusLabel}
                                    </span>
                                    <span className="text-[#856f76] font-normal">
                                      ·{" "}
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
                                        className="inline-flex items-center gap-1 text-[#5e4b51] normal-case tracking-normal font-medium"
                                      >
                                        <Lock className="h-3 w-3" aria-hidden="true" />
                                        <span>Passcode</span>
                                      </span>
                                    )}
                                  </p>

                                  <p className="font-display mt-1 truncate text-xl font-semibold text-[#2d1f24]">
                                    {isFil ? "Para kay " : "To "}
                                    {item.recipientName ||
                                      item.recipient ||
                                      (isFil ? "Tatanggap" : "Recipient")}
                                  </p>

                                  {effectiveStatus === "scheduled" &&
                                    item.scheduledAt && (
                                      <p className="mt-1 inline-flex flex-wrap items-center gap-1.5 text-xs text-[#8d6731] tabular-nums">
                                        <CalendarClock
                                          className="h-3.5 w-3.5"
                                          aria-hidden="true"
                                        />
                                        <span>
                                          {formatDateTimeWithTimezone(
                                            item.scheduledAt,
                                            itemTimezone
                                          )}
                                        </span>
                                        <span className="font-mono text-[11px] text-[#856f76]">
                                          ({formatUtcDateTime(item.scheduledAt)})
                                        </span>
                                      </p>
                                    )}

                                  {effectiveStatus === "delivered" && (
                                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#485a44] tabular-nums">
                                      {(item.deliveredAt || item.sentAt) && (
                                        <span className="inline-flex items-center gap-1">
                                          <CheckCircle2
                                            className="h-3.5 w-3.5"
                                            aria-hidden="true"
                                          />
                                          <span>
                                            {isFil ? "Naihatid:" : "Delivered"}{" "}
                                            {formatActivityTimestamp(
                                              (item.deliveredAt || item.sentAt)!,
                                              locale
                                            )}
                                          </span>
                                        </span>
                                      )}
                                      {item.openedAt && (
                                        <span className="inline-flex items-center gap-1 text-[#7c2b41]">
                                          <Clock3
                                            className="h-3.5 w-3.5"
                                            aria-hidden="true"
                                          />
                                          <span>
                                            {isFil ? "Nabuksan:" : "Opened"}{" "}
                                            {formatActivityTimestamp(
                                              item.openedAt,
                                              locale
                                            )}
                                          </span>
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  {effectiveStatus === "draft" && (
                                    <p className="mt-1 text-xs text-[#856f76] tabular-nums">
                                      {isFil ? "Huling in-edit:" : "Last edited"}{" "}
                                      {formatActivityTimestamp(item.updatedAt, locale)}
                                    </p>
                                  )}

                                  {effectiveStatus === "failed" &&
                                    item.lastDeliveryError && (
                                      <p className="mt-1 text-xs text-[#9b3b54]">
                                        {item.lastDeliveryError}
                                      </p>
                                    )}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {effectiveStatus === "draft" && (
                                  <Link
                                    href={`/create?draft=${encodeURIComponent(item.id)}`}
                                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#9b3b54] px-4 py-2 text-xs font-semibold text-[#fcf8f3] hover:bg-[#7c2b41]"
                                  >
                                    <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>
                                      {isFil ? "Ipagpatuloy ang draft" : "Resume draft"}
                                    </span>
                                  </Link>
                                )}

                                {(effectiveStatus === "scheduled" ||
                                  effectiveStatus === "failed") && (
                                  <>
                                    <Link
                                      href={`/create?draft=${encodeURIComponent(item.id)}`}
                                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-white px-4 py-2 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
                                    >
                                      <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>{isFil ? "I-edit" : "Edit"}</span>
                                    </Link>
                                    <button
                                      type="button"
                                      disabled={isMutatingSchedule}
                                      onClick={() =>
                                        isRescheduling
                                          ? setRescheduleId(null)
                                          : openReschedulePanel(item)
                                      }
                                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-white px-4 py-2 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4] disabled:opacity-50"
                                    >
                                      <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>{isFil ? "Baguhin ang oras" : "Reschedule"}</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isMutatingSchedule}
                                      onClick={() => handleCancelScheduledDelivery(item)}
                                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#9b3b54]/30 bg-white px-4 py-2 text-xs font-semibold text-[#9b3b54] hover:bg-[#fdf3f4] disabled:opacity-50"
                                    >
                                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>{isFil ? "Kanselahin" : "Cancel"}</span>
                                    </button>
                                  </>
                                )}

                                {effectiveStatus === "cancelled" && (
                                  <Link
                                    href={`/create?draft=${encodeURIComponent(item.id)}`}
                                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-white px-4 py-2 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
                                  >
                                    <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>
                                      {isFil
                                        ? "I-edit at I-iskedyul muli"
                                        : "Edit & Reschedule"}
                                    </span>
                                  </Link>
                                )}

                                {effectiveStatus === "processing" && (
                                  <span className="text-xs font-medium text-[#355070]">
                                    {isFil
                                      ? "Kasalukuyang inihahatid..."
                                      : "Delivering now..."}
                                  </span>
                                )}

                                {effectiveStatus === "delivered" && (
                                  <>
                                    <button
                                      type="button"
                                      aria-expanded={isActivityOpen}
                                      onClick={() => handleToggleActivity(item.id)}
                                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-4 py-2 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/45 hover:text-[#2d1f24]"
                                    >
                                      <Activity
                                        className="h-3.5 w-3.5 text-[#9b3b54]"
                                        aria-hidden="true"
                                      />
                                      <span>
                                        {isFil ? "Aktibidad ng Liham" : "Letter Activity"}
                                      </span>
                                    </button>
                                    <Link
                                      href={`/letter/${encodeURIComponent(item.shareToken)}?from=%2Fdashboard`}
                                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-white px-4 py-2 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
                                    >
                                      <ExternalLink
                                        className="h-3.5 w-3.5"
                                        aria-hidden="true"
                                      />
                                      <span>
                                        {isFil
                                          ? "Buksan ang pribadong link"
                                          : "Open private link"}
                                      </span>
                                    </Link>
                                  </>
                                )}

                                {effectiveStatus !== "processing" && !isConfirmingDelete && (
                                  <button
                                    type="button"
                                    disabled={isDeletingLetter || isMutatingSchedule}
                                    onClick={() => {
                                      setLetterDeleteError(null);
                                      if (rescheduleId === item.id) {
                                        setRescheduleId(null);
                                      }
                                      setConfirmDeleteLetterId(item.id);
                                    }}
                                    aria-label={
                                      isFil
                                        ? `Burahin ang liham para kay ${recipientLabel}`
                                        : `Delete letter to ${recipientLabel}`
                                    }
                                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#9b3b54]/30 bg-white px-3.5 py-2 text-xs font-semibold text-[#9b3b54] hover:bg-[#fdf3f4] disabled:opacity-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>{isFil ? "Burahin" : "Delete"}</span>
                                  </button>
                                )}
                              </div>
                            </div>

                            {isConfirmingDelete && effectiveStatus !== "processing" && (
                              <div
                                role="region"
                                aria-label={
                                  isFil
                                    ? `Kumpirmahin ang pagbura ng liham para kay ${recipientLabel}`
                                    : `Confirm deleting letter to ${recipientLabel}`
                                }
                                className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#9b3b54]/35 bg-[#fdf3f4] p-3.5"
                              >
                                <p className="min-w-0 flex-1 text-xs leading-relaxed text-[#7c2b41]">
                                  {effectiveStatus === "delivered"
                                    ? isFil
                                      ? "Permanenteng burahin ang liham na ito? Hindi na gagana ang pribadong link at mabubura ang mga nakakabit na alaala."
                                      : "Permanently delete this letter? Its private link will stop working and linked keepsakes will be removed."
                                    : isFil
                                      ? "Permanenteng burahin ang liham na ito? Hindi na ito maibabalik."
                                      : "Permanently delete this letter? This cannot be undone."}
                                </p>
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    disabled={isDeletingLetter}
                                    onClick={() => handleDeleteLetter(item.id)}
                                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#9b3b54] px-4 py-2 text-xs font-semibold text-[#fcf8f3] hover:bg-[#7c2b41] disabled:opacity-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>
                                      {isDeletingLetter
                                        ? isFil
                                          ? "Binubura..."
                                          : "Deleting..."
                                        : isFil
                                          ? "Oo, burahin"
                                          : "Confirm delete"}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isDeletingLetter}
                                    onClick={() => setConfirmDeleteLetterId(null)}
                                    className="inline-flex min-h-[44px] items-center rounded-full border border-[#c8a26b]/40 bg-white px-4 py-2 text-xs font-semibold text-[#5e4b51] hover:bg-[#fcf8f3] disabled:opacity-50"
                                  >
                                    {isFil ? "Kanselahin" : "Cancel"}
                                  </button>
                                </div>
                              </div>
                            )}

                            {isRescheduling && (
                              <div className="mt-3 flex flex-wrap items-end gap-2.5 rounded-xl border border-[#c8a26b]/35 bg-[#fcf8f3] p-3.5">
                                <div className="min-w-[210px] flex-1">
                                  <label
                                    htmlFor={`reschedule-${item.id}`}
                                    className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5e4b51]"
                                  >
                                    {isFil
                                      ? `Bagong petsa (${itemTimezone})`
                                      : `New delivery time (${itemTimezone})`}
                                  </label>
                                  <input
                                    id={`reschedule-${item.id}`}
                                    type="datetime-local"
                                    value={rescheduleInput}
                                    onChange={(e) => setRescheduleInput(e.target.value)}
                                    className="mt-1 min-h-[44px] w-full rounded-lg border border-[#c8a26b]/40 bg-white px-3 py-2 text-base sm:text-sm text-[#2d1f24]"
                                  />
                                </div>
                                <button
                                  type="button"
                                  disabled={isMutatingSchedule}
                                  onClick={() => handleSaveReschedule(item)}
                                  className="inline-flex min-h-[44px] items-center rounded-full bg-[#9b3b54] px-5 py-2 text-xs font-semibold text-[#fcf8f3] hover:bg-[#7c2b41] disabled:opacity-50"
                                >
                                  {isFil ? "I-save ang bagong oras" : "Save schedule"}
                                </button>
                                <button
                                  type="button"
                                  disabled={isMutatingSchedule}
                                  onClick={() => setRescheduleId(null)}
                                  className="inline-flex min-h-[44px] items-center rounded-full border border-[#c8a26b]/40 bg-white px-4 py-2 text-xs font-semibold text-[#5e4b51]"
                                >
                                  {isFil ? "Isara" : "Close"}
                                </button>
                              </div>
                            )}

                            {isActivityOpen && effectiveStatus === "delivered" && (
                              <div
                                aria-label={
                                  isFil
                                    ? "Pribadong Aktibidad ng Liham"
                                    : "Private Letter Activity"
                                }
                                className="mt-3.5 rounded-xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-4 text-xs text-[#2d1f24]"
                              >
                                <div className="flex items-center justify-between gap-2 border-b border-[#c8a26b]/20 pb-2">
                                  <span className="font-semibold uppercase tracking-[0.14em] text-[#53674f]">
                                    {isFil
                                      ? "Pribadong Aktibidad ng Liham"
                                      : "Private Letter Activity"}
                                  </span>
                                  <span className="text-[11px] text-[#856f76] tabular-nums">
                                    {events.length}{" "}
                                    {events.length === 1
                                      ? isFil
                                        ? "pangyayari"
                                        : "moment"
                                      : isFil
                                        ? "pangyayari"
                                        : "moments"}
                                  </span>
                                </div>

                                {activityLoading ? (
                                  <p className="mt-3 text-[#5e4b51]">
                                    {isFil
                                      ? "Nilo-load ang aktibidad..."
                                      : "Loading activity..."}
                                  </p>
                                ) : activityError ? (
                                  <p role="alert" className="mt-3 text-[#9b3b54]">
                                    {activityError}
                                  </p>
                                ) : events.length === 0 ? (
                                  <p className="mt-3 text-[#5e4b51]">
                                    {isFil
                                      ? "Wala pang naitalang interaksyon, o naka-off ang pagsubaybay para sa privacy."
                                      : "No recorded interactions yet, or activity tracking was kept private for this letter."}
                                  </p>
                                ) : (
                                  <div className="mt-3 space-y-3">
                                    {roseSummaries.length > 0 && (
                                      <div className="space-y-1.5">
                                        {roseSummaries.map((rose) => (
                                          <div
                                            key={rose.elementId}
                                            className="rounded-xl border border-[#c8a26b]/25 bg-white px-3.5 py-2.5"
                                          >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                              <span className="inline-flex items-center gap-1.5 font-semibold text-[#7c2b41]">
                                                <Flower2
                                                  className="h-3.5 w-3.5"
                                                  aria-hidden="true"
                                                />
                                                <span>
                                                  Tap to Bloom Rose ({rose.elementId})
                                                </span>
                                              </span>
                                              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#485a44]">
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
                                            <p className="mt-1 text-[11px] text-[#5e4b51] tabular-nums">
                                              {isFil
                                                ? "Unang interaksyon:"
                                                : "First interaction:"}{" "}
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

                                    <ul className="space-y-1.5">
                                      {events.map((ev) => (
                                        <li
                                          key={ev.id}
                                          className="rounded-xl border border-[#c8a26b]/18 bg-white px-3 py-2"
                                        >
                                          <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="font-semibold text-[#2d1f24]">
                                              {formatActivityLabel(
                                                ev.interactionKind,
                                                isFil
                                              )}
                                            </span>
                                            <span className="text-[11px] text-[#5e4b51] tabular-nums">
                                              {formatActivityTimestamp(
                                                ev.createdAt,
                                                locale
                                              )}
                                            </span>
                                          </div>
                                          {ev.responseText && (
                                            <p className="font-display mt-1 border-l-2 border-[#c8a26b]/55 pl-2.5 text-sm italic text-[#7c2b41]">
                                              “{ev.responseText}”
                                            </p>
                                          )}
                                        </li>
                                      ))}
                                    </ul>

                                    <p className="text-[11px] leading-relaxed text-[#856f76]">
                                      {isFil
                                        ? "Lumalabas lamang ang mga sandaling ito kapag pinagana mo ang pribadong interaction insights para sa liham."
                                        : "Moments appear only when private interaction insights were enabled by you for this letter."}
                                    </p>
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
              )}
            </div>

            {/* Right Archival Sidebar */}
            <aside className="space-y-4">
              <div className="rounded-2xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-5">
                <BookHeart className="h-5 w-5 text-[#9b3b54]" aria-hidden="true" />
                <h2 className="font-display mt-3 text-xl font-semibold text-[#2d1f24]">
                  {isFil ? "Mga Tugon at Keepsake" : "Replies & Keepsakes"}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5e4b51]">
                  {isFil
                    ? "Nananatiling nakalakip sa Aktibidad ng bawat naipadalang liham ang mga sagot at nabuksang keepsake ng iyong tatanggap. Ang mga liham na natanggap mo mula sa ibang link ay nananatiling pribado sa iyong browser."
                    : "Recipient answers and revealed keepsakes stay privately attached inside each sent letter’s Activity drawer. Letters opened from someone else’s private link remain outside your sent archive."}
                </p>
              </div>

              <div className="rounded-2xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-5">
                <FolderHeart className="h-5 w-5 text-[#53674f]" aria-hidden="true" />
                <h2 className="font-display mt-3 text-xl font-semibold text-[#2d1f24]">
                  {isFil ? "Mga Personal na Template" : "Personal Templates"}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5e4b51] tabular-nums">
                  {isFil
                    ? `${templateItems.length} naka-save na sariling disenyo ng papel, selyo, at himig.`
                    : `${templateItems.length} saved signature styles ready to reuse in the studio.`}
                </p>
                {activeTab !== "templates" && (
                  <button
                    type="button"
                    onClick={() => setActiveTab("templates")}
                    className="mt-3 inline-flex min-h-[44px] items-center rounded-full border border-[#c8a26b]/45 bg-white px-4 py-2 text-xs font-semibold text-[#7c2b41] hover:bg-[#fdf3f4]"
                  >
                    {isFil ? "Tingnan ang mga template" : "Browse saved templates"}
                  </button>
                )}
              </div>

              <div className="rounded-2xl border border-[#c8a26b]/30 bg-[#fcf8f3] p-5">
                <ShieldCheck className="h-5 w-5 text-[#a8824c]" aria-hidden="true" />
                <h2 className="font-display mt-3 text-xl font-semibold text-[#2d1f24]">
                  {isFil ? "Pribadong Account" : "Account Privacy"}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5e4b51]">
                  {isFil
                    ? `Naka-sign in bilang ${userEmail}. Ikaw lamang ang makakakita sa iyong mga draft at liham.`
                    : `Signed in as ${userEmail}. Only your authenticated session can view your drafts and private links.`}
                </p>
              </div>
            </aside>
          </div>
        </section>
      </main>
    </div>
  );
}
