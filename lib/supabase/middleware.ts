import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  buildContentSecurityPolicy,
  buildStaticSecurityHeaders,
  generateCspNonce,
} from "@/lib/security/headers";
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

function applyMiddlewareSecurityHeaders(
  response: NextResponse,
  csp: string,
  isProduction: boolean,
  allowDevPreviewFraming: boolean
): NextResponse {
  response.headers.set("Content-Security-Policy", csp);
  for (const header of buildStaticSecurityHeaders({
    isProduction,
    allowDevPreviewFraming,
  })) {
    if (!response.headers.has(header.key)) {
      response.headers.set(header.key, header.value);
    }
  }
  return response;
}

function redirectToSignIn(
  request: NextRequest,
  csp: string,
  isProduction: boolean,
  allowDevPreviewFraming: boolean,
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
  return applyMiddlewareSecurityHeaders(
    redirectResponse,
    csp,
    isProduction,
    allowDevPreviewFraming
  );
}

export async function updateSession(request: NextRequest) {
  const isPrivateRoute = isPrivateRoutePath(request.nextUrl.pathname);
  const config = getPublicSupabaseConfig();
  const isProduction = process.env.NODE_ENV === "production";
  const isDevelopment = process.env.NODE_ENV === "development";
  const devFrameAncestorsHeader = isDevelopment
    ? process.env.CSP_HEADER_VALUE
    : undefined;
  const allowDevPreviewFraming = Boolean(
    isDevelopment && devFrameAncestorsHeader?.trim()
  );

  const nonce = generateCspNonce();
  const csp = buildContentSecurityPolicy({
    nonce,
    isDevelopment,
    supabaseUrl: config.configured
      ? config.url
      : process.env.NEXT_PUBLIC_SUPABASE_URL,
    devFrameAncestorsHeader,
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const createNextWithHeaders = () =>
    NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });

  if (!config.configured) {
    if (isPrivateRoute) {
      return redirectToSignIn(
        request,
        csp,
        isProduction,
        allowDevPreviewFraming
      );
    }
    return applyMiddlewareSecurityHeaders(
      createNextWithHeaders(),
      csp,
      isProduction,
      allowDevPreviewFraming
    );
  }

  let response = createNextWithHeaders();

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
        response = createNextWithHeaders();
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
    return redirectToSignIn(
      request,
      csp,
      isProduction,
      allowDevPreviewFraming,
      response
    );
  }

  return applyMiddlewareSecurityHeaders(
    response,
    csp,
    isProduction,
    allowDevPreviewFraming
  );
}
