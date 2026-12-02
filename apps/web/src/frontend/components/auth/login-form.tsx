"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { Loader2, Lock, Mail } from "lucide-react";
import { LogoMark } from "@/frontend/components/landing/logo";
import { BRAND } from "@/frontend/lib/brand";
import { Field, PasswordToggle, SocialButtons, inputBase, primaryButton } from "./auth-ui";

/** Turns an Auth.js error code into a message people can act on. */
function describeAuthError(code: string | undefined): string {
  if (code === "rate_limited") return "Too many login attempts. Wait 15 minutes and try again.";
  if (code === "CredentialsSignin") return "Incorrect email or password.";
  // Returned when our signIn callback rejects a Google/GitHub account without a verified email.
  if (code === "AccessDenied") return "That account can't be used here. Its email must be verified by Google or GitHub.";
  if (code === "OAuthSignin" || code === "OAuthCallbackError" || code === "Callback") {
    return "Social sign-in didn't complete. Please try again.";
  }
  if (code === "Configuration") {
    return "Login isn't set up on the server yet. Check AUTH_SECRET and the database settings (details in the terminal).";
  }
  return "We couldn't log you in right now. Please try again.";
}

export function LoginForm({
  defaultEmail = "",
  authError,
  oauth = { google: false, github: false },
}: {
  defaultEmail?: string;
  authError?: string;
  oauth?: { google: boolean; github: boolean };
}) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(authError ? describeAuthError(authError) : null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    if (!email || !password) {
      setError("Enter your email and password.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const result = await signIn("credentials", { email, password, redirect: false });
      if (result?.ok && !result.error) {
        router.replace("/dashboard");
        router.refresh();
        return;
      }
      // `code` carries custom reasons from authorize() (e.g. rate_limited); `error` the Auth.js type.
      setError(describeAuthError(result?.code === "rate_limited" ? "rate_limited" : result?.error));
    } catch {
      setError("Can't reach the server. Check your connection and try again.");
    }
    setSubmitting(false);
  }

  return (
    <>
      <div className="text-center">
        <div className="flex items-center justify-center gap-3">
          <LogoMark className="h-11 w-11" />
          <span className="text-4xl font-semibold tracking-tight">{BRAND.name}</span>
        </div>
        <h2 className="mt-6 text-4xl font-bold tracking-tight sm:text-[42px]">Welcome Back</h2>
        <p className="mt-2 text-lg text-text/80">Log in to your {BRAND.name} account</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">
        {error && (
          <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}

        <Field id="email" label="Email" icon={<Mail className="h-5 w-5" />}>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={defaultEmail}
            placeholder="Enter your email"
            aria-invalid={!!error}
            className={`${inputBase} ${error ? "border-danger/70" : "border-white/10"}`}
          />
        </Field>

        <Field
          id="password"
          label="Password"
          icon={<Lock className="h-5 w-5" />}
          aside={
            <Link href="/forgot-password" className="text-[15px] font-medium text-accent hover:underline">
              Forgot password?
            </Link>
          }
        >
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            autoFocus={!!defaultEmail}
            placeholder="Enter your password"
            aria-invalid={!!error}
            className={`${inputBase} ${error ? "border-danger/70" : "border-white/10"}`}
          />
          <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />
        </Field>

        <button type="submit" disabled={submitting} className={primaryButton}>
          {submitting && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
          {submitting ? "Logging in..." : "Log In"}
        </button>
      </form>

      <SocialButtons dividerText="or continue with" oauth={oauth} />

      <p className="mt-7 text-center text-[17px] text-text/80">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="ml-2 font-semibold text-accent hover:underline">
          Start free
        </Link>
      </p>
    </>
  );
}
