import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";

const PRIVATE_ROUTE_PREFIXES = [
  "/dashboard",
  "/memories",
  "/account",
  "/settings",
];

export function isPrivateRoutePath(pathname: string): boolean {
  return PRIVATE_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function redirectToSignIn(
  request: NextRequest,
  sourceResponse?: NextResponse
): NextResponse {
  const signInUrl = request.nextUrl.clone();
  signInUrl.pathname = "/sign-in";
  signInUrl.search = "";

  const redirectResponse = NextResponse.redirect(signInUrl);
  if (sourceResponse) {
    sourceResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
  }
  return redirectResponse;
}

export async function updateSession(request: NextRequest) {
  const isPrivateRoute = isPrivateRoutePath(request.nextUrl.pathname);
  const config = getPublicSupabaseConfig();

  if (!config.configured) {
    if (isPrivateRoute) {
      return redirectToSignIn(request);
    }
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options: CookieOptions }[]
      ) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isPrivateRoute && !user) {
    return redirectToSignIn(request, response);
  }

  return response;
}
