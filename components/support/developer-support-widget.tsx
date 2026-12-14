"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Flower2,
  Heart,
  Lock,
  QrCode,
  Sparkles,
  X,
} from "lucide-react";
import { getMayaSupportConfig, SUPPORT_COPY } from "@/lib/support/config";
import {
  sanitizeSupportSubmission,
  validateCustomAmount,
} from "@/lib/support/validation";

type ModalStep = "amount" | "qr" | "thank-you";

function generateSubmissionKey(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return "11111111-1111-4111-8111-111111111111";
}

export function DeveloperSupportWidget() {
  const mayaConfig = getMayaSupportConfig();

  const [bubbleCardOpen, setBubbleCardOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState<ModalStep>("amount");

  const [amountInput, setAmountInput] = useState("");
  const [confirmedAmountPhp, setConfirmedAmountPhp] = useState<number | null>(
    null
  );
  const [qrError, setQrError] = useState(false);
  const [transactionReference, setTransactionReference] = useState("");
  const [showInGarden, setShowInGarden] = useState(false);
  const [gardenDisplayName, setGardenDisplayName] = useState("");
  const [supporterNote, setSupporterNote] = useState("");

  const [submissionKey, setSubmissionKey] = useState<string>(() =>
    generateSubmissionKey()
  );
  const [submitting, setSubmitting] = useState(false);
  const [hasSubmittedCurrentFlow, setHasSubmittedCurrentFlow] =
    useState(false);
  const [error, setError] = useState<string | null>(null);
  const [thankYouMessage, setThankYouMessage] = useState<string | null>(null);
  const [manageInvitePath, setManageInvitePath] = useState<string | null>(null);

  const submittingRef = useRef(false);

  useEffect(() => {
    const handleOpenCard = () => {
      setBubbleCardOpen(true);
    };
    const handleOpenModal = () => {
      setBubbleCardOpen(false);
      setError(null);
      setModalOpen(true);
    };

    window.addEventListener("everletter:open-support", handleOpenCard);
    window.addEventListener("everletter:open-support-modal", handleOpenModal);
    return () => {
      window.removeEventListener("everletter:open-support", handleOpenCard);
      window.removeEventListener(
        "everletter:open-support-modal",
        handleOpenModal
      );
    };
  }, []);

  useEffect(() => {
    if (!bubbleCardOpen && !modalOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (modalOpen) {
          setModalOpen(false);
        } else {
          setBubbleCardOpen(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [bubbleCardOpen, modalOpen]);

  useEffect(() => {
    if (!modalOpen) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [modalOpen]);

  const resetFlow = () => {
    setModalStep("amount");
    setAmountInput("");
    setConfirmedAmountPhp(null);
    setTransactionReference("");
    setShowInGarden(false);
    setGardenDisplayName("");
    setSupporterNote("");
    setSubmissionKey(generateSubmissionKey());
    setHasSubmittedCurrentFlow(false);
    setError(null);
    setThankYouMessage(null);
    setManageInvitePath(null);
  };

  const handleOpenSupportModal = () => {
    setBubbleCardOpen(false);
    if (modalStep === "thank-you") {
      resetFlow();
    } else {
      setError(null);
    }
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    if (modalStep === "thank-you") {
      resetFlow();
    }
  };

  const handleContinueToQr = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const validated = validateCustomAmount(amountInput);
    if (!validated.valid) {
      setError(validated.error);
      return;
    }

    if (confirmedAmountPhp !== validated.amountPhp) {
      setSubmissionKey(generateSubmissionKey());
      setHasSubmittedCurrentFlow(false);
    }
    setConfirmedAmountPhp(validated.amountPhp);
    setQrError(false);
    setModalStep("qr");
  };

  const handleSubmitAfterPayment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submittingRef.current || hasSubmittedCurrentFlow) {
      return;
    }
    setError(null);

    const validated = sanitizeSupportSubmission(
      {
        submissionKey,
        amount: confirmedAmountPhp,
        transactionReference: transactionReference.trim() || null,
        note: supporterNote.trim() || null,
        showInGarden,
        gardenDisplayName: showInGarden ? gardenDisplayName : null,
      },
      { requireAmount: true }
    );

    if (!validated.valid) {
      setError(validated.error);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionKey: validated.data.submissionKey,
          amount: validated.data.amountPhp,
          transactionReference: validated.data.transactionReference,
          note: validated.data.supporterNote,
          showInGarden: validated.data.showInGarden,
          gardenDisplayName: validated.data.gardenDisplayName,
        }),
      });

      const payload = (await response.json()) as {
        submitted?: boolean;
        message?: string;
        manageInvitePath?: string;
        error?: string;
      };

      if (!response.ok || !payload.submitted) {
        setError(
          payload.error ||
            "Unable to save your pending support note right now. Please try again."
        );
        return;
      }

      setHasSubmittedCurrentFlow(true);
      setManageInvitePath(
        typeof payload.manageInvitePath === "string"
          ? payload.manageInvitePath
          : null
      );
      setThankYouMessage(
        payload.message || SUPPORT_COPY.thankYouMessage
      );
      setModalStep("thank-you");
    } catch {
      setError("Network error while saving your support note. Please try again.");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Bottom-right Floating Support Bubble & Compact Card */}
      <div
        className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        {bubbleCardOpen && (
          <section
            role="dialog"
            aria-modal="false"
            aria-labelledby="everletter-support-bubble-heading"
            className="w-[min(calc(100vw-2rem),21rem)] rounded-3xl border border-[#c8a26b]/45 bg-[#fcf8f3] p-5 shadow-2xl"
            style={{
              boxShadow:
                "0 24px 60px -16px rgba(45, 31, 36, 0.25), 0 6px 20px -6px rgba(200, 162, 107, 0.24)",
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="wax-seal-gradient flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#fcf8f3]"
                >
                  <Flower2 className="h-4 w-4" />
                </span>
                <h2
                  id="everletter-support-bubble-heading"
                  className="font-display text-2xl font-semibold leading-tight text-[#2d1f24]"
                >
                  {SUPPORT_COPY.bubbleHeading}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setBubbleCardOpen(false)}
                aria-label="Close support card"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#c8a26b]/35 bg-white text-[#5e4b51] transition-colors hover:border-[#9b3b54]/45 hover:text-[#2d1f24] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-[#5e4b51]">
              {SUPPORT_COPY.bubbleMessage}
            </p>

            <button
              type="button"
              onClick={handleOpenSupportModal}
              className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#9b3b54] px-5 py-2.5 text-sm font-semibold text-[#fcf8f3] shadow-sm transition-colors hover:bg-[#7c2b41] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
            >
              <span>{SUPPORT_COPY.bubbleButton}</span>
            </button>

            <Link
              href="/appreciation"
              onClick={() => setBubbleCardOpen(false)}
              className="mt-2.5 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-white px-4 py-2 text-xs font-semibold text-[#5e4b51] transition-colors hover:border-[#9b3b54]/50 hover:text-[#2d1f24]"
            >
              <Flower2 className="h-3.5 w-3.5 text-[#6f836a]" aria-hidden="true" />
              <span>Visit Garden of Appreciation</span>
            </Link>
          </section>
        )}

        <button
          type="button"
          onClick={() => setBubbleCardOpen((prev) => !prev)}
          aria-expanded={bubbleCardOpen}
          aria-label={
            bubbleCardOpen
              ? "Collapse developer support card"
              : "Open developer support card"
          }
          className="group inline-flex min-h-[48px] min-w-[48px] items-center gap-2 rounded-full border border-[#c8a26b]/55 bg-[#fcf8f3]/95 px-3.5 py-2.5 text-xs font-semibold text-[#7c2b41] shadow-lg backdrop-blur-sm transition-all hover:border-[#9b3b54]/60 hover:bg-[#fdf3f4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
          style={{
            boxShadow:
              "0 12px 28px -8px rgba(45, 31, 36, 0.24), 0 4px 12px -4px rgba(155, 59, 84, 0.2)",
          }}
        >
          <span
            aria-hidden="true"
            className="wax-seal-gradient flex h-7 w-7 items-center justify-center rounded-full text-[#fcf8f3] transition-transform duration-300 group-hover:scale-105"
          >
            <Heart className="h-3.5 w-3.5" fill="currentColor" />
          </span>
          <Flower2
            className="hidden h-3.5 w-3.5 text-[#c8a26b] sm:inline"
            aria-hidden="true"
          />
          <span className="hidden sm:inline">Support</span>
        </button>
      </div>

      {/* In-App Mobile-First Maya Support Modal / Bottom Sheet */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#2d1f24]/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={handleCloseModal}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="everletter-maya-modal-heading"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-[2rem] border border-[#c8a26b]/45 bg-[#fcf8f3] p-6 shadow-2xl sm:rounded-[2rem] sm:p-8"
            style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom, 1.5rem))" }}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#c8a26b]/22 pb-4">
              <div>
                <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9b3b54]">
                  <Sparkles className="h-3.5 w-3.5 text-[#c8a26b]" aria-hidden="true" />
                  <span>Personal Maya Support</span>
                </p>
                <h2
                  id="everletter-maya-modal-heading"
                  className="font-display mt-1.5 text-3xl font-semibold leading-tight text-[#2d1f24]"
                >
                  {modalStep === "thank-you"
                    ? SUPPORT_COPY.thankYouHeading
                    : SUPPORT_COPY.screenHeading}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Close support dialog"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#c8a26b]/35 bg-white text-[#5e4b51] transition-colors hover:border-[#9b3b54]/45 hover:text-[#2d1f24] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#9b3b54]/30 bg-[#fdf3f4] p-3.5 text-xs leading-relaxed text-[#7c2b41]"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{error}</span>
              </div>
            )}

            {/* STEP 1: Custom Amount Entry */}
            {modalStep === "amount" && (
              <form onSubmit={handleContinueToQr} className="mt-5 space-y-5">
                <p className="text-sm leading-relaxed text-[#5e4b51]">
                  {SUPPORT_COPY.optionalNotice}
                </p>

                <div>
                  <label
                    htmlFor="maya-custom-amount"
                    className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]"
                  >
                    Custom Amount (PHP)
                  </label>
                  <div className="relative mt-2">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#856f76]"
                    >
                      PHP
                    </span>
                    <input
                      id="maya-custom-amount"
                      type="number"
                      inputMode="decimal"
                      min="1"
                      max="1000000"
                      step="0.01"
                      value={amountInput}
                      onChange={(event) => {
                        setAmountInput(event.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Enter amount"
                      className="min-h-[52px] w-full rounded-2xl border border-[#c8a26b]/45 bg-white py-3 pl-14 pr-4 font-display text-2xl font-semibold text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none focus:ring-2 focus:ring-[#b8536b]/25"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-[#c8a26b]/20 pt-4">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#c8a26b]/45 bg-white px-5 py-2.5 text-sm font-semibold text-[#5e4b51] hover:text-[#2d1f24]"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-full bg-[#9b3b54] px-6 py-2.5 text-sm font-semibold text-[#fcf8f3] shadow-sm transition-colors hover:bg-[#7c2b41] sm:flex-none"
                  >
                    Continue
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: Personal Maya QR + Garden Preference + After-Payment Confirmation */}
            {modalStep === "qr" && confirmedAmountPhp !== null && (
              <form
                onSubmit={handleSubmitAfterPayment}
                className="mt-5 space-y-5"
              >
                {/* Selected Amount + Developer InstaPay QR */}
                <div className="rounded-3xl border border-[#c8a26b]/35 bg-[#f6efe6]/75 p-5 text-center">
                  <div className="border-b border-[#c8a26b]/25 pb-3 text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#856f76]">
                      Selected Amount
                    </p>
                    <p className="font-display text-2xl font-semibold text-[#7c2b41]">
                      PHP {confirmedAmountPhp.toFixed(2)}
                    </p>
                  </div>

                  <div className="mx-auto mt-4 flex w-56 flex-col items-center justify-center rounded-2xl border border-[#c8a26b]/45 bg-white p-3 shadow-xs">
                    {!qrError ? (
                      <img
                        src={mayaConfig.qrAssetPath}
                        alt="Developer support InstaPay QR code"
                        referrerPolicy="no-referrer"
                        onError={() => setQrError(true)}
                        className="h-48 w-48 rounded-lg object-contain"
                      />
                    ) : (
                      <div className="flex min-h-[11rem] flex-col items-center justify-center p-2 text-center">
                        <QrCode
                          className="h-10 w-10 text-[#c8a26b]"
                          aria-hidden="true"
                        />
                        <p className="mt-2.5 text-xs font-medium leading-relaxed text-[#5e4b51]">
                          {SUPPORT_COPY.qrPlaceholder}
                        </p>
                      </div>
                    )}
                  </div>

                  <p className="mt-3.5 text-sm font-medium text-[#2d1f24]">
                    {SUPPORT_COPY.qrInstructions}
                  </p>

                  <p className="mt-1.5 text-xs leading-relaxed text-[#5e4b51]">
                    {SUPPORT_COPY.qrDownloadNote}
                  </p>

                  {!qrError && (
                    <a
                      href={mayaConfig.qrAssetPath}
                      download="everletter-support-qr.jpg"
                      className="mt-3 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#c8a26b]/55 bg-white px-4 py-1.5 text-xs font-semibold text-[#7c2b41] shadow-xs transition-colors hover:border-[#9b3b54]/50 hover:bg-[#fdf3f4] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9b3b54]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download QR Image</span>
                    </a>
                  )}
                </div>

                {/* Optional Maya Reference & Note */}
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="maya-reference-id"
                      className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
                    >
                      Maya Reference ID (optional)
                    </label>
                    <input
                      id="maya-reference-id"
                      type="text"
                      value={transactionReference}
                      onChange={(event) =>
                        setTransactionReference(event.target.value)
                      }
                      maxLength={64}
                      autoComplete="off"
                      placeholder="Helps verify against Maya"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none focus:ring-2 focus:ring-[#b8536b]/25"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="maya-private-note"
                      className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
                    >
                      Private Note (optional)
                    </label>
                    <input
                      id="maya-private-note"
                      type="text"
                      value={supporterNote}
                      onChange={(event) => setSupporterNote(event.target.value)}
                      maxLength={280}
                      placeholder="Only visible to the developer"
                      className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/40 bg-white px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none focus:ring-2 focus:ring-[#b8536b]/25"
                    />
                  </div>
                </div>

                {/* EVERLETTER Garden Consent */}
                <fieldset className="rounded-2xl border border-[#c8a26b]/30 bg-[#fdfbf8] p-4">
                  <legend className="px-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6f836a]">
                    EVERLETTER Garden Appreciation Wall
                  </legend>
                  <p className="text-xs leading-relaxed text-[#5e4b51]">
                    Choose whether your display name may appear publicly after the developer manually verifies your contribution. Amounts and Maya details are never shown.
                  </p>

                  <div className="mt-3 space-y-2.5">
                    <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-[#c8a26b]/25 bg-white px-3.5 py-2 text-sm text-[#2d1f24]">
                      <input
                        type="radio"
                        name="garden-visibility"
                        checked={!showInGarden}
                        onChange={() => {
                          setShowInGarden(false);
                          setError(null);
                        }}
                        className="h-4 w-4 accent-[#9b3b54]"
                      />
                      <span>Keep my support private.</span>
                    </label>

                    <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-xl border border-[#c8a26b]/25 bg-white px-3.5 py-2 text-sm text-[#2d1f24]">
                      <input
                        type="radio"
                        name="garden-visibility"
                        checked={showInGarden}
                        onChange={() => {
                          setShowInGarden(true);
                          setError(null);
                        }}
                        className="h-4 w-4 accent-[#9b3b54]"
                      />
                      <span>Show my display name in the EVERLETTER Garden</span>
                    </label>
                  </div>

                  {showInGarden && (
                    <div className="mt-3">
                      <label
                        htmlFor="garden-display-name"
                        className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5e4b51]"
                      >
                        Display Name for EVERLETTER Garden
                      </label>
                      <input
                        id="garden-display-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={50}
                        value={gardenDisplayName}
                        onChange={(event) => {
                          setGardenDisplayName(event.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="e.g. yannie"
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-[#c8a26b]/45 bg-white px-3 py-2 text-sm text-[#2d1f24] focus:border-[#9b3b54] focus:outline-none focus:ring-2 focus:ring-[#b8536b]/25"
                      />
                    </div>
                  )}
                </fieldset>

                {/* Non-verification disclosure */}
                <div className="flex items-start gap-2.5 rounded-2xl border border-[#c8a26b]/30 bg-[#f6efe6]/55 p-3.5 text-xs leading-relaxed text-[#5e4b51]">
                  <Lock
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#6f836a]"
                    aria-hidden="true"
                  />
                  <span>{SUPPORT_COPY.nonVerificationDisclaimer}</span>
                </div>

                {/* Back / Close / I've sent my support */}
                <div className="flex flex-col-reverse gap-2.5 border-t border-[#c8a26b]/20 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setModalStep("amount");
                      }}
                      className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[#c8a26b]/45 bg-white px-4 py-2 text-sm font-semibold text-[#5e4b51] hover:text-[#2d1f24] sm:flex-none"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Back</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCloseModal}
                      className="inline-flex min-h-[46px] flex-1 items-center justify-center rounded-full border border-[#c8a26b]/45 bg-white px-4 py-2 text-sm font-semibold text-[#5e4b51] hover:text-[#2d1f24] sm:flex-none"
                    >
                      Close
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || hasSubmittedCurrentFlow}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#9b3b54] px-6 py-2.5 text-sm font-semibold text-[#fcf8f3] shadow-sm transition-colors hover:bg-[#7c2b41] disabled:opacity-60"
                  >
                    <Heart className="h-4 w-4" fill="currentColor" aria-hidden="true" />
                    <span>
                      {submitting
                        ? "Recording..."
                        : SUPPORT_COPY.afterPaymentButton}
                    </span>
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: Thank-You Confirmation State (Still PENDING until manual verification) */}
            {modalStep === "thank-you" && (
              <div className="mt-6 space-y-5 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#eef3ec] text-[#3f503c]">
                  <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                </div>

                <p
                  role="status"
                  className="text-sm leading-relaxed text-[#5e4b51]"
                >
                  {thankYouMessage ?? SUPPORT_COPY.thankYouMessage}
                </p>

                <div className="rounded-2xl border border-[#c8a26b]/30 bg-[#f6efe6]/60 p-4 text-xs leading-relaxed text-[#5e4b51]">
                  Status: <strong className="text-[#7c2b41]">Pending manual verification</strong>.
                  Personal Maya QR payments are verified manually against the developer&apos;s Maya transaction history.
                </div>

                <Link
                  href={manageInvitePath ?? "/appreciation"}
                  onClick={handleCloseModal}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#c8a26b]/45 bg-white px-5 py-2 text-xs font-semibold text-[#5e4b51] transition-colors hover:border-[#9b3b54]/50 hover:text-[#2d1f24]"
                >
                  <Flower2 className="h-3.5 w-3.5 text-[#6f836a]" aria-hidden="true" />
                  <span>
                    {manageInvitePath
                      ? "Preview & Customize Portrait in Garden of Appreciation"
                      : "Visit Garden of Appreciation"}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="inline-flex min-h-[46px] w-full items-center justify-center rounded-full bg-[#9b3b54] px-6 py-2.5 text-sm font-semibold text-[#fcf8f3] transition-colors hover:bg-[#7c2b41]"
                >
                  Close
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
