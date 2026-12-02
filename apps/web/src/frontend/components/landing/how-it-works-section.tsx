import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  BarChart3,
  CircleAlert,
  CircleCheck,
  Clock,
  Layers,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";
import { BRAND } from "@/frontend/lib/brand";
import { GitHubIcon } from "./icons";

type Step = { title: string; body: string; icon: ReactNode; badge?: ReactNode };

const STEPS: Step[] = [
  {
    title: "Connect Your Tools",
    body: "Link your GitHub account and add your deployment platforms (like Vercel, Netlify, Railway).",
    icon: <GitHubIcon className="h-11 w-11 text-white" />,
    badge: (
      <span className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-accent-2">
        <Plus className="h-4 w-4 text-bg" strokeWidth={3} />
      </span>
    ),
  },
  {
    title: `${BRAND.name} Syncs Your Data`,
    body: "We automatically fetch your repos, deployments, uptime and activity in real time.",
    icon: <Layers className="h-11 w-11 text-accent" />,
  },
  {
    title: "Track & Take Action",
    body: "Monitor project health, manage tasks, get alerts and keep everything on track.",
    icon: <BarChart3 className="h-11 w-11 text-accent" />,
    badge: <span className="absolute -top-1.5 -right-1.5 h-6 w-6 rounded-full bg-accent-2" />,
  },
];

const PERKS = [
  { label: "Set up in minutes", icon: Zap },
  { label: "Real-time sync", icon: RefreshCw },
  { label: "Reliable & secure", icon: ShieldCheck },
  { label: "Built for developers", icon: Users },
];

function StepArrow() {
  return (
    <ArrowRight aria-hidden="true" className="hidden h-8 w-8 shrink-0 self-center text-accent lg:block" />
  );
}

/** Mini dashboard window shown in the "The Result?" panel (decorative). */
function ResultPreview() {
  const rows = [
    { icon: <CircleCheck className="h-5 w-5 fill-success text-bg" />, key: "ok" },
    { icon: <Clock className="h-5 w-5 fill-accent-2 text-bg" />, key: "pending" },
    { icon: <CircleAlert className="h-5 w-5 fill-danger text-bg" />, key: "down" },
  ];
  return (
    <div aria-hidden="true" className="w-full max-w-md rounded-2xl border border-accent/40 bg-white/[0.03] p-3">
      <div className="flex gap-1.5 px-1 pb-2">
        <span className="h-2.5 w-2.5 rounded-full bg-danger" />
        <span className="h-2.5 w-2.5 rounded-full bg-accent-2" />
        <span className="h-2.5 w-2.5 rounded-full bg-text-muted" />
      </div>
      <div className="flex gap-3">
        <div className="flex-1 overflow-hidden rounded-xl bg-white/[0.03]">
          <svg viewBox="0 0 200 100" className="h-28 w-full">
            <defs>
              <linearGradient id="hiw-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d="M0 90 C25 75 40 60 60 70 S95 85 110 65 S145 25 165 30 S190 40 200 35 V100 H0Z" fill="url(#hiw-area)" />
            <path d="M0 90 C25 75 40 60 60 70 S95 85 110 65 S145 25 165 30 S190 40 200 35" fill="none" stroke="#b9a2ff" strokeWidth="2.5" />
            <circle cx="165" cy="30" r="6" fill="#f2d675" />
          </svg>
        </div>
        <ul className="flex w-36 flex-col justify-center gap-2">
          {rows.map((r) => (
            <li key={r.key} className="flex items-center gap-2 rounded-lg bg-white/[0.05] px-2 py-1.5">
              {r.icon}
              <span className="h-1.5 flex-1 rounded-full bg-white/20" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="relative z-10 scroll-mt-24 py-20">
      {/* Decorative spheres for this section */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-32 -left-[300px] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle_at_75%_25%,#a57dff_0%,#6a37e0_45%,#2a1466_100%)] opacity-80" />
        <div className="absolute top-0 -right-[280px] h-[400px] w-[400px] rounded-full bg-[radial-gradient(circle_at_20%_30%,#a57dff_0%,#6a37e0_45%,#2a1466_100%)] opacity-80" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-8">
        <div className="text-center">
          <p className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 text-base">
            <span className="h-3.5 w-3.5 rounded-full bg-accent-2" aria-hidden="true" />
            How It Works
          </p>
          <h2 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            How <span className="text-accent">{BRAND.name}</span> Works
          </h2>
          <p className="mx-auto mt-4 max-w-3xl text-lg text-text/80 sm:text-xl">
            Get your projects, deployments and uptime under control in three simple steps.
          </p>
        </div>

        {/* Steps, with arrows between them on large screens */}
        <ol className="mt-12 flex flex-col gap-5 lg:flex-row lg:items-stretch lg:gap-6">
          {STEPS.map((step, i) => (
            <li key={step.title} className="contents">
              {i > 0 && <StepArrow />}
              <article className="flex-1 rounded-3xl border border-accent/30 bg-linear-to-br from-white/[0.05] to-white/[0.01] p-7 sm:p-8">
                <div className="relative mx-auto flex h-24 w-24 items-center justify-center rounded-3xl border border-white/10 bg-accent/15">
                  {step.icon}
                  {step.badge}
                </div>
                <span className="mt-4 inline-block rounded-full bg-accent px-4 py-1 text-sm font-semibold text-bg">
                  Step {i + 1}
                </span>
                <h3 className="mt-3 text-[26px] leading-tight font-bold">{step.title}</h3>
                <p className="mt-3 text-[17px] leading-relaxed text-text/80">{step.body}</p>
              </article>
            </li>
          ))}
        </ol>

        {/* "The Result?" panel */}
        <div className="mx-auto mt-8 max-w-6xl rounded-3xl border border-accent/25 bg-white/[0.03] px-6 py-8 sm:px-12">
          <div className="flex flex-col items-center gap-8 lg:flex-row">
            <ResultPreview />
            <span className="hidden h-36 w-px bg-white/15 lg:block" aria-hidden="true" />
            <div className="text-center lg:text-left">
              <h3 className="text-3xl font-bold sm:text-4xl">The Result?</h3>
              <p className="mt-3 text-lg leading-relaxed text-text/80 sm:text-xl">
                A clear, real-time view of your entire development workflow, so you can build, ship and stay
                confident.
              </p>
            </div>
          </div>

          <ul className="mt-8 grid grid-cols-2 gap-y-5 lg:grid-cols-4 lg:divide-x lg:divide-white/15">
            {PERKS.map(({ label, icon: Icon }) => (
              <li key={label} className="flex items-center justify-center gap-3 text-lg">
                <Icon className="h-7 w-7 shrink-0 text-accent" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-7">
          <Link
            href="/register"
            className="inline-flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-linear-to-b from-[#dccfff] to-[#b9a2ff] px-14 text-lg font-semibold text-bg shadow-[0_10px_40px_rgba(185,162,255,0.35)] transition hover:brightness-105 sm:w-auto"
          >
            Start Free
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
          <Link
            href="#demo"
            className="inline-flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-accent/70 px-11 text-lg font-semibold transition-colors hover:bg-accent/10 sm:w-auto"
          >
            <Play className="h-5 w-5" aria-hidden="true" />
            Watch How It Works
          </Link>
        </div>
      </div>
    </section>
  );
}
