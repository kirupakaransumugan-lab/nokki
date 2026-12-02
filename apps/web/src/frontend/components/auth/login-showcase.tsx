import { Check, Rocket } from "lucide-react";
import { Logo } from "@/frontend/components/landing/logo";
import { GitHubIcon } from "@/frontend/components/landing/icons";

const glassTile =
  "absolute flex items-center justify-center rounded-2xl border border-accent/40 bg-[#1c1433]/90 shadow-[0_10px_40px_rgba(106,55,224,0.35)] backdrop-blur";

/** Floating dashboard illustration (decorative). */
function WorkspaceIllustration() {
  return (
    <div aria-hidden="true" className="relative mt-14 h-72 w-[520px] max-w-full">
      {/* Main window */}
      <div className="absolute top-8 left-24 h-60 w-80 -rotate-2 rounded-3xl border border-accent/40 bg-linear-to-br from-[#2a1d4d]/90 to-[#160f2b]/90 p-5 shadow-[0_20px_60px_rgba(106,55,224,0.35)]">
        <div className="flex gap-2">
          <span className="h-3.5 w-3.5 rounded-md bg-accent-2" />
          <span className="h-3.5 w-3.5 rounded-md bg-white/20" />
          <span className="h-3.5 w-3.5 rounded-md bg-white/20" />
        </div>
        <div className="mt-4 overflow-hidden rounded-2xl bg-white/[0.04]">
          <svg viewBox="0 0 240 130" className="h-40 w-full">
            <defs>
              <linearGradient id="login-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M0 120 C30 85 50 80 75 95 S120 105 140 80 S175 40 195 45 S225 60 240 55 V130 H0Z" fill="url(#login-area)" />
            <path d="M0 120 C30 85 50 80 75 95 S120 105 140 80 S175 40 195 45 S225 60 240 55" fill="none" stroke="#b9a2ff" strokeWidth="3" />
            <circle cx="195" cy="45" r="7" fill="#f2d675" />
          </svg>
        </div>
      </div>

      <div className={`${glassTile} top-28 left-0 h-24 w-24`}>
        <GitHubIcon className="h-12 w-12 text-white" />
      </div>
      <div className={`${glassTile} top-0 right-16 h-24 w-24 rotate-3`}>
        <Rocket className="h-11 w-11 fill-accent-2 text-accent-2" />
      </div>
      <div className={`${glassTile} top-32 right-4 h-24 w-24 -rotate-3`}>
        <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent">
          <Check className="h-7 w-7 text-bg" strokeWidth={3} />
        </span>
      </div>
    </div>
  );
}

/** Left-hand panel on the login page (hidden on small screens). */
export function LoginShowcase() {
  return (
    <section className="relative z-10 hidden max-w-xl flex-col justify-center lg:flex">
      <Logo />
      <h1 className="mt-16 text-[54px] leading-[1.12] font-bold tracking-tight">
        Your Development Workspace, <span className="text-accent">in Control.</span>
      </h1>
      <p className="mt-6 text-2xl leading-relaxed text-text/80">
        Monitor deployments, uptime, tasks and more, all in one place.
      </p>
      <WorkspaceIllustration />
    </section>
  );
}
