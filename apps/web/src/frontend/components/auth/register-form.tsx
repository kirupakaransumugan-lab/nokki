"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { CircleCheck, Loader2, Lock, Mail, User } from "lucide-react";
import { LogoMark } from "@/frontend/components/landing/logo";
import { BRAND } from "@/frontend/lib/brand";
import { Field, PasswordToggle, SocialButtons, inputBase, primaryButton } from "./auth-ui";

type FieldErrors = Partial<Record<"name" | "email" | "password" | "confirmPassword" | "acceptTerms", string>>;

export function RegisterForm({ oauth = { google: false, github: false } }: { oauth?: { google: boolean; github: boolean } }) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
      confirmPassword: String(form.get("confirmPassword") ?? ""),
      acceptTerms: form.get("acceptTerms") === "on",
    };

    setSubmitting(true);
    setFieldErrors({});
    setFormError(null);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setCreatedEmail(data.user?.email ?? payload.email);
        return;
      }
      setFieldErrors(data.fieldErrors ?? {});
      setFormError(data.error ?? "Something went wrong. Please try again.");
    } catch {
      setFormError("Can't reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const describedBy = (field: keyof FieldErrors) => (fieldErrors[field] ? `${field}-error` : undefined);
  const borderFor = (field: keyof FieldErrors) => (fieldErrors[field] ? "border-danger/70" : "border-white/10");

  if (createdEmail) {
    return (
      <div className="py-10 text-center" role="status">
        <CircleCheck className="mx-auto h-16 w-16 text-success" aria-hidden="true" />
        <h2 className="mt-5 text-3xl font-bold">Account created</h2>
        <p className="mt-3 text-lg text-text/80">
          Welcome to {BRAND.name}! Your account for <span className="text-text">{createdEmail}</span> is ready.
        </p>
        <Link
          href={`/login?email=${encodeURIComponent(createdEmail)}`}
          className="mt-8 inline-flex h-12 items-center rounded-xl bg-linear-to-b from-[#dccfff] to-[#b9a2ff] px-8 font-semibold text-bg"
        >
          Continue to log in
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="text-center">
        <div className="flex items-center justify-center gap-3">
          <LogoMark className="h-11 w-11" />
          <span className="text-4xl font-semibold tracking-tight">{BRAND.name}</span>
        </div>
        <h2 className="mt-5 text-4xl font-bold tracking-tight sm:text-[42px]">Create an Account</h2>
        <p className="mt-2 text-lg text-text/80">Start your development control center today.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
        {formError && (
          <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
            {formError}
          </p>
        )}

        <Field id="name" label="Full Name" icon={<User className="h-5 w-5" />} error={fieldErrors.name}>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            placeholder="Enter your full name"
            aria-invalid={!!fieldErrors.name}
            aria-describedby={describedBy("name")}
            className={`${inputBase} ${borderFor("name")}`}
          />
        </Field>

        <Field id="email" label="Email" icon={<Mail className="h-5 w-5" />} error={fieldErrors.email}>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="Enter your email"
            aria-invalid={!!fieldErrors.email}
            aria-describedby={describedBy("email")}
            className={`${inputBase} ${borderFor("email")}`}
          />
        </Field>

        <Field id="password" label="Password" icon={<Lock className="h-5 w-5" />} error={fieldErrors.password}>
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            placeholder="Create a password"
            aria-invalid={!!fieldErrors.password}
            aria-describedby={describedBy("password")}
            className={`${inputBase} ${borderFor("password")}`}
          />
          <PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />
        </Field>

        <Field
          id="confirmPassword"
          label="Confirm Password"
          icon={<Lock className="h-5 w-5" />}
          error={fieldErrors.confirmPassword}
        >
          <input
            id="confirmPassword"
            name="confirmPassword"
            type={showConfirm ? "text" : "password"}
            autoComplete="new-password"
            required
            placeholder="Confirm your password"
            aria-invalid={!!fieldErrors.confirmPassword}
            aria-describedby={describedBy("confirmPassword")}
            className={`${inputBase} ${borderFor("confirmPassword")}`}
          />
          <PasswordToggle shown={showConfirm} onToggle={() => setShowConfirm((v) => !v)} />
        </Field>

        <div>
          <label className="flex cursor-pointer items-center gap-3 text-[15px]">
            <input
              type="checkbox"
              name="acceptTerms"
              defaultChecked
              aria-invalid={!!fieldErrors.acceptTerms}
              aria-describedby={describedBy("acceptTerms")}
              className="h-5 w-5 shrink-0 cursor-pointer rounded accent-[#b9a2ff]"
            />
            <span>
              I agree to the{" "}
              <Link href="/terms" className="font-medium text-accent hover:underline">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="font-medium text-accent hover:underline">
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {fieldErrors.acceptTerms && (
            <p id="acceptTerms-error" className="mt-1.5 text-sm text-danger">
              {fieldErrors.acceptTerms}
            </p>
          )}
        </div>

        <button type="submit" disabled={submitting} className={primaryButton}>
          {submitting && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
          {submitting ? "Creating account..." : "Create Account"}
        </button>
      </form>

      <SocialButtons dividerText="or sign up with" oauth={oauth} />

      <p className="mt-7 text-center text-[17px] text-text/80">
        Already have an account?{" "}
        <Link href="/login" className="ml-2 font-semibold text-accent hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}
