"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Flower2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type {
  SupportSubmissionRecord,
  SupportSubmissionStatus,
} from "@/lib/support/validation";

interface DeveloperSupportConsoleProps {
  initialSubmissions: SupportSubmissionRecord[];
}

type StatusFilter = "ALL" | SupportSubmissionStatus;

export function DeveloperSupportConsole({
  initialSubmissions,
}: DeveloperSupportConsoleProps) {
  const [submissions, setSubmissions] =
    useState<SupportSubmissionRecord[]>(initialSubmissions);
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [invitePathsById, setInvitePathsById] = useState<Record<string, string>>(
    {}
  );
  const [invitePendingId, setInvitePendingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRefresh = async () => {
    setError(null);
    setRefreshing(true);
    try {
      const res = await fetch("/api/support/verify");
      const json = (await res.json()) as {
        submissions?: SupportSubmissionRecord[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(json.submissions)) {
        setError(json.error || "Unable to refresh support submissions.");
        return;
      }
      setSubmissions(json.submissions);
    } catch {
      setError("Network error while refreshing submissions.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleDecision = async (
    submissionId: string,
    decision: "CONFIRMED" | "REJECTED"
  ) => {
    setError(null);
    setPendingId(submissionId);
    try {
      const res = await fetch("/api/support/verify", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId,
          decision,
          verificationNote: notesById[submissionId]?.trim() || null,
        }),
      });

      const json = (await res.json()) as {
        submission?: SupportSubmissionRecord;
        error?: string;
      };

      if (!res.ok || !json.submission) {
        setError(json.error || "Unable to update submission status.");
        return;
      }

      setSubmissions((prev) =>
        prev.map((item) =>
          item.id === submissionId
            ? (json.submission as SupportSubmissionRecord)
            : item
        )
      );
    } catch {
      setError("Network error while saving verification decision.");
    } finally {
      setPendingId(null);
    }
  };

  const pendingCount = submissions.filter((s) => s.status === "PENDING").length;
  const confirmedCount = submissions.filter(
    (s) => s.status === "CONFIRMED"
  ).length;
  const rejectedCount = submissions.filter(
    (s) => s.status === "REJECTED"
  ).length;

  const visibleSubmissions =
    filter === "ALL"
      ? submissions
      : submissions.filter((item) => item.status === filter);

  return (
    <div className="min-h-screen bg-[#fcf8f3] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#c8a26b]/40 bg-white px-4 py-2 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54]/50 hover:text-[#2d1f24]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to My Memories</span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/appreciation"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#c8a26b]/45 bg-white px-4 py-2 text-xs font-semibold text-[#2d1f24] hover:border-[#9b3b54]/50"
            >
              <Flower2 className="h-3.5 w-3.5 text-[#6f836a]" aria-hidden="true" />
              <span>View Garden of Appreciation</span>
            </Link>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#c8a26b]/45 bg-white px-4 py-2 text-xs font-semibold text-[#2d1f24] hover:border-[#9b3b54]/50 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
            </button>
          </div>
        </div>

        <section className="rounded-3xl border border-[#c8a26b]/35 bg-[#f6efe6]/80 p-6 sm:p-8 letter-card-shadow">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#9b3b54]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Private Developer Console</span>
              </p>
              <h1 className="font-display mt-2 text-3xl font-semibold text-[#2d1f24] sm:text-4xl">
                Maya Support Verification
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5e4b51]">
                Review personal Maya QR support submissions against your Maya transaction history. Leave unmatched entries unverified. Only confirmed submissions with explicit supporter consent appear in the public EVERLETTER Garden (display name only).
              </p>
            </div>

            <div className="flex flex-wrap gap-2 text-xs font-semibold tabular-nums">
              <span className="rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-3 py-1.5 text-[#7c5c2e]">
                Pending: {pendingCount}
              </span>
              <span className="rounded-full border border-[#8fa189]/45 bg-[#eef3ec] px-3 py-1.5 text-[#3f503c]">
                Confirmed: {confirmedCount}
              </span>
              <span className="rounded-full border border-[#9b3b54]/30 bg-[#fdf3f4] px-3 py-1.5 text-[#7c2b41]">
                Rejected: {rejectedCount}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {(["ALL", "PENDING", "CONFIRMED", "REJECTED"] as StatusFilter[]).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`min-h-[44px] rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                    filter === tab
                      ? "bg-[#9b3b54] text-[#fcf8f3]"
                      : "border border-[#c8a26b]/35 bg-[#fcf8f3] text-[#5e4b51] hover:border-[#9b3b54]/45"
                  }`}
                >
                  {tab}
                </button>
              )
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-2xl border border-[#9b3b54]/30 bg-[#fdf3f4] p-3 text-xs text-[#7c2b41]"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          {visibleSubmissions.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-[#c8a26b]/45 bg-[#fcf8f3]/80 p-8 text-center text-sm text-[#5e4b51]">
              No support submissions in this view yet.
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {visibleSubmissions.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[#c8a26b]/35 bg-[#fcf8f3] p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c8a26b]/20 pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] ${
                          item.status === "CONFIRMED"
                            ? "bg-[#eef3ec] text-[#3f503c]"
                            : item.status === "REJECTED"
                            ? "bg-[#fdf3f4] text-[#7c2b41]"
                            : "bg-[#f6efe6] text-[#8d5836]"
                        }`}
                      >
                        {item.status === "CONFIRMED" ? (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : item.status === "REJECTED" ? (
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{item.status}</span>
                      </span>

                      <span className="text-xs text-[#856f76] tabular-nums">
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </div>

                    {item.amountPhp !== null && (
                      <span className="font-display text-xl font-semibold text-[#2d1f24]">
                        PHP {item.amountPhp.toFixed(2)}
                      </span>
                    )}
                  </div>

                  <dl className="mt-3 grid gap-3 text-xs text-[#5e4b51] sm:grid-cols-3">
                    <div>
                      <dt className="font-semibold uppercase tracking-[0.12em] text-[#856f76]">
                        Maya Reference
                      </dt>
                      <dd className="mt-0.5 text-sm text-[#2d1f24]">
                        {item.transactionReference || "Not provided"}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold uppercase tracking-[0.12em] text-[#856f76]">
                        EVERLETTER Garden
                      </dt>
                      <dd className="mt-0.5 flex items-center gap-1.5 text-sm text-[#2d1f24]">
                        {item.showInGarden && item.gardenDisplayName ? (
                          <>
                            <Flower2
                              className="h-3.5 w-3.5 text-[#6f836a]"
                              aria-hidden="true"
                            />
                            <span>{item.gardenDisplayName}</span>
                          </>
                        ) : (
                          <span className="text-[#856f76]">
                            Private support
                          </span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold uppercase tracking-[0.12em] text-[#856f76]">
                        Private Supporter Note
                      </dt>
                      <dd className="mt-0.5 text-sm text-[#2d1f24]">
                        {item.supporterNote || "No note"}
                      </dd>
                    </div>
                  </dl>

                  {item.verificationNote && (
                    <p className="mt-2.5 text-xs text-[#6f836a]">
                      Developer note: {item.verificationNote}
                    </p>
                  )}

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      aria-label={`Verification note for ${item.id}`}
                      value={notesById[item.id] ?? item.verificationNote ?? ""}
                      onChange={(e) =>
                        setNotesById((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      maxLength={280}
                      placeholder="Optional verification note..."
                      className="min-h-[44px] flex-1 rounded-xl border border-[#c8a26b]/40 bg-white px-3.5 py-2 text-base sm:text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none"
                    />

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={pendingId === item.id}
                        onClick={() => handleDecision(item.id, "CONFIRMED")}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#5d7258] px-4 py-2 text-xs font-semibold text-[#fcf8f3] transition-colors hover:bg-[#485a44] disabled:opacity-60 sm:flex-none"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Confirm</span>
                      </button>

                      <button
                        type="button"
                        disabled={pendingId === item.id}
                        onClick={() => handleDecision(item.id, "REJECTED")}
                        className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[#9b3b54]/45 bg-[#fdf3f4] px-4 py-2 text-xs font-semibold text-[#7c2b41] transition-colors hover:bg-[#f7dfe3] disabled:opacity-60 sm:flex-none"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reject</span>
                      </button>

                      {item.status === "CONFIRMED" && (
                        <button
                          type="button"
                          disabled={invitePendingId === item.id}
                          onClick={async () => {
                            setError(null);
                            setInvitePendingId(item.id);
                            try {
                              const res = await fetch("/api/appreciation/invite", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ submissionId: item.id }),
                              });
                              const json = (await res.json()) as {
                                invitePath?: string;
                                error?: string;
                              };
                              if (!res.ok || !json.invitePath) {
                                setError(
                                  json.error || "Unable to create invite link."
                                );
                                return;
                              }
                              setInvitePathsById((prev) => ({
                                ...prev,
                                [item.id]: json.invitePath as string,
                              }));
                            } catch {
                              setError("Network error while creating invite link.");
                            } finally {
                              setInvitePendingId(null);
                            }
                          }}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#c8a26b]/55 bg-white px-4 py-2 text-xs font-semibold text-[#5e4b51] hover:border-[#9b3b54] disabled:opacity-60"
                        >
                          <Flower2 className="h-3.5 w-3.5 text-[#6f836a]" aria-hidden="true" />
                          <span>
                            {invitePendingId === item.id
                              ? "Generating..."
                              : "Garden Invite"}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {invitePathsById[item.id] && (
                    <div className="mt-3 rounded-xl border border-[#8fa189]/40 bg-[#eef3ec] px-3.5 py-2.5 text-xs text-[#3f503c]">
                      <p className="font-semibold">Personal Garden Customization Link:</p>
                      <p className="mt-0.5 break-all font-mono text-[11px]">
                        {invitePathsById[item.id]}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
