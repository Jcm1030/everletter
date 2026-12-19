import { NextResponse } from "next/server";
import {
  resolveTrustedSiteOrigin,
  sanitizeAuthRedirectPath,
} from "@/lib/auth/redirects";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const providerError = searchParams.get("error");
  const safeNext = sanitizeAuthRedirectPath(searchParams.get("next"));
  const trustedOrigin = resolveTrustedSiteOrigin(request.url);

  if (!trustedOrigin) {
    return NextResponse.json(
      { error: "Application site origin could not be verified." },
      { status: 500 }
    );
  }

  if (providerError) {
    const safeErrorCode =
      providerError === "access_denied"
        ? "auth_cancelled"
        : "auth_callback_failed";
    return NextResponse.redirect(
      `${trustedOrigin}/sign-in?error=${safeErrorCode}`
    );
  }

  if (code) {
    try {
      const supabase = await getSupabaseServerClient();
      if (supabase) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
          return NextResponse.redirect(`${trustedOrigin}${safeNext}`);
        }
      }
    } catch {
      // Fall through to safe user-friendly redirect without exposing raw error details
    }
  }

  return NextResponse.redirect(
    `${trustedOrigin}/sign-in?error=auth_callback_failed`
  );
}
