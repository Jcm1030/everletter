export type SupportSubmissionStatus = "PENDING" | "CONFIRMED" | "REJECTED";

export interface SupportSubmissionRecord {
  id: string;
  paymentChannel: "maya_personal_qr";
  transactionReference: string | null;
  amountPhp: number | null;
  supporterNote: string | null;
  showInGarden: boolean;
  gardenDisplayName: string | null;
  status: SupportSubmissionStatus;
  verificationNote: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

export interface GardenSupporterEntry {
  id: string;
  displayName: string;
  verifiedAt: string;
}

export interface SanitizedSupportSubmissionInput {
  submissionKey: string | null;
  transactionReference: string | null;
  amountPhp: number | null;
  supporterNote: string | null;
  showInGarden: boolean;
  gardenDisplayName: string | null;
}

export interface SanitizedVerificationInput {
  submissionId: string;
  decision: "CONFIRMED" | "REJECTED";
  verificationNote: string | null;
}

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_INLINE = /[\u0000-\u001F\u007F]/g;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_MULTILINE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const REFERENCE_PATTERN = /^[a-zA-Z0-9 _#\-./]{2,64}$/;
const DISPLAY_NAME_UNSAFE = /[<>@]|https?:\/\//i;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const MIN_SUPPORT_AMOUNT_PHP = 1;
export const MAX_SUPPORT_AMOUNT_PHP = 1_000_000;

export function validateCustomAmount(rawAmount: unknown):
  | { valid: true; amountPhp: number }
  | { valid: false; error: string } {
  if (
    rawAmount === undefined ||
    rawAmount === null ||
    String(rawAmount).trim() === ""
  ) {
    return {
      valid: false,
      error: "Please enter a contribution amount in PHP.",
    };
  }

  const normalized =
    typeof rawAmount === "number"
      ? String(rawAmount)
      : typeof rawAmount === "string"
      ? rawAmount.trim()
      : "";

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return {
      valid: false,
      error: "Please enter a valid amount (e.g. 50 or 150.00).",
    };
  }

  const parsedNumber = Number(normalized);
  if (
    !Number.isFinite(parsedNumber) ||
    parsedNumber < MIN_SUPPORT_AMOUNT_PHP ||
    parsedNumber > MAX_SUPPORT_AMOUNT_PHP
  ) {
    return {
      valid: false,
      error: `Please enter an amount between PHP ${MIN_SUPPORT_AMOUNT_PHP} and PHP ${MAX_SUPPORT_AMOUNT_PHP.toLocaleString()}.`,
    };
  }

  return {
    valid: true,
    amountPhp: Math.round(parsedNumber * 100) / 100,
  };
}

export function sanitizeSupportSubmission(
  raw: unknown,
  options: { requireAmount?: boolean } = {}
):
  | { valid: true; data: SanitizedSupportSubmissionInput }
  | { valid: false; error: string } {
  if (
    raw !== undefined &&
    (raw === null || typeof raw !== "object" || Array.isArray(raw))
  ) {
    return { valid: false, error: "Invalid support submission format." };
  }

  const record = (raw ?? {}) as Record<string, unknown>;

  let submissionKey: string | null = null;
  if (record.submissionKey !== undefined && record.submissionKey !== null) {
    if (typeof record.submissionKey !== "string") {
      return { valid: false, error: "Invalid submission identifier." };
    }
    const trimmedKey = record.submissionKey.trim();
    if (trimmedKey.length > 0) {
      if (!UUID_PATTERN.test(trimmedKey)) {
        return { valid: false, error: "Invalid submission key format." };
      }
      submissionKey = trimmedKey.toLowerCase();
    }
  }

  let transactionReference: string | null = null;
  if (
    record.transactionReference !== undefined &&
    record.transactionReference !== null
  ) {
    if (typeof record.transactionReference !== "string") {
      return {
        valid: false,
        error: "Transaction reference must be plain text.",
      };
    }
    const cleanedRef = record.transactionReference
      .replace(CONTROL_CHARS_INLINE, "")
      .trim();
    if (cleanedRef.length > 0) {
      if (!REFERENCE_PATTERN.test(cleanedRef)) {
        return {
          valid: false,
          error:
            "Transaction reference must be 2 to 64 letters, numbers, or basic punctuation.",
        };
      }
      transactionReference = cleanedRef;
    }
  }

  let amountPhp: number | null = null;
  const hasAmountInput =
    record.amount !== undefined &&
    record.amount !== null &&
    String(record.amount).trim() !== "";

  if (options.requireAmount || hasAmountInput) {
    const amountCheck = validateCustomAmount(record.amount);
    if (!amountCheck.valid) {
      return amountCheck;
    }
    amountPhp = amountCheck.amountPhp;
  }

  let supporterNote: string | null = null;
  if (record.note !== undefined && record.note !== null) {
    if (typeof record.note !== "string") {
      return { valid: false, error: "Note must be plain text." };
    }
    const cleanedNote = record.note
      .replace(CONTROL_CHARS_MULTILINE, "")
      .trim();
    if (cleanedNote.length > 280) {
      return {
        valid: false,
        error: "Note must be 280 characters or fewer.",
      };
    }
    supporterNote = cleanedNote || null;
  }

  const showInGarden = record.showInGarden === true;
  let gardenDisplayName: string | null = null;

  if (showInGarden) {
    if (typeof record.gardenDisplayName !== "string") {
      return {
        valid: false,
        error: "Please enter a display name for the EVERLETTER Garden.",
      };
    }
    const cleanedName = record.gardenDisplayName
      .replace(CONTROL_CHARS_INLINE, "")
      .replace(/\s+/g, " ")
      .trim();
    if (cleanedName.length < 2 || cleanedName.length > 50) {
      return {
        valid: false,
        error: "Garden display name must be 2 to 50 characters.",
      };
    }
    if (DISPLAY_NAME_UNSAFE.test(cleanedName)) {
      return {
        valid: false,
        error: "Garden display name cannot include links, email addresses, or HTML.",
      };
    }
    gardenDisplayName = cleanedName;
  }

  return {
    valid: true,
    data: {
      submissionKey,
      transactionReference,
      amountPhp,
      supporterNote,
      showInGarden,
      gardenDisplayName,
    },
  };
}

export function sanitizeVerificationAction(
  raw: unknown
):
  | { valid: true; data: SanitizedVerificationInput }
  | { valid: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { valid: false, error: "Invalid verification request." };
  }

