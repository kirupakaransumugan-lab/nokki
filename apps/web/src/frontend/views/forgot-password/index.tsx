import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft, KeyRound } from "lucide-react";
import { AuthBackground } from "@/frontend/components/auth/auth-showcase";
import { ForgotPasswordForm, ResetPasswordForm } from "@/frontend/components/auth/password-reset-forms";
import { LogoMark } from "@/frontend/components/landing/logo";
import { BRAND } from "@/frontend/lib/brand";

function ResetShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(ellipse_at_top_left,#140b2a_0%,#09060f_55%,#050506_100%)]">
      <AuthBackground />
      <main className="relative z-10 flex min-h-screen items-center justify-center px-4 py-10">
        <div className="w-full max-w-[560px] rounded-[32px] border border-accent/40 bg-[#0d0a16]/80 p-8 text-center shadow-[0_0_60px_rgba(165,125,255,0.15)] backdrop-blur-xl sm:p-12">
          <div className="flex items-center justify-center gap-3">
            <LogoMark className="h-11 w-11" />
            <span className="text-3xl font-semibold">{BRAND.name}</span>
          </div>
          <span className="mx-auto mt-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/15">
            <KeyRound className="h-8 w-8 text-accent" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-3xl font-bold">{title}</h1>
          <p className="mt-2 text-text/80">{subtitle}</p>
          {children}
          <Link href="/login" className="mt-8 inline-flex items-center gap-2 font-semibold text-accent hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to log in
          </Link>
        </div>
      </main>
    </div>
  );
}

export default function ForgotPasswordView() {
  return (
    <ResetShell title="Forgot your password?" subtitle="Enter your email and we'll send you a link to choose a new one.">
      <ForgotPasswordForm />
    </ResetShell>
  );
}

export function ResetPasswordView({ token }: { token: string }) {
  return (
    <ResetShell title="Choose a new password" subtitle="Use at least 8 characters.">
      <ResetPasswordForm token={token} />
    </ResetShell>
  );
}
