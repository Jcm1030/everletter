"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface ResetPasswordFormProps {
  isConfigured: boolean;
  configMessage?: string;
}

export function ResetPasswordForm({
  isConfigured,
  configMessage,
}: ResetPasswordFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (password.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please check and try again.");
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
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        setError(
          updateError.message ||
            "Your recovery link may have expired. Request a new password reset from Sign In."
        );
        return;
      }

      setNotice("Your password has been updated. Redirecting to My Memories...");
      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="el-card mx-auto w-full max-w-md p-6 sm:p-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9b3b54]">
          Account Recovery
        </p>
        <h1 className="font-display mt-2 text-3xl font-semibold text-[#2d1f24] sm:text-4xl">
          Choose a new password
        </h1>
        <p className="mt-2 text-sm text-[#57444a]">
          Create a new password for your EVERLETTER account.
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
          <span>
            {configMessage ??
              "Supabase environment variables are required to update passwords."}
          </span>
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

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="reset-new-password"
            className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#57444a]"
          >
            New Password
          </label>
          <div className="relative mt-1.5">
            <input
              id="reset-new-password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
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
              className="el-focus-ring absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#57444a] hover:bg-[#f6efe6]"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="mt-1.5 text-xs text-[#6b585f]">
            Must be at least 8 characters long.
          </p>
        </div>

        <div>
          <label
            htmlFor="reset-confirm-password"
            className="block text-xs font-semibold uppercase tracking-[0.16em] text-[#57444a]"
          >
            Confirm New Password
          </label>
          <input
            id="reset-confirm-password"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            className="el-input mt-1.5"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="el-btn-primary w-full px-6 py-3 text-sm shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Updating password..." : "Update password"}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-[#57444a]">
        <Link
          href="/sign-in"
          className="el-focus-ring inline-flex min-h-[44px] items-center rounded px-2 font-semibold text-[#9b3b54] hover:underline"
        >
          Return to sign in
        </Link>
      </p>
    </div>
  );
}
