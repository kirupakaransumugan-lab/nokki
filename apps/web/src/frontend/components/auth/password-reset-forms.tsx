"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { CircleCheck, Loader2, Lock, Mail } from "lucide-react";
import { apiSend } from "@/frontend/lib/format";
import { Field, PasswordToggle, inputBase, primaryButton } from "./auth-ui";

/** Step 1: ask for the email address. */
export function ForgotPasswordForm() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await apiSend<{ message?: string }>("/api/auth/forgot-password", "POST", Object.fromEntries(new FormData(e.currentTarget)));
    setBusy(false);
    if (!res.ok) {
      setError(Object.values(res.fieldErrors)[0] ?? res.error);
      return;
    }
    setDone(res.data.message ?? "Check your inbox.");
  }

  if (done) {
    return (
      <div role="status" className="mt-6 text-center">
        <CircleCheck className="mx-auto h-12 w-12 text-success" aria-hidden="true" />
        <p className="mt-3 text-lg text-text/90">{done}</p>
        <p className="mt-2 text-sm text-text-muted">The link works once and expires in 30 minutes.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="mt-8 space-y-5 text-left">
      {error && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>}
      <Field id="email" label="Email" icon={<Mail className="h-5 w-5" />}>
        <input id="email" name="email" type="email" autoComplete="email" required placeholder="Enter your email" className={`${inputBase} border-white/10`} />
      </Field>
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />} Send reset link
      </button>
    </form>
  );
}

/** Step 2: choose a new password (token from the emailed link). */
export function ResetPasswordForm({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFieldErrors({});
    const res = await apiSend("/api/auth/reset-password", "POST", { token, ...Object.fromEntries(new FormData(e.currentTarget)) });
    setBusy(false);
    if (!res.ok) {
      setFieldErrors(res.fieldErrors);
      setError(res.error);
      return;
    }
    setDone(true);
  }

  if (!token) return <p role="alert" className="mt-6 text-danger">This reset link is missing its token. Request a new one.</p>;

  if (done) {
    return (
      <div role="status" className="mt-6 text-center">
        <CircleCheck className="mx-auto h-12 w-12 text-success" aria-hidden="true" />
        <p className="mt-3 text-lg">Your password has been changed.</p>
        <Link href="/login" className="mt-6 inline-flex h-12 items-center rounded-xl bg-linear-to-b from-[#dccfff] to-[#b9a2ff] px-8 font-semibold text-bg">
          Log in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="mt-8 space-y-5 text-left">
      {error && <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>}
      <Field id="password" label="New password" icon={<Lock className="h-5 w-5" />} error={fieldErrors.password}>
        <input id="password" name="password" type={show ? "text" : "password"} autoComplete="new-password" required className={`${inputBase} border-white/10`} />
        <PasswordToggle shown={show} onToggle={() => setShow((v) => !v)} />
      </Field>
      <Field id="confirmPassword" label="Confirm new password" icon={<Lock className="h-5 w-5" />} error={fieldErrors.confirmPassword}>
        <input id="confirmPassword" name="confirmPassword" type={show ? "text" : "password"} autoComplete="new-password" required className={`${inputBase} border-white/10`} />
      </Field>
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />} Set new password
      </button>
    </form>
  );
}
