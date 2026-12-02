"use client";

import { useState, type ReactNode } from "react";
import { signIn } from "next-auth/react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { GitHubIcon } from "@/frontend/components/landing/icons";

/** Shared building blocks for the login and register forms. */

export const inputBase =
  "h-12 w-full rounded-xl border bg-white/[0.03] pr-12 pl-12 text-[15px] text-text placeholder:text-text-muted transition-colors outline-none focus:border-accent/70 focus:bg-white/[0.05]";

export const primaryButton =
  "flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-b from-[#dccfff] to-[#b9a2ff] text-lg font-semibold text-bg shadow-[0_10px_40px_rgba(185,162,255,0.3)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-70";

export function Field({
  id,
  label,
  icon,
  error,
  aside,
  children,
}: {
  id: string;
  label: string;
  icon: ReactNode;
  error?: string;
  /** Optional element on the right of the label, e.g. "Forgot password?" */
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor={id} className="block text-[15px] font-medium">
          {label}
        </label>
        {aside}
      </div>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-text-muted">{icon}</span>
        {children}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

export function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? "Hide password" : "Show password"}
      className="absolute top-1/2 right-2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-text-muted hover:text-text"
    >
      {shown ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
    </button>
  );
}

export function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.81Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.92l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.29 14.28A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4.01-3.1Z" />
      <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4.01 3.1C6.23 6.88 8.88 4.77 12 4.77Z" />
    </svg>
  );
}

type OAuthMap = { google: boolean; github: boolean };

/** "or continue with" divider + GitHub/Google buttons. Each signs in for real when configured on the server. */
export function SocialButtons({ dividerText, oauth = { google: false, github: false } }: { dividerText: string; oauth?: OAuthMap }) {
  const [notice, setNotice] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState<"google" | "github" | null>(null);

  const start = (id: "google" | "github", label: string) => {
    if (!oauth[id]) {
      setNotice(`${label} sign-in isn't set up on the server yet. Use email for now.`);
      return;
    }
    setRedirecting(id);
    // Full-page redirect to the provider; Auth.js brings the user back to /dashboard.
    void signIn(id, { redirectTo: "/dashboard" });
  };
  const spinner = <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />;

  const providers = [
    { name: "GitHub", icon: redirecting === "github" ? spinner : <GitHubIcon className="h-6 w-6" />, onClick: () => start("github", "GitHub") },
    { name: "Google", icon: redirecting === "google" ? spinner : <GoogleIcon />, onClick: () => start("google", "Google") },
  ];

  return (
    <>
      <div className="my-6 flex items-center gap-4 text-text/80">
        <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
        {dividerText}
        <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        {providers.map((p) => (
          <button
            key={p.name}
            type="button"
            onClick={p.onClick}
            disabled={redirecting !== null}
            className="flex h-14 items-center justify-center gap-3 rounded-2xl border border-white/10 text-[17px] font-semibold transition-colors hover:border-white/25 hover:bg-white/[0.03]"
          >
            {p.icon}
            {p.name}
          </button>
        ))}
      </div>
      {notice && (
        <p role="status" className="mt-3 text-center text-sm text-text-muted">
          {notice}
        </p>
      )}
    </>
  );
}
