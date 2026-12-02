import Link from "next/link";
import type { ReactNode } from "react";
import { Activity, ArrowRight, BarChart3, Bell, CircleCheck, GitBranch, Layers, Rocket, SquareCheckBig } from "lucide-react";
import { GitHubIcon } from "./icons";

/* ---------- Small illustrations on the right of each card (decorative) ---------- */

function MiniPanel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`w-36 shrink-0 rounded-2xl border border-white/10 bg-white/[0.03] p-3 ${className}`}
    >
      {children}
    </div>
  );
}

function BranchesVisual() {
  const branches = [
    { name: "main", dot: "bg-success" },
    { name: "feat/ui", dot: "bg-accent-2" },
    { name: "fix/api", dot: "bg-accent/70" },
  ];
  return (
    <MiniPanel>
      <GitHubIcon className="h-6 w-6" />
      <ul className="mt-2 space-y-1">
        {branches.map((b) => (
          <li key={b.name} className="flex items-center justify-between rounded-lg px-1.5 py-1.5 text-sm odd:bg-white/[0.03]">
            <span className="flex items-center gap-1.5 text-text/85">
              <GitBranch className="h-3.5 w-3.5 text-text-muted" />
              {b.name}
            </span>
            <span className={`h-2 w-2 rounded-full ${b.dot}`} />
          </li>
        ))}
      </ul>
    </MiniPanel>
  );
}

function ProvidersVisual() {
  return (
    <MiniPanel className="space-y-3">
      {/* Vercel-style triangle, Netlify-style diamond, Railway-style circle: generic shapes */}
      {[
        <svg key="v" viewBox="0 0 24 24" className="h-5 w-5 fill-white">
          <path d="M12 3 22 20H2z" />
        </svg>,
        <svg key="n" viewBox="0 0 24 24" className="h-5 w-5 fill-[#32c8c8]">
          <path d="M12 2 22 12 12 22 2 12z" />
        </svg>,
        <svg key="r" viewBox="0 0 24 24" className="h-5 w-5">
          <circle cx="12" cy="12" r="10" className="fill-accent" />
          <path d="M4 10h16M3 13h18M5 16h14" className="stroke-bg" strokeWidth="1.5" />
        </svg>,
      ].map((logo, i) => (
        <div key={i} className="flex items-center justify-between">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/60">{logo}</span>
          <CircleCheck className="h-5 w-5 fill-success text-bg" />
        </div>
      ))}
    </MiniPanel>
  );
}

function UptimeVisual() {
  const bars = [40, 25, 70, 45, 60, 80];
  return (
    <MiniPanel>
      <p className="flex items-center gap-2 text-xl font-medium">
        <span className="h-3 w-3 rounded-full bg-success" />
        99.95%
      </p>
      <div className="mt-4 flex h-12 items-end gap-2">
        {bars.map((h, i) => (
          <span key={i} className="w-2.5 rounded-full bg-linear-to-t from-[#6a37e0] to-[#b9a2ff]" style={{ height: `${h}%` }} />
        ))}
      </div>
    </MiniPanel>
  );
}

