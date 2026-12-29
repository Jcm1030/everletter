import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DeveloperSupportConsole } from "@/components/dashboard/developer-support-console";
import { DeveloperSupportWidget } from "@/components/support/developer-support-widget";
import { EverletterGarden } from "@/components/support/everletter-garden";
import { MAYA_QR_ASSET_PATH, SUPPORT_COPY } from "@/lib/support/config";

const mockUsePathname = vi.fn(() => "/");
vi.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
}));

describe("DeveloperSupportWidget bubble, modal flow, and Maya QR experience", () => {
  const originalFetch = global.fetch;
  const originalMayaName = process.env.NEXT_PUBLIC_MAYA_ACCOUNT_NAME;

  beforeEach(() => {
    mockUsePathname.mockReturnValue("/");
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

  it("shows the personal Maya QR immediately without amount or reference fields and records pending support once", async () => {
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

    // Tap "♡ Support the Developer" -> opens in-app modal directly at the Maya QR view
    fireEvent.click(
      screen.getByRole("button", { name: SUPPORT_COPY.bubbleButton })
    );

    expect(screen.getByText(SUPPORT_COPY.screenHeading)).toBeInTheDocument();
    expect(screen.getByText(SUPPORT_COPY.optionalNotice)).toBeInTheDocument();

    // No amount-entry screen, preset amounts, custom amount, or transaction-reference fields
    expect(
      screen.queryByRole("group", { name: /suggested support amounts/i })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^php 50$/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/custom amount/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/selected amount/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/maya reference id/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^continue$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^back$/i })).not.toBeInTheDocument();

    // Personal QR image, copy, and download action appear immediately (without account name header above QR)
    expect(screen.queryByText(/maya account name/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Juan Dela Cruz")).not.toBeInTheDocument();
    const qrImage = screen.getByRole("img", { name: /qr code/i });
    expect(qrImage).toHaveAttribute("src", MAYA_QR_ASSET_PATH);
    expect(
      screen.getByText("Scan with Maya and send any amount you're comfortable with.")
    ).toBeInTheDocument();
    expect(screen.getByText(SUPPORT_COPY.qrDownloadNote)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /download qr image/i })
    ).toHaveAttribute("download", "everletter-support-qr.jpg");
    expect(
      screen.getByText(SUPPORT_COPY.nonVerificationDisclaimer)
    ).toBeInTheDocument();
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

    // Submit "I've sent my support" without any amount or transaction reference
    const submitBtn = screen.getByRole("button", {
      name: SUPPORT_COPY.afterPaymentButton,
    });
    fireEvent.click(submitBtn);
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(SUPPORT_COPY.thankYouHeading)).toBeInTheDocument();
      expect(screen.getByRole("status")).toHaveTextContent(/pending/i);
    });

    expect(
      screen.getByText(/pending manual verification/i)
    ).toBeInTheDocument();

    // Repeated clicks only trigger a single POST request
    expect(global.fetch).toHaveBeenCalledTimes(1);

    // Close modal cleanly
    fireEvent.click(screen.getByRole("button", { name: /^close$/i }));
    expect(
      screen.queryByText(SUPPORT_COPY.thankYouHeading)
    ).not.toBeInTheDocument();
  });

  it("hides the floating support bubble while an active full-screen overlay claims space and restores it afterward", () => {
    render(<DeveloperSupportWidget />);

    expect(
      screen.getByRole("button", { name: /open developer support card/i })
    ).toBeInTheDocument();

    fireEvent(
      window,
      new CustomEvent("everletter:overlay-visibility", {
        detail: { source: "writing-room", hidden: true },
      })
    );
    expect(
      screen.queryByRole("button", { name: /open developer support card/i })
    ).not.toBeInTheDocument();

    fireEvent(
      window,
      new CustomEvent("everletter:overlay-visibility", {
        detail: { source: "writing-room", hidden: false },
      })
    );
    expect(
      screen.getByRole("button", { name: /open developer support card/i })
    ).toBeInTheDocument();
  });

  it("lifts clear of the fixed Continue bar on /create and applies a gentle breathing effect while collapsed", () => {
    mockUsePathname.mockReturnValue("/create");
    render(<DeveloperSupportWidget />);

    const trigger = screen.getByRole("button", {
      name: /open developer support card/i,
    });
    const wrapper = trigger.parentElement;

    expect(wrapper?.className).toContain(
      "bottom-[calc(5rem+env(safe-area-inset-bottom))]"
    );
    expect(wrapper?.className).not.toContain("bottom-4 ");
    expect(trigger.className).toContain("support-breathe");
    expect(trigger.querySelector(".support-breathe-ring")).not.toBeNull();
    expect(trigger.querySelector(".support-heart-breathe")).not.toBeNull();

    fireEvent.click(trigger);
    expect(trigger.className).not.toContain("support-breathe");
    expect(trigger.querySelector(".support-breathe-ring")).toBeNull();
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
