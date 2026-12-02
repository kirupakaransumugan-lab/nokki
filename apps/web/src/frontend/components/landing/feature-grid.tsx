import { Activity, Rocket, SquareCheckBig } from "lucide-react";
import type { ReactNode } from "react";
import { BRAND } from "@/frontend/lib/brand";

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

type Feature = { title: string; body: string; icon: ReactNode; tile: string };

const FEATURES: Feature[] = [
  {
    title: "GitHub Repos",
    body: "Track commits, PRs, CI and contributions in one place.",
    icon: <GitHubIcon className="h-7 w-7 text-white" />,
    tile: "bg-linear-to-br from-[#9b6bff] to-[#6a37e0]",
  },
  {
    title: "Deployments",
    body: "Monitor deploys from Vercel, Netlify and Railway.",
    icon: <Rocket className="h-7 w-7 text-accent-2" aria-hidden="true" />,
    tile: "bg-accent-2/20",
  },
  {
    title: "Uptime Monitoring",
    body: "Check your live sites, get alerts and view incident history.",
    icon: <Activity className="h-7 w-7 text-accent" aria-hidden="true" />,
    tile: "bg-accent/20",
  },
  {
    title: "Tasks",
    body: "Manage your to-dos and link them to repos, deploys or incidents.",
    icon: <SquareCheckBig className="h-7 w-7 text-accent-2" aria-hidden="true" />,
    tile: "bg-accent-2/25",
  },
];

export function FeatureGrid() {
  return (
    <section id="why" className="relative z-10 mx-auto max-w-7xl px-4 pb-12 sm:px-8">
      <div className="text-center">
        <p className="flex items-center justify-center gap-4 text-[15px] font-semibold tracking-[0.12em] text-accent uppercase">
          <span className="h-px w-10 bg-accent/60" aria-hidden="true" />
          Why {BRAND.name}?
          <span className="h-px w-10 bg-accent/60" aria-hidden="true" />
        </p>
        <h2 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Your Development Control Center</h2>
        <p className="mt-4 text-lg text-text/80 sm:text-xl">
          Everything you need to keep your projects healthy, shipped and on track.
        </p>
      </div>

      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((f) => (
          <article
            key={f.title}
            className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 transition-colors hover:border-accent/30"
          >
            <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${f.tile}`}>{f.icon}</div>
            <h3 className="mt-5 text-2xl font-semibold">{f.title}</h3>
            <p className="mt-2 text-[17px] leading-relaxed text-text/80">{f.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