  const record = raw as Record<string, unknown>;
  const submissionId =
    typeof record.submissionId === "string" ? record.submissionId.trim() : "";

  if (!UUID_PATTERN.test(submissionId)) {
    return { valid: false, error: "Valid submission identifier is required." };
  }

  const decision = record.decision;
  if (decision !== "CONFIRMED" && decision !== "REJECTED") {
    return {
      valid: false,
      error: "Verification decision must be CONFIRMED or REJECTED.",
    };
  }

  let verificationNote: string | null = null;
  if (record.verificationNote !== undefined && record.verificationNote !== null) {
    if (typeof record.verificationNote !== "string") {
      return { valid: false, error: "Verification note must be plain text." };
    }
    const cleaned = record.verificationNote
      .replace(CONTROL_CHARS_MULTILINE, "")
      .trim();
    if (cleaned.length > 280) {
      return {
        valid: false,
        error: "Verification note must be 280 characters or fewer.",
      };
    }
    verificationNote = cleaned || null;
  }

  return {
    valid: true,
    data: {
      submissionId,
      decision,
      verificationNote,
    },
  };
}

export function normalizeSupportStatus(value: unknown): SupportSubmissionStatus {
  if (value === "CONFIRMED" || value === "REJECTED" || value === "PENDING") {
    return value;
  }
  return "PENDING";
}

export function mapSupportSubmissionRow(
  row: Record<string, unknown>
): SupportSubmissionRecord {
  const showInGarden = row.show_in_garden === true;
  return {
    id: String(row.id),
    paymentChannel: "maya_personal_qr",
    transactionReference:
      typeof row.transaction_reference === "string"
        ? row.transaction_reference
        : null,
    amountPhp:
      typeof row.amount_php === "number"
        ? row.amount_php
        : row.amount_php !== null && row.amount_php !== undefined
        ? Number(row.amount_php)
        : null,
    supporterNote:
      typeof row.supporter_note === "string" ? row.supporter_note : null,
    showInGarden,
    gardenDisplayName:
      showInGarden && typeof row.garden_display_name === "string"
        ? row.garden_display_name
        : null,
    status: normalizeSupportStatus(row.status),
    verificationNote:
      typeof row.verification_note === "string" ? row.verification_note : null,
    verifiedAt: typeof row.verified_at === "string" ? row.verified_at : null,
    createdAt:
      typeof row.created_at === "string"
        ? row.created_at
        : new Date().toISOString(),
  };
}

