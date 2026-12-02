"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Activity, Loader2, Pause, Play, Plus, RefreshCw, Trash2 } from "lucide-react";
import type { MonitorRow, MonitorStatusValue } from "@/backend/services/uptime/types";
import { MonitorForm } from "./monitor-form";

const STATUS: Record<MonitorStatusValue, { label: string; className: string; dot: string }> = {
  up: { label: "Up", className: "bg-success/10 text-success", dot: "bg-success" },
  degraded: { label: "Degraded", className: "bg-accent-2/10 text-accent-2", dot: "bg-accent-2" },
  down: { label: "Down", className: "bg-danger/10 text-danger", dot: "bg-danger" },
  paused: { label: "Paused", className: "bg-info/10 text-info", dot: "bg-info" },
  pending: { label: "Pending", className: "bg-white/10 text-text/80", dot: "bg-text-muted" },
};

const INTERVAL_LABEL: Record<number, string> = { 60: "every 1 min", 300: "every 5 min", 900: "every 15 min" };

function timeAgo(iso: string | null) {
  if (!iso) return "never";
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" });
  if (seconds < 3600) return rtf.format(-Math.round(seconds / 60), "minute");
  if (seconds < 86400) return rtf.format(-Math.round(seconds / 3600), "hour");
  return rtf.format(-Math.round(seconds / 86400), "day");
}

/** Uptime page body: monitor list with actions, plus the create form. Auto-refreshes every 30 s. */
export function MonitorManager({ monitors }: { monitors: MonitorRow[] }) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(monitors.length === 0);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // The scheduler checks in the background; refresh so new results appear without reloading.
  useEffect(() => {
    const timer = setInterval(() => router.refresh(), 30_000);
    return () => clearInterval(timer);
  }, [router]);

  async function act(id: string, action: "check" | "pause" | "resume" | "delete", name: string) {
    if (action === "delete" && !window.confirm(`Delete "${name}" and all its check history?`)) return;
    setBusy(`${id}:${action}`);
    setError(null);
    try {
      const res =
        action === "check"
          ? await fetch(`/api/monitors/${id}/check`, { method: "POST" })
          : action === "delete"
            ? await fetch(`/api/monitors/${id}`, { method: "DELETE" })
            : await fetch(`/api/monitors/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ paused: action === "pause" }),
              });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "That didn't work. Please try again.");
      }
      router.refresh();
    } catch {
      setError("Can't reach the server. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  const iconButton =
    "flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 text-text/85 transition-colors hover:border-white/25 hover:text-white disabled:opacity-50";

  return (
    <div className="space-y-6">
      {!showForm && (
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-linear-to-b from-[#dccfff] to-[#b9a2ff] px-6 font-semibold text-bg"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          New monitor
        </button>
      )}

      {showForm && <MonitorForm onDone={() => setShowForm(false)} />}

      {error && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      {monitors.length === 0 ? (
        !showForm && (
          <p className="rounded-3xl border border-dashed border-white/15 px-6 py-12 text-center text-text/80">
            No monitors yet. Add a URL and we&apos;ll check it on a schedule.
          </p>
        )
      ) : (
        <ul className="space-y-3">
          {monitors.map((m) => {
            const status = STATUS[m.status];
            const isBusy = (a: string) => busy === `${m.id}:${a}`;
            const paused = m.status === "paused";
            return (
              <li key={m.id} className="flex flex-col gap-4 rounded-3xl border border-accent/20 bg-white/[0.03] p-5 lg:flex-row lg:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent/15">
                    <Activity className="h-6 w-6 text-accent" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-3">
                      <Link href={`/uptime/${m.id}`} className="truncate text-lg font-semibold hover:underline">
                        {m.name}
                      </Link>
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-sm font-medium ${status.className}`}>
                        <span className={`h-2 w-2 rounded-full ${status.dot}`} aria-hidden="true" />
                        {status.label}
                      </span>
                      {m.hasOpenIncident && <span className="text-sm text-danger">Incident open</span>}
                    </p>
                    <a href={m.url} target="_blank" rel="noreferrer" className="block truncate text-[15px] text-text-muted hover:underline">
                      {m.method} {m.url}
                    </a>
                    {m.lastError && m.status !== "up" && <p className="mt-1 text-sm text-danger">{m.lastError}</p>}
                  </div>
                </div>

                <dl className="grid grid-cols-3 gap-4 text-[15px] lg:w-[360px]">
                  <div>
                    <dt className="text-text-muted">Response</dt>
                    <dd className="font-medium">{m.lastResponseMs === null ? "—" : `${m.lastResponseMs} ms`}</dd>
                  </div>
                  <div>
                    <dt className="text-text-muted">30-day uptime</dt>
                    <dd className="font-medium">{m.uptime30d === null ? "—" : `${m.uptime30d}%`}</dd>
                  </div>
                  <div>
                    <dt className="text-text-muted">Checked</dt>
                    <dd className="font-medium" title={INTERVAL_LABEL[m.intervalSec]}>
                      {timeAgo(m.lastCheckedAt)}
                    </dd>
                  </div>
                </dl>

                <div className="flex gap-2">
                  <button type="button" aria-label={`Check ${m.name} now`} title="Check now" disabled={!!busy} onClick={() => act(m.id, "check", m.name)} className={iconButton}>
                    {isBusy("check") ? <Loader2 className="h-5 w-5 animate-spin" /> : <RefreshCw className="h-5 w-5" />}
                  </button>
                  <button
                    type="button"
                    aria-label={paused ? `Resume ${m.name}` : `Pause ${m.name}`}
                    title={paused ? "Resume" : "Pause"}
                    disabled={!!busy}
                    onClick={() => act(m.id, paused ? "resume" : "pause", m.name)}
                    className={iconButton}
                  >
                    {paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${m.name}`}
                    title="Delete"
                    disabled={!!busy}
                    onClick={() => act(m.id, "delete", m.name)}
                    className={`${iconButton} hover:border-danger/50 hover:text-danger`}
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
