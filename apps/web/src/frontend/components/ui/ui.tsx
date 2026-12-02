import Link from "next/link";
import type { ReactNode } from "react";

/** Shared building blocks for app pages (PRD section 9 components). */

export const btn = {
  primary:
    "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-linear-to-b from-[#dccfff] to-[#b9a2ff] px-6 font-semibold text-bg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60",
  secondary:
    "inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/15 px-5 transition-colors hover:border-white/30 disabled:opacity-60",
  danger:
    "inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-danger/50 px-5 text-danger transition-colors hover:bg-danger/10 disabled:opacity-60",
  icon: "flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 text-text/85 transition-colors hover:border-white/25 hover:text-white disabled:opacity-50",
};

export const inputClass =
  "h-12 w-full rounded-xl border border-white/10 bg-white/[0.03] px-4 text-[15px] placeholder:text-text-muted outline-none focus:border-accent/70";

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-4xl font-bold tracking-tight sm:text-[42px]">{title}</h1>
        {subtitle && <p className="mt-1 text-lg text-text/80 sm:text-xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function Card({ title, action, children, className = "", id }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`scroll-mt-24 rounded-3xl border border-accent/20 bg-white/[0.03] p-6 ${className}`}>
      {(title || action) && (
        <div className="mb-5 flex items-center justify-between gap-4">
          {title && <h2 className="text-[22px] font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-dashed border-white/15 px-6 py-12 text-center">
      <p className="text-xl font-medium">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-xl text-text/80">{children}</div>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

export function StatTile({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="rounded-3xl border border-accent/20 bg-white/[0.03] p-5">
      <p className="text-[15px] text-text/80">{label}</p>
      <p className="mt-1 text-3xl font-semibold">{value}</p>
      {hint && <p className="mt-1 text-sm text-text-muted">{hint}</p>}
    </div>
  );
}

/** URL-driven pill tabs (status filters etc.). */
export function PillTabs({ items, active }: { items: { key: string; label: string; href: string; count?: number }[]; active: string }) {
  return (
    <nav aria-label="Filter" className="inline-flex flex-wrap gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
      {items.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`flex h-11 items-center gap-2 rounded-full px-5 transition-colors ${on ? "bg-white font-medium text-bg" : "text-text/85 hover:text-white"}`}
          >
            {t.label}
            {t.count !== undefined && <span className={`rounded-full px-2 py-0.5 text-sm ${on ? "bg-accent/40" : "bg-white/10"}`}>{t.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

// ---------------------------------------------------------------- status chips

const STATUS_STYLES: Record<string, { label: string; chip: string; dot: string }> = {
  up: { label: "Up", chip: "bg-success/10 text-success", dot: "bg-success" },
  operational: { label: "Operational", chip: "bg-success/10 text-success", dot: "bg-success" },
  ready: { label: "Ready", chip: "bg-success/10 text-success", dot: "bg-success" },
  resolved: { label: "Resolved", chip: "bg-success/10 text-success", dot: "bg-success" },
  degraded: { label: "Degraded", chip: "bg-accent-2/10 text-accent-2", dot: "bg-accent-2" },
  down: { label: "Down", chip: "bg-danger/10 text-danger", dot: "bg-danger" },
  outage: { label: "Outage", chip: "bg-danger/10 text-danger", dot: "bg-danger" },
  error: { label: "Failed", chip: "bg-danger/10 text-danger", dot: "bg-danger" },
  open: { label: "Open", chip: "bg-danger/10 text-danger", dot: "bg-danger" },
  canceled: { label: "Canceled", chip: "bg-white/10 text-text/80", dot: "bg-text-muted" },
  building: { label: "Building", chip: "bg-info/10 text-info", dot: "bg-info" },
  queued: { label: "Queued", chip: "bg-info/10 text-info", dot: "bg-info" },
  paused: { label: "Paused", chip: "bg-info/10 text-info", dot: "bg-info" },
  pending: { label: "Pending", chip: "bg-white/10 text-text/80", dot: "bg-text-muted" },
  unknown: { label: "Unknown", chip: "bg-white/10 text-text/80", dot: "bg-text-muted" },
};

/** Status is never shown by colour alone: dot + text label (PRD accessibility rule). */
export function StatusChip({ status, label }: { status: string; label?: string }) {
  const s = STATUS_STYLES[status] ?? STATUS_STYLES.unknown!;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-medium whitespace-nowrap ${s.chip}`}>
      <span className={`h-2 w-2 rounded-full ${s.dot}`} aria-hidden="true" />
      {label ?? s.label}
    </span>
  );
}
