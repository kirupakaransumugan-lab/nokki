import Link from "next/link";
import { ArrowRight, CircleCheck, Play } from "lucide-react";
import { BRAND } from "@/frontend/lib/brand";

const HIGHLIGHTS = ["GitHub Integration", "Real-time Monitoring", "Developer Focused"];

export function Hero() {
  return (
    <section id="home" className="relative z-10 mx-auto max-w-5xl scroll-mt-24 px-4 pt-12 pb-20 text-center sm:px-8 sm:pt-16">
      <p className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 text-[15px] sm:text-base">
        <span className="h-3.5 w-3.5 rounded-full bg-accent-2" aria-hidden="true" />
        All-in-one Developer Hub
      </p>

      <h1 className="mt-6 text-5xl leading-[1.05] font-bold tracking-tight sm:text-6xl lg:text-7xl">
        Monitor. Deploy. Track.
        <span className="block text-accent">All in One.</span>
      </h1>

      <p className="mx-auto mt-6 max-w-3xl text-lg text-text/80 sm:text-xl">
        {BRAND.name} brings your GitHub repos, deployments, uptime and tasks into a single, beautiful
        dashboard, so you always know the health of what you build.
      </p>

      <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-7">
        <Link
          href="/register"
          className="inline-flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-linear-to-b from-[#dccfff] to-[#b9a2ff] px-11 text-lg font-semibold text-bg shadow-[0_10px_40px_rgba(185,162,255,0.35)] transition hover:brightness-105 sm:w-auto"
        >
          Get Started Free
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Link>
        <Link
          href="#demo"
          className="inline-flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-accent/70 px-11 text-lg font-semibold transition-colors hover:bg-accent/10 sm:w-auto"
        >
          <Play className="h-5 w-5" aria-hidden="true" />
          View Demo
        </Link>
      </div>

      <ul className="mt-9 flex flex-wrap items-center justify-center gap-x-12 gap-y-3 text-text/85">
        {HIGHLIGHTS.map((item) => (
          <li key={item} className="flex items-center gap-2">
            <CircleCheck className="h-5 w-5 text-accent" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Decorative purple spheres on both sides of the hero. */
export function HeroOrbs() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute top-0 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[#5b2bd6]/15 blur-[120px]" />
      <div className="absolute top-[400px] -left-[260px] h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle_at_75%_25%,#a57dff_0%,#6a37e0_45%,#2a1466_100%)] shadow-[0_0_120px_40px_rgba(106,55,224,0.25)]" />
      <div className="absolute top-[110px] -right-[220px] h-[400px] w-[400px] rounded-full bg-[radial-gradient(circle_at_20%_25%,#a57dff_0%,#6a37e0_45%,#2a1466_100%)] shadow-[0_0_120px_40px_rgba(106,55,224,0.25)]" />
    </div>
  );
}
