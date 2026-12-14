"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Lock } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface AuthFormProps {
  mode: "sign-in" | "sign-up";
  isConfigured: boolean;
  configMessage?: string;
  initialError?: string;
}

export function AuthForm({
  mode,
  isConfigured,
  configMessage,
  initialError,
}: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [notice, setNotice] = useState<string | null>(null);

  const isSignUp = mode === "sign-up";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);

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

    setLoading(true);
    try {
      if (isSignUp) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: displayName.trim()
              ? { display_name: displayName.trim() }
              : undefined,
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        if (data.session) {
          router.push("/dashboard");
          router.refresh();
        } else {
          setNotice(
            "Check your inbox to confirm your email address, then return to sign in."
          );
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (signInError) {
          setError(signInError.message);
          return;
        }

        router.push("/dashboard");
        router.refresh();
      }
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

    setLoading(true);
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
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
    <div className="mx-auto w-full max-w-md rounded-3xl border border-[#c8a26b]/35 bg-[#fcf8f3] p-6 sm:p-8 letter-card-shadow">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
          {isSignUp ? "Create Account" : "Welcome Back"}
        </p>
        <h1 className="font-display mt-2 text-3xl font-semibold text-[#2d1f24] sm:text-4xl">
          {isSignUp ? "Begin your keepsake archive" : "Sign in to EVERLETTER"}
        </h1>
        <p className="mt-2 text-sm text-[#5e4b51]">
          {isSignUp
            ? "Save private drafts, schedule letters, and preserve replies in My Memories."
            : "Access your saved drafts, sent keepsakes, and My Memories."}
        </p>
      </div>

      {!isConfigured && (
        <div
          role="status"
          className="mt-6 flex items-start gap-3 rounded-2xl border border-[#c8a26b]/45 bg-[#f6efe6] p-4 text-xs leading-relaxed text-[#5e4b51]"
        >
          <Lock
            className="mt-0.5 h-4 w-4 shrink-0 text-[#a8824c]"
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

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        {isSignUp && (
          <div>
            <label
              htmlFor="auth-display-name"
              className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]"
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
              className="mt-1.5 w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3.5 py-2.5 text-sm text-[#2d1f24] placeholder:text-[#856f76]/70 focus:border-[#9b3b54] focus:outline-none focus:ring-2 focus:ring-[#b8536b]/25"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]"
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
            className="mt-1.5 w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3.5 py-2.5 text-sm text-[#2d1f24] placeholder:text-[#856f76]/70 focus:border-[#9b3b54] focus:outline-none focus:ring-2 focus:ring-[#b8536b]/25"
          />
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#5e4b51]"
          >
            Password
          </label>
          <input
            id="auth-password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="mt-1.5 w-full rounded-xl border border-[#c8a26b]/40 bg-[#fcf8f3] px-3.5 py-2.5 text-sm text-[#2d1f24] placeholder:text-[#856f76]/70 focus:border-[#9b3b54] focus:outline-none focus:ring-2 focus:ring-[#b8536b]/25"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-[#9b3b54] px-6 py-3 text-sm font-semibold text-[#fcf8f3] shadow-sm transition-colors hover:bg-[#7c2b41] disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fcf8f3]"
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
        <span className="text-xs uppercase tracking-[0.18em] text-[#856f76]">
          or
        </span>
        <div className="h-px flex-1 bg-[#c8a26b]/30" />
      </div>

      <button
        type="button"
        onClick={handleGoogleOAuth}
        disabled={loading}
        className="inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-[#c8a26b]/45 bg-[#fcf8f3] px-6 py-3 text-sm font-semibold text-[#2d1f24] transition-colors hover:border-[#9b3b54]/45 hover:bg-[#f7dfe3]/35 disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#b8536b]"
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

      <p className="mt-6 text-center text-xs text-[#5e4b51]">
        {isSignUp ? (
          <>
            Already have an account?{" "}
            <Link
              href="/sign-in"
              className="font-semibold text-[#9b3b54] hover:underline"
            >
              Sign in
            </Link>
          </>
        ) : (
          <>
            New to EVERLETTER?{" "}
            <Link
              href="/sign-up"
              className="font-semibold text-[#9b3b54] hover:underline"
            >
              Create a free account
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
