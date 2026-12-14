import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DeveloperSupportConsole } from "@/components/dashboard/developer-support-console";
import { DeveloperSupportWidget } from "@/components/support/developer-support-widget";
import { EverletterGarden } from "@/components/support/everletter-garden";
import { MAYA_QR_ASSET_PATH, SUPPORT_COPY } from "@/lib/support/config";

describe("DeveloperSupportWidget bubble, modal flow, and Maya QR experience", () => {
  const originalFetch = global.fetch;
  const originalMayaName = process.env.NEXT_PUBLIC_MAYA_ACCOUNT_NAME;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_MAYA_ACCOUNT_NAME = "Juan Dela Cruz";
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        submitted: true,
        status: "PENDING",
        message: "Thank you! Your support note has been recorded as PENDING.",
      }),
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    process.env.NEXT_PUBLIC_MAYA_ACCOUNT_NAME = originalMayaName;
  });

  it("expands compact bubble card, opens in-app Maya modal, validates amount, shows QR & disclaimer, and records pending support once", async () => {
    render(<DeveloperSupportWidget />);

    // Collapsed initially
    expect(
      screen.queryByText(SUPPORT_COPY.bubbleHeading)
    ).not.toBeInTheDocument();

    // Tap floating support bubble
    fireEvent.click(
      screen.getByRole("button", { name: /open developer support card/i })
    );

    expect(screen.getByText(SUPPORT_COPY.bubbleHeading)).toBeInTheDocument();
    expect(screen.getByText(SUPPORT_COPY.bubbleMessage)).toBeInTheDocument();

    // Tap "♡ Support the Developer" -> opens in-app modal
    fireEvent.click(
      screen.getByRole("button", { name: SUPPORT_COPY.bubbleButton })
    );

    expect(screen.getByText(SUPPORT_COPY.screenHeading)).toBeInTheDocument();
    expect(screen.getByText(SUPPORT_COPY.optionalNotice)).toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: /suggested support amounts/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^php 50$/i })
    ).not.toBeInTheDocument();

    // Attempting Continue without an amount shows validation error
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/amount/i);

    // Enter custom amount & Continue
    fireEvent.change(screen.getByLabelText(/custom amount \(php\)/i), {
      target: { value: "250" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^continue$/i }));

    // QR step displays selected amount, visible InstaPay QR image, instructions, Back & Close, without a name header above QR
    expect(screen.getByText("PHP 250.00")).toBeInTheDocument();
    expect(screen.queryByText(/maya account name/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Juan Dela Cruz")).not.toBeInTheDocument();
    const qrImage = screen.getByRole("img", { name: /qr code/i });
    expect(qrImage).toHaveAttribute("src", MAYA_QR_ASSET_PATH);
    expect(screen.getByText(SUPPORT_COPY.qrInstructions)).toBeInTheDocument();
    expect(screen.getByText(SUPPORT_COPY.qrDownloadNote)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /download qr image/i })
    ).toHaveAttribute("download", "everletter-support-qr.jpg");
    expect(
      screen.getByText(SUPPORT_COPY.nonVerificationDisclaimer)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^back$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^close$/i })).toBeInTheDocument();

    // Must not collect Maya passwords or OTPs
    expect(screen.queryByLabelText(/password|otp/i)).not.toBeInTheDocument();

    // Can opt into EVERLETTER Garden with a display name
    fireEvent.click(
      screen.getByLabelText(/show my display name in the everletter garden/i)
    );
    fireEvent.change(
      screen.getByLabelText(/display name for everletter garden/i),
      { target: { value: "Camille R." } }
    );

    fireEvent.change(screen.getByLabelText(/maya reference id/i), {
      target: { value: "MAYA889900" },
    });

    // Submit "I've sent my support"
    const submitBtn = screen.getByRole("button", {
      name: SUPPORT_COPY.afterPaymentButton,
    });
    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(SUPPORT_COPY.thankYouHeading)).toBeInTheDocument();
      expect(screen.getByRole("status")).toHaveTextContent(/pending/i);
    });

    // Repeated clicks only trigger a single POST request
    expect(global.fetch).toHaveBeenCalledTimes(1);

    // Close modal cleanly
    fireEvent.click(screen.getByRole("button", { name: /^close$/i }));
    expect(
      screen.queryByText(SUPPORT_COPY.thankYouHeading)
    ).not.toBeInTheDocument();
  });
});

describe("EverletterGarden appreciation wall", () => {
  it("renders ONLY verified consented display names and never exposes amounts or references", () => {
    render(
      <EverletterGarden
        entries={[
          {
            id: "11111111-1111-4111-8111-111111111111",
            displayName: "Sofia L.",
            verifiedAt: "2026-12-10T02:00:00Z",
          },
          {
            id: "22222222-2222-4222-8222-222222222222",
            displayName: "Marco T.",
            verifiedAt: "2026-12-10T03:00:00Z",
          },
        ]}
      />
    );

    expect(screen.getByText("EVERLETTER Garden")).toBeInTheDocument();
    expect(screen.getByText("Sofia L.")).toBeInTheDocument();
    expect(screen.getByText("Marco T.")).toBeInTheDocument();
    expect(screen.queryByText(/PHP/i)).not.toBeInTheDocument();
  });
});

describe("DeveloperSupportConsole verification actions", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("displays EVERLETTER Garden preference and allows the developer to confirm or reject a pending submission", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        submission: {
          id: "11111111-1111-4111-8111-111111111111",
          paymentChannel: "maya_personal_qr",
          transactionReference: "REF-777",
          amountPhp: 150,
          supporterNote: "Enjoy!",
          showInGarden: true,
          gardenDisplayName: "Camille R.",
          status: "CONFIRMED",
          verificationNote: "Checked Maya",
          verifiedAt: "2026-12-10T02:00:00Z",
          createdAt: "2026-12-10T01:00:00Z",
        },
      }),
    }) as unknown as typeof fetch;

    render(
      <DeveloperSupportConsole
        initialSubmissions={[
          {
            id: "11111111-1111-4111-8111-111111111111",
            paymentChannel: "maya_personal_qr",
            transactionReference: "REF-777",
            amountPhp: 150,
            supporterNote: "Enjoy!",
            showInGarden: true,
            gardenDisplayName: "Camille R.",
            status: "PENDING",
            verificationNote: null,
            verifiedAt: null,
            createdAt: "2026-12-10T01:00:00Z",
          },
        ]}
      />
    );

    expect(screen.getByText("REF-777")).toBeInTheDocument();
    expect(screen.getByText("Camille R.")).toBeInTheDocument();
    expect(screen.getByText("Pending: 1")).toBeInTheDocument();

    fireEvent.change(
      screen.getByLabelText(
        "Verification note for 11111111-1111-4111-8111-111111111111"
      ),
      { target: { value: "Checked Maya" } }
    );
    fireEvent.click(screen.getByRole("button", { name: /^confirm$/i }));

    await waitFor(() => {
      expect(screen.getByText("Confirmed: 1")).toBeInTheDocument();
    });
  });
});
