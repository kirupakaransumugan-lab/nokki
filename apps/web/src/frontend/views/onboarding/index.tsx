import Link from "next/link";
import { Check } from "lucide-react";
import { PageHeader, btn } from "@/frontend/components/ui/ui";

type Props = { steps: { projects: number; integrations: number; monitors: number } };

/** 3-step setup (PRD page list): project → hosting provider (skippable) → first monitor. */
export default function OnboardingView({ steps }: Props) {
  const items = [
    { done: steps.projects > 0, title: "Create your first project", body: "Name it, pick a type and add its GitHub repo URL.", href: "/projects", cta: "Go to Projects" },
    { done: steps.integrations > 0, title: "Connect a hosting provider", body: "Paste a Vercel or Netlify token to see every deploy. You can skip this.", href: "/settings#integrations", cta: "Connect provider", optional: true },
    { done: steps.monitors > 0, title: "Add a URL to monitor", body: "We check it every 1, 5 or 15 minutes and open an incident if it goes down.", href: "/uptime", cta: "Add monitor" },
  ];
  const doneCount = items.filter((i) => i.done).length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Let's set you up" subtitle={`${doneCount} of 3 steps done. Takes about two minutes.`} />
      <div className="h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={3} aria-valuenow={doneCount} aria-label="Setup progress">
        <div className="h-full bg-linear-to-r from-[#6a37e0] to-[#b9a2ff]" style={{ width: `${(doneCount / 3) * 100}%` }} />
      </div>
      <ol className="space-y-4">
        {items.map((s, i) => (
          <li key={s.title} className={`flex flex-wrap items-center gap-5 rounded-3xl border p-6 ${s.done ? "border-success/30 bg-success/[0.04]" : "border-accent/25 bg-white/[0.03]"}`}>
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-semibold ${s.done ? "bg-success text-bg" : "bg-accent/20 text-accent"}`}>
              {s.done ? <Check className="h-6 w-6" aria-label="Done" /> : i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xl font-semibold">{s.title} {s.optional && <span className="text-sm font-normal text-text-muted">(optional)</span>}</p>
              <p className="text-text/80">{s.body}</p>
            </div>
            {!s.done && <Link href={s.href} className={btn.primary}>{s.cta}</Link>}
          </li>
        ))}
      </ol>
      <div className="flex justify-end">
        <Link href="/dashboard" className={btn.secondary}>{doneCount === 3 ? "Go to dashboard" : "Skip for now"}</Link>
      </div>
    </div>
  );
}
