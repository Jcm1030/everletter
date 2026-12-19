import { NextResponse } from "next/server";
import {
  createUnlockCookieValue,
  getUnlockCookieName,
  getUnlockCookieScopedPaths,
  UNLOCK_COOKIE_TTL_SECONDS,
  verifyLetterPasscode,
} from "@/lib/letters/passcode";
import {
  csrfForbiddenResponse,
  verifySameOriginAndJsonRequest,
} from "@/lib/security/csrf";
import {
  enforceRateLimitPolicies,
  getClientIpFromRequest,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const TOKEN_PATTERN = /^[a-zA-Z0-9_-]{3,80}$/;

export async function POST(request: Request) {
  const csrf = verifySameOriginAndJsonRequest(request);
  if (!csrf.valid) {
    return csrfForbiddenResponse(csrf);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { unlocked: false, error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  if (!rawBody || typeof rawBody !== "object") {
    return NextResponse.json(
      { unlocked: false, error: "Passcode verification payload is required." },
      { status: 400 }
    );
  }

  const record = rawBody as Record<string, unknown>;
  const shareToken =
    typeof record.shareToken === "string" ? record.shareToken.trim() : "";
  const passcode =
    typeof record.passcode === "string" ? record.passcode : "";

  if (!TOKEN_PATTERN.test(shareToken)) {
    return NextResponse.json(
      { unlocked: false, error: "Invalid letter token." },
      { status: 400 }
    );
  }

  if (!passcode.trim() || passcode.length > 128) {
    return NextResponse.json(
      { unlocked: false, error: "Please enter the letter passcode." },
      { status: 400 }
    );
  }

  const clientIp = getClientIpFromRequest(request);
  const rateDecision = await enforceRateLimitPolicies([
    {
      namespace: "unlock_token",
      keyParts: [clientIp, shareToken],
      limit: 5,
      windowSeconds: 900,
    },
    {
      namespace: "unlock_ip",
      keyParts: [clientIp],
      limit: 20,
      windowSeconds: 900,
    },
  ]);

  if (!rateDecision.allowed) {
    return rateLimitExceededResponse(rateDecision, {
      unlocked: false,
      error: "Too many unlock attempts. Please wait a few minutes and try again.",
    });
  }

  const adminSupabase = getSupabaseAdminClient();
  const fallbackClient = adminSupabase ? null : await getSupabaseServerClient();
  const queryClient = adminSupabase ?? fallbackClient;

  if (!queryClient) {
    return NextResponse.json(
      {
        unlocked: false,
        error: "Server passcode verification is not configured.",
      },
      { status: 503 }
    );
  }

  try {
    const { data, error } = await queryClient
      .from("letters")
      .select("id, status, delivery_status, scheduled_at, expires_at, password_hash")
      .eq("share_token", shareToken)
      .maybeSingle();

    const deliveryStatus =
      data && typeof (data as Record<string, unknown>).delivery_status === "string"
        ? String((data as Record<string, unknown>).delivery_status)
        : null;

    if (
      error ||
      !data ||
      data.status === "draft" ||
      deliveryStatus === "draft" ||
      deliveryStatus === "cancelled"
    ) {
      return NextResponse.json(
        { unlocked: false, error: "This private letter could not be found." },
        { status: 404 }
      );
    }

    const now = Date.now();
    if (
      deliveryStatus === "scheduled" ||
      deliveryStatus === "processing" ||
      deliveryStatus === "failed" ||
      (typeof data.scheduled_at === "string" &&
        Date.parse(data.scheduled_at) > now)
    ) {
      return NextResponse.json(
        { unlocked: false, error: "This letter is not yet available." },
        { status: 403 }
      );
    }

    if (
      typeof data.expires_at === "string" &&
      Date.parse(data.expires_at) <= now
    ) {
      return NextResponse.json(
        { unlocked: false, error: "This letter has expired." },
        { status: 403 }
      );
    }

    const passwordHash =
      typeof data.password_hash === "string" ? data.password_hash : "";
    if (!passwordHash) {
      return NextResponse.json({ unlocked: true }, { status: 200 });
    }

    if (!verifyLetterPasscode(passcode, passwordHash)) {
      return NextResponse.json(
        {
          unlocked: false,
          error: "Incorrect passcode. Please check with your sender.",
        },
        { status: 401 }
      );
    }

    const cookieValue = createUnlockCookieValue(shareToken, passwordHash);
    if (!cookieValue) {
      return NextResponse.json(
        {
          unlocked: false,
          error: "Server signing secret is missing for unlock cookies.",
        },
        { status: 503 }
      );
    }

    const response = NextResponse.json(
      { unlocked: true },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
    const cookieName = getUnlockCookieName(shareToken);
    const isSecureCookie =
      process.env.NODE_ENV === "production" ||
      process.env.VERCEL_ENV === "production" ||
      process.env.VERCEL_ENV === "preview";

    for (const scopedPath of getUnlockCookieScopedPaths(shareToken)) {
      const attributes = [
        `${cookieName}=${cookieValue}`,
        `Path=${scopedPath}`,
        `Max-Age=${UNLOCK_COOKIE_TTL_SECONDS}`,
        "HttpOnly",
        "SameSite=Lax",
      ];
      if (isSecureCookie) {
        attributes.push("Secure");
      }
      response.headers.append("Set-Cookie", attributes.join("; "));
    }

    return response;
  } catch {
    return NextResponse.json(
      { unlocked: false, error: "Unable to verify passcode right now." },
      { status: 500 }
    );
  }
}
