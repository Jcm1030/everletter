"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
} from "lucide-react";
import {
  resolveSafeAuthRedirectTarget,
  sanitizeAuthRedirectPath,
} from "@/lib/auth/redirects";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
  isConfigured: boolean;
  configMessage?: string;
  initialError?: string;
  redirectTo?: string;
}

type AuthView = "credentials" | "forgot-password";

function resolveClientTargetRedirect(propRedirect?: string): string {
  if (typeof propRedirect === "string" && propRedirect.trim()) {
    return sanitizeAuthRedirectPath(propRedirect);
  }
  if (typeof window !== "undefined") {
    const sp = new URLSearchParams(window.location.search);
    return resolveSafeAuthRedirectTarget(sp.get("next"), sp.get("redirect"));
  }
  return "/dashboard";
}

export function AuthForm({
  mode,
  isConfigured,
  configMessage,
  initialError,
  redirectTo,
}: AuthFormProps) {
  const router = useRouter();
  const [view, setView] = useState<AuthView>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resolvedRedirect, setResolvedRedirect] = useState<string>(() =>
    redirectTo ? sanitizeAuthRedirectPath(redirectTo) : "/dashboard"
  );

  useEffect(() => {
    setResolvedRedirect(resolveClientTargetRedirect(redirectTo));
  }, [redirectTo]);

  const isSignUp = mode === "sign-up";
  const isRecoveryView = !isSignUp && view === "forgot-password";

  function buildCrossModeHref(basePath: "/sign-in" | "/sign-up"): string {
    const target = resolveClientTargetRedirect(redirectTo);
    if (target && target !== "/dashboard") {
      return `${basePath}?next=${encodeURIComponent(target)}`;
    }
    return basePath;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (!isConfigured) {
      setError(
        configMessage ??
          "Authentication is unavailable until Supabase environment variables are configured."
      );
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase client could not be initialized.");
      return;
    }

    const targetRedirect = resolveClientTargetRedirect(redirectTo);
    setLoading(true);
    try {
      if (isSignUp) {
        const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          targetRedirect
        )}`;
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: displayName.trim()
              ? { display_name: displayName.trim() }
              : undefined,
            emailRedirectTo: callbackUrl,
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        if (data.session) {
          router.push(targetRedirect);
          router.refresh();
        } else {
          setNotice(
            "Check your inbox to confirm your email address, then return to sign in."
          );
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (signInError) {
          setError(signInError.message);
          return;
        }

        router.push(targetRedirect);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordReset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Enter the email address associated with your account.");
      return;
    }

    if (!isConfigured) {
      setError(
        configMessage ??
          "Password recovery requires Supabase project configuration."
      );
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase client could not be initialized.");
      return;
    }

    setLoading(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        trimmedEmail,
        {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            "/reset-password"
          )}`,
        }
      );

      if (resetError) {
        setError(resetError.message);
        return;
      }

      setNotice(
        "If an account matches that email address, we have sent a password reset link. Check your inbox."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleOAuth() {
    setError(null);
    setNotice(null);

    if (!isConfigured) {
      setError(
        configMessage ??
          "Google sign-in requires Supabase project configuration."
      );
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase client could not be initialized.");
      return;
    }

    const targetRedirect = resolveClientTargetRedirect(redirectTo);
    setLoading(true);
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            targetRedirect
          )}`,
        },
      });
      if (oauthError) {
        setError(oauthError.message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="el-card mx-auto w-full max-w-md p-6 sm:p-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
          {isRecoveryView
            ? "Account Recovery"
            : isSignUp
              ? "Create Account"
              : "Welcome Back"}
        </p>
        <h1 className="font-display mt-2 text-3xl font-semibold text-[#2d1f24] sm:text-4xl">
          {isRecoveryView
            ? "Reset your password"
            : isSignUp
              ? "Begin your keepsake archive"
              : "Sign in to EVERLETTER"}
        </h1>
        <p className="mt-2 text-sm text-[#57444a]">
          {isRecoveryView
            ? "Enter your account email and we will send a secure link to choose a new password."
            : isSignUp
              ? "Save private drafts, schedule letters, and preserve replies in My Memories."
              : "Access your saved drafts, sent keepsakes, and My Memories."}
        </p>
      </div>

      {!isConfigured && (
        <div
          role="status"
          className="mt-6 flex items-start gap-3 rounded-2xl border border-[#c8a26b]/45 bg-[#f6efe6] p-4 text-xs leading-relaxed text-[#57444a]"
        >
          <Lock
            className="mt-0.5 h-4 w-4 shrink-0 text-[#9a743d]"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold text-[#2d1f24]">
              Supabase configuration required
            </p>
            <p className="mt-1">
              {configMessage ??
                "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to enable account sign-in and Google OAuth."}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div
          id="auth-form-error"
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#9b3b54]/30 bg-[#fdf3f4] p-3.5 text-xs text-[#7c2b41]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#c8a26b]/40 bg-[#f6efe6] p-3.5 text-xs text-[#2d1f24]"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-[#9b3b54]"
            aria-hidden="true"
          />
          <span>{notice}</span>
        </div>
      )}

      {isRecoveryView ? (
        <form onSubmit={handlePasswordReset} noValidate className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="auth-reset-email"
              className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#57444a]"
            >
              Email Address
            </label>
            <input
              id="auth-reset-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="el-input mt-1.5"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="el-btn-primary w-full px-6 py-3 text-sm shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Sending reset link..." : "Send reset link"}
          </button>

          <button
            type="button"
            onClick={() => {
              setView("credentials");
              setError(null);
              setNotice(null);
            }}
            className="el-btn-secondary w-full px-5 py-2.5 text-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to sign in</span>
          </button>
        </form>
      ) : (
        <>
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            {isSignUp && (
              <div>
                <label
                  htmlFor="auth-display-name"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#57444a]"
                >
                  Display Name (optional)
                </label>
                <input
                  id="auth-display-name"
                  name="displayName"
                  type="text"
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="How your notes are signed"
                  className="el-input mt-1.5"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#57444a]"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="el-input mt-1.5"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#57444a]"
                >
                  Password
                </label>
                {!isSignUp && (
                  <button
                    type="button"
                    onClick={() => {
                      setView("forgot-password");
                      setError(null);
                      setNotice(null);
                    }}
                    className="el-focus-ring inline-flex min-h-[44px] items-center rounded-md px-1 text-xs font-semibold text-[#9b3b54] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>

              <div className="relative mt-1">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  aria-describedby="auth-password-requirements"
                  aria-invalid={Boolean(error && password.length < 8)}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="el-input pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="el-focus-ring absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#57444a] transition-colors hover:bg-[#f6efe6] hover:text-[#2d1f24]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              <p
                id="auth-password-requirements"
                className="mt-1.5 text-xs text-[#6b585f]"
              >
                {isSignUp
                  ? "Use at least 8 characters. A mix of letters and numbers helps protect private drafts."
                  : "Minimum 8 characters required."}
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="el-btn-primary w-full px-6 py-3 text-sm shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : isSignUp
                  ? "Create free account"
                  : "Sign in with email"}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#c8a26b]/30" />
            <span className="text-xs uppercase tracking-[0.18em] text-[#6b585f]">
              or
            </span>
            <div className="h-px flex-1 bg-[#c8a26b]/30" />
          </div>

          <button
            type="button"
            onClick={handleGoogleOAuth}
            disabled={loading}
            className="el-btn-secondary w-full px-6 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <p className="mt-6 text-center text-xs text-[#57444a]">
            {isSignUp ? (
              <>
                Already have an account?{" "}
                <Link
                  href={
                    resolvedRedirect !== "/dashboard"
                      ? `/sign-in?next=${encodeURIComponent(resolvedRedirect)}`
                      : buildCrossModeHref("/sign-in")
                  }
                  className="el-focus-ring inline-flex min-h-[44px] items-center rounded px-1 font-semibold text-[#9b3b54] hover:underline"
                >
                  Sign in
                </Link>
              </>
            ) : (
              <>
                New to EVERLETTER?{" "}
                <Link
                  href={
                    resolvedRedirect !== "/dashboard"
                      ? `/sign-up?next=${encodeURIComponent(resolvedRedirect)}`
                      : buildCrossModeHref("/sign-up")
                  }
                  className="el-focus-ring inline-flex min-h-[44px] items-center rounded px-1 font-semibold text-[#9b3b54] hover:underline"
                >
                  Create a free account
                </Link>
              </>
            )}
          </p>
        </>
      )}
    </div>
  );
}
