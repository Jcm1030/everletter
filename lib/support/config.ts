const DEFAULT_SUPPORT_QR_PATH =
  "/assets/aistudio/IMG_20261213_210725_44ee85cf.jpg";

function sanitizePublicQrPath(rawPath: string | undefined): string {
  const trimmed = rawPath?.trim() ?? "";
  if (!trimmed) {
    return DEFAULT_SUPPORT_QR_PATH;
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    // Fall back to default local configurable path
  }
  return DEFAULT_SUPPORT_QR_PATH;
}

export const MAYA_QR_ASSET_PATH = sanitizePublicQrPath(
  process.env.NEXT_PUBLIC_MAYA_QR_PATH
);

export function getMayaSupportConfig() {
  const qrAssetPath = sanitizePublicQrPath(
    process.env.NEXT_PUBLIC_MAYA_QR_PATH
  );
  const rawAccountName = process.env.NEXT_PUBLIC_MAYA_ACCOUNT_NAME?.trim() ?? "";
  const isAccountNameConfigured = rawAccountName.length > 0;

  return {
    qrAssetPath,
    accountDisplayName: isAccountNameConfigured ? rawAccountName : null,
    isAccountNameConfigured,
  };
}

export const SUPPORT_COPY = {
  bubbleHeading: "Help EVERLETTER bloom",
  bubbleMessage:
    "Help to expand the EVERLETTER and for future developments—your generosity nurtures new writing rooms, botanical keepsakes, and thoughtful craft.",
  bubbleButton: "♡ Support the Developer",
  screenHeading: "Send a Little Support",
  optionalNotice:
    "Help to expand the EVERLETTER and for future developments. Core letter writing remains free—every contribution is completely optional and deeply appreciated.",
  qrPlaceholder: "Developer support QR code will appear here once configured.",
  qrInstructions:
    "Open Maya or any InstaPay app, scan this QR code, and send your chosen amount.",
  qrDownloadNote:
    "Note: Download this image to import in Maya if you are on the same device.",
  accountUnconfigured:
    "Developer Maya account display name not configured yet.",
  afterPaymentButton: "I've sent my support",
  nonVerificationDisclaimer:
    "Clicking \"I've sent my support\" records your note as pending and does not verify payment. All contributions are manually reviewed against the developer's Maya transaction history.",
  thankYouHeading: "Thank you for helping EVERLETTER bloom",
  thankYouMessage:
    "Your support note has been saved as pending. Once the developer matches your contribution in their Maya history, it will be verified—and if you chose to share your name, it will bloom in the EVERLETTER Garden.",
} as const;
