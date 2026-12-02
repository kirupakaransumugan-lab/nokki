import { BarChart3, Bell, Rocket } from "lucide-react";
import { Logo } from "@/frontend/components/landing/logo";
import { BRAND } from "@/frontend/lib/brand";

const POINTS = [
  { title: "Set up in minutes", body: "Connect your tools and get started fast.", icon: Rocket, color: "text-accent-2" },
  { title: "Track everything", body: "Repos, deployments, uptime and tasks.", icon: BarChart3, color: "text-accent" },
  { title: "Stay in control", body: "Get real-time alerts and never miss an issue.", icon: Bell, color: "text-accent" },
];

/** Left-hand marketing panel on the auth pages (hidden on small screens). */
export function AuthShowcase() {
  return (
    <section className="relative z-10 hidden max-w-xl flex-col justify-center lg:flex">
      <Logo />
      <h1 className="mt-14 text-6xl leading-[1.08] font-bold tracking-tight">
        Create Your
        <br />
        {BRAND.name} <span className="text-accent">Account</span>
      </h1>
      <p className="mt-6 text-2xl leading-relaxed text-text/80">
        Get started for free and bring your projects, deployments and monitoring into one place.
      </p>

      <ul className="mt-12 space-y-7">
        {POINTS.map(({ title, body, icon: Icon, color }) => (
          <li key={title} className="flex items-center gap-6">
            <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-accent/10">
              <Icon className={`h-9 w-9 ${color}`} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-2xl font-semibold">{title}</span>
              <span className="mt-1 block text-lg text-text/80">{body}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Decorative purple shapes behind the auth pages. */
export function AuthBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-[260px] -left-[200px] h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle_at_70%_70%,#a57dff_0%,#6a37e0_45%,#2a1466_100%)] opacity-90" />
      <div className="absolute -bottom-[300px] -left-[160px] h-[520px] w-[620px] rounded-full bg-[radial-gradient(circle_at_40%_20%,#a57dff_0%,#6a37e0_45%,#2a1466_100%)] shadow-[0_0_140px_40px_rgba(106,55,224,0.25)]" />
      <div className="absolute right-0 bottom-0 h-[500px] w-[700px] rounded-full bg-[#5b2bd6]/10 blur-[120px]" />
    </div>
  );
}
