import Link from "next/link";
import { Check, Crown } from "lucide-react";

const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    blurb: "Everything a solo developer needs to watch their projects.",
    features: ["Up to 20 uptime monitors", "5 and 15 minute checks", "Projects, tasks and incidents", "Vercel and Netlify deploys", "1 public status page", "Discord, Telegram and email alerts"],
    cta: "Start free",
    href: "/register",
    highlight: false,
  },
  {
    name: "Pro",
    price: "Coming soon",
    period: "",
    blurb: "For freelancers and teams with client sites to look after.",
    features: ["Everything in Free", "1-minute checks", "Unlimited status pages", "Longer history (1 year)", "Multi-region checks", "AI incident summaries"],
    cta: "Join with Free",
    href: "/register",
    highlight: true,
  },
];

/** #pricing on the one-page intro site. PRD open question: Pro plan is not decided yet, so it's marked "coming soon". */
export function PricingSection() {
  return (
    <section id="pricing" className="relative z-10 scroll-mt-24 py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-8">
        <div className="text-center">
          <p className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.03] px-5 py-2.5 text-base">
            <span className="h-3.5 w-3.5 rounded-full bg-accent-2" aria-hidden="true" />
            Pricing
          </p>
          <h2 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Simple, <span className="text-accent">honest</span> pricing
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-text/80 sm:text-xl">Start free. No credit card, no trial timer.</p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {PLANS.map((p) => (
            <article
              key={p.name}
              className={`flex flex-col rounded-3xl border p-8 ${p.highlight ? "border-accent/60 bg-linear-to-br from-[#2a1d4d]/70 to-[#160f2b]/70 shadow-[0_0_60px_rgba(165,125,255,0.15)]" : "border-accent/25 bg-white/[0.03]"}`}
            >
              <h3 className="flex items-center gap-2 text-2xl font-semibold">
                {p.highlight && <Crown className="h-6 w-6 fill-accent-2 text-accent-2" aria-hidden="true" />}
                {p.name}
              </h3>
              <p className="mt-4 text-4xl font-bold">
                {p.price} {p.period && <span className="text-lg font-normal text-text/70">/ {p.period}</span>}
              </p>
              <p className="mt-3 text-text/80">{p.blurb}</p>
              <ul className="mt-6 flex-1 space-y-3">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-3">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href={p.href}
                className={`mt-8 inline-flex h-13 items-center justify-center rounded-2xl py-3.5 text-lg font-semibold ${p.highlight ? "border border-accent/70 hover:bg-accent/10" : "bg-linear-to-b from-[#dccfff] to-[#b9a2ff] text-bg"}`}
              >
                {p.cta}
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
