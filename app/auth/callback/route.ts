import { NextResponse } from "next/server";
import {
  resolveTrustedSiteOrigin,
  sanitizeAuthRedirectPath,
} from "@/lib/auth/redirects";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const safeNext = sanitizeAuthRedirectPath(searchParams.get("next"));
  const trustedOrigin = resolveTrustedSiteOrigin(request.url);

  if (!trustedOrigin) {
    return NextResponse.json(
      { error: "Trusted site origin is not configured." },
      { status: 500 }
    );
  }

  if (code) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${trustedOrigin}${safeNext}`);
      }
    }
  }

  return NextResponse.redirect(
    `${trustedOrigin}/sign-in?error=auth_callback_failed`
  );
}
