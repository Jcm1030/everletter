import { NextResponse } from "next/server";
import {
  createUnlockCookieValue,
  getUnlockCookieName,
  verifyLetterPasscode,
} from "@/lib/letters/passcode";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const TOKEN_PATTERN = /^[a-zA-Z0-9_-]{3,80}$/;

export async function POST(request: Request) {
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
      .select("id, status, scheduled_at, expires_at, password_hash")
      .eq("share_token", shareToken)
      .maybeSingle();

    if (error || !data || data.status === "draft") {
      return NextResponse.json(
        { unlocked: false, error: "This private letter could not be found." },
        { status: 404 }
      );
    }

    const now = Date.now();
    if (
      typeof data.scheduled_at === "string" &&
      Date.parse(data.scheduled_at) > now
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

    const response = NextResponse.json({ unlocked: true }, { status: 200 });
    response.cookies.set(getUnlockCookieName(shareToken), cookieValue, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 6,
    });

    return response;
  } catch {
    return NextResponse.json(
      { unlocked: false, error: "Unable to verify passcode right now." },
      { status: 500 }
    );
  }
}