function ChecklistVisual() {
  return (
    <MiniPanel className="space-y-3 py-4">
      {[true, false, false].map((done, i) => (
        <div key={i} className="flex items-center gap-3">
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-md border ${done ? "border-accent bg-accent/80" : "border-white/20"}`}
          >
            {done && (
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-bg" strokeWidth="3">
                <path d="m5 12 5 5L20 7" />
              </svg>
            )}
          </span>
          <span className="h-1.5 flex-1 rounded-full bg-white/15" />
        </div>
      ))}
    </MiniPanel>
  );
}

function ChartVisual() {
  return (
    <MiniPanel className="w-40 overflow-hidden p-0">
      <svg viewBox="0 0 160 110" className="h-28 w-full">
        <defs>
          <linearGradient id="feat-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 95 C20 70 35 70 50 80 S80 55 95 45 S115 30 125 40 S145 35 160 15 V110 H0Z" fill="url(#feat-area)" />
        <path d="M0 95 C20 70 35 70 50 80 S80 55 95 45 S115 30 125 40 S145 35 160 15" fill="none" stroke="#b9a2ff" strokeWidth="2.5" />
        <circle cx="113" cy="33" r="6" fill="#f2d675" />
      </svg>
    </MiniPanel>
  );
}

function AlertsVisual() {
  return (
    <MiniPanel className="space-y-4 py-4">
      {["bg-danger", "bg-accent-2", "bg-success"].map((dot) => (
        <div key={dot} className="flex items-center gap-3">
          <span className={`h-3 w-3 shrink-0 rounded-full ${dot}`} />
          <span className="flex-1 space-y-1.5">
            <span className="block h-1.5 rounded-full bg-white/20" />
            <span className="block h-1.5 w-2/3 rounded-full bg-white/10" />
          </span>
        </div>
      ))}
    </MiniPanel>
  );
}

/* ---------- Cards ---------- */

type Feature = { title: string; body: string; icon: ReactNode; tile: string; visual: ReactNode };

const FEATURES: Feature[] = [
  {
    title: "GitHub Integration",
    body: "Connect your repositories and see commits, pull requests and activity in one place.",
    icon: <GitHubIcon className="h-7 w-7 text-white" />,
    tile: "bg-linear-to-br from-[#9b6bff] to-[#6a37e0]",
    visual: <BranchesVisual />,
  },
  {
    title: "Deployments",
    body: "Track your deployments from Vercel, Netlify, Railway and more.",
    icon: <Rocket className="h-7 w-7 text-accent-2" aria-hidden="true" />,
    tile: "bg-accent-2/20",
    visual: <ProvidersVisual />,
  },
  {
    title: "Uptime Monitoring",
    body: "Keep an eye on your live projects with real-time uptime checks and alerts.",
    icon: <Activity className="h-7 w-7 text-accent" aria-hidden="true" />,
    tile: "bg-accent/20",
    visual: <UptimeVisual />,
  },
  {
    title: "Tasks & To-Dos",
    body: "Create, assign and track tasks for your projects and deployments.",
    icon: <SquareCheckBig className="h-7 w-7 text-accent-2" aria-hidden="true" />,
    tile: "bg-accent-2/25",
    visual: <ChecklistVisual />,
  },
  {
    title: "Analytics",
    body: "Understand your project health with clear and simple insights.",
    icon: <BarChart3 className="h-7 w-7 text-accent" aria-hidden="true" />,
    tile: "bg-accent/20",
    visual: <ChartVisual />,
  },
  {
    title: "Smart Alerts",
    body: "Get notified instantly when something needs your attention.",
    icon: <Bell className="h-7 w-7 text-accent" aria-hidden="true" />,
    tile: "bg-accent/20",
    visual: <AlertsVisual />,
  },
];

const STEPS = ["Connect", "Monitor", "Track", "Get Notified"];

export function FeaturesSection() {
  return (
    <section id="features" className="relative z-10 scroll-mt-24 py-20">
      {/* Decorative spheres for this section */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-40 -left-[300px] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle_at_75%_25%,#a57dff_0%,#6a37e0_45%,#2a1466_100%)] opacity-80" />
        <div className="absolute -top-10 -right-[260px] h-[400px] w-[400px] rounded-full bg-[radial-gradient(circle_at_20%_30%,#a57dff_0%,#6a37e0_45%,#2a1466_100%)] opacity-80" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-8">
        <div className="text-center">
          <p className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 text-base">
            <span className="h-3.5 w-3.5 rounded-full bg-accent-2" aria-hidden="true" />
            Features
          </p>
          <h2 className="mx-auto mt-6 max-w-4xl text-4xl leading-[1.1] font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Everything You Need to Manage <span className="text-accent">Your Projects</span>
          </h2>
          <p className="mx-auto mt-5 max-w-3xl text-lg text-text/80 sm:text-xl">
            A complete toolkit to monitor, deploy, track and keep your development workflow in control.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <article
              key={f.title}
              className="flex items-center gap-4 rounded-3xl border border-accent/25 bg-linear-to-br from-white/[0.05] to-white/[0.01] p-6 transition-colors hover:border-accent/50"
            >
              <div className="min-w-0 flex-1">
                <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${f.tile}`}>{f.icon}</div>
                <h3 className="mt-4 text-2xl font-semibold">{f.title}</h3>
                <p className="mt-2 text-[17px] leading-relaxed text-text/80">{f.body}</p>
              </div>
              <div className="hidden sm:block">{f.visual}</div>
            </article>
          ))}
        </div>

        {/* Bottom call-to-action banner */}
        <div className="mt-10 flex flex-col gap-6 rounded-3xl border border-accent/25 bg-white/[0.03] px-6 py-6 sm:px-10 lg:flex-row lg:items-center">
          <div className="flex items-center gap-6 lg:border-r lg:border-white/10 lg:pr-12">
            <Layers className="h-11 w-11 shrink-0 text-accent" aria-hidden="true" />
            <p className="text-2xl leading-tight font-bold sm:text-[28px]">
              All Your Development Tools.
              <span className="block text-accent">In One Place.</span>
            </p>
          </div>
          <ul className="flex flex-1 flex-wrap gap-x-8 gap-y-3 text-lg">
            {STEPS.map((step) => (
              <li key={step} className="flex items-center gap-2">
                <CircleCheck className="h-5 w-5 text-accent" aria-hidden="true" />
                {step}
              </li>
            ))}
          </ul>
          <Link
            href="/register"
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-linear-to-b from-[#dccfff] to-[#b9a2ff] px-7 font-semibold text-bg shadow-[0_8px_30px_rgba(185,162,255,0.3)] transition hover:brightness-105"
          >
            Start Free
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
