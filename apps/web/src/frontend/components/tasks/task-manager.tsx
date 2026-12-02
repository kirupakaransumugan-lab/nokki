"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, CalendarDays, Check, ExternalLink, GripVertical, Loader2, Plus, Trash2 } from "lucide-react";
import type { TaskRow } from "@/backend/services/tasks/tasks";
import { btn, inputClass } from "@/frontend/components/ui/ui";
import { apiSend } from "@/frontend/lib/format";

const PRIORITY = {
  high: { label: "High", className: "bg-danger/10 text-danger" },
  medium: { label: "Medium", className: "bg-accent-2/10 text-accent-2" },
  low: { label: "Low", className: "bg-white/10 text-text/80" },
} as const;

function dueLabel(due: string | null, done: boolean) {
  if (!due) return null;
  const today = new Date().toISOString().slice(0, 10);
  const overdue = !done && due < today;
  return { text: due === today ? "Today" : new Date(`${due}T00:00:00Z`).toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" }), overdue };
}

/** Quick add + task list with complete / priority / delete (PRD F-08). */
export function TaskManager({ tasks, incidents }: { tasks: TaskRow[]; incidents: { id: string; label: string }[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showMore, setShowMore] = useState(false);
  const [items, setItems] = useState(tasks);
  const [dragId, setDragId] = useState<string | null>(null);

  // Server data wins after every refresh.
  useEffect(() => setItems(tasks), [tasks]);

  /** Persists the current order of open tasks (done tasks always sit below them). */
  async function saveOrder(list: TaskRow[]) {
    const res = await apiSend("/api/tasks/reorder", "POST", { ids: list.filter((t) => !t.isDone).map((t) => t.id) });
    if (!res.ok) setError(res.error);
    router.refresh();
  }

  function moveTo(list: TaskRow[], fromId: string, toId: string) {
    const from = list.findIndex((t) => t.id === fromId);
    const to = list.findIndex((t) => t.id === toId);
    if (from < 0 || to < 0 || from === to || list[to]!.isDone) return list;
    const next = [...list];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved!);
    return next;
  }

  function step(id: string, dir: -1 | 1) {
    const i = items.findIndex((t) => t.id === id);
    const neighbour = items[i + dir];
    if (!neighbour || neighbour.isDone) return;
    const next = moveTo(items, id, neighbour.id);
    setItems(next);
    void saveOrder(next);
  }

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setAdding(true);
    setError(null);
    const res = await apiSend("/api/tasks", "POST", Object.fromEntries(new FormData(form)));
    setAdding(false);
    if (!res.ok) {
      setError(Object.values(res.fieldErrors)[0] ?? res.error);
      return;
    }
    form.reset();
    router.refresh();
  }

  async function update(id: string, body: object) {
    setBusyId(id);
    const res = await apiSend(`/api/tasks/${id}`, "PATCH", body);
    setBusyId(null);
    if (!res.ok) setError(res.error);
    router.refresh();
  }

  async function remove(t: TaskRow) {
    if (!window.confirm(`Delete "${t.title}"?`)) return;
    setBusyId(t.id);
    const res = await apiSend(`/api/tasks/${t.id}`, "DELETE");
    setBusyId(null);
    if (!res.ok) setError(res.error);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <form onSubmit={add} className="rounded-3xl border border-accent/25 bg-white/[0.03] p-4">
        <div className="flex flex-col gap-3 md:flex-row">
          <label className="sr-only" htmlFor="task-title">New task</label>
          <input id="task-title" name="title" required maxLength={250} placeholder="Add a task, e.g. Fix login redirect" className={`${inputClass} flex-1`} />
          <select name="priority" defaultValue="medium" aria-label="Priority" className={`${inputClass} md:w-36`}>
            <option value="high" className="bg-surface">High</option>
            <option value="medium" className="bg-surface">Medium</option>
            <option value="low" className="bg-surface">Low</option>
          </select>
          <input name="dueDate" type="date" aria-label="Due date" className={`${inputClass} md:w-44`} />
          <button type="submit" disabled={adding} className={btn.primary}>
            {adding ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Plus className="h-5 w-5" aria-hidden="true" />}
            Add
          </button>
        </div>
        <button type="button" onClick={() => setShowMore((v) => !v)} className="mt-3 text-sm text-accent hover:underline" aria-expanded={showMore}>
          {showMore ? "Fewer options" : "More options (notes, link to incident, GitHub issue)"}
        </button>
        {showMore && (
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <input name="notes" placeholder="Notes" maxLength={2000} className={inputClass} aria-label="Notes" />
            <select name="incidentId" defaultValue="" className={inputClass} aria-label="Link to incident">
              <option value="" className="bg-surface">No linked incident</option>
              {incidents.map((i) => (
                <option key={i.id} value={i.id} className="bg-surface">{i.label}</option>
              ))}
            </select>
            <input name="githubIssueUrl" type="url" placeholder="https://github.com/you/repo/issues/1" className={inputClass} aria-label="GitHub issue URL" />
          </div>
        )}
      </form>

      {error && (
        <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      <ul className="space-y-2">
        {items.map((t, index) => {
          const due = dueLabel(t.dueDate, t.isDone);
          const canMove = !t.isDone;
          return (
            <li
              key={t.id}
              draggable={canMove}
              onDragStart={() => setDragId(t.id)}
              onDragOver={(e) => {
                if (!dragId || t.isDone) return;
                e.preventDefault();
                setItems((list) => moveTo(list, dragId, t.id));
              }}
              onDragEnd={() => {
                if (dragId) void saveOrder(items);
                setDragId(null);
              }}
              className={`flex flex-wrap items-center gap-4 rounded-2xl border bg-white/[0.02] px-4 py-3 ${
                dragId === t.id ? "border-accent/60 opacity-60" : "border-white/10"
              }`}
            >
              {canMove && (
                <span className="flex items-center gap-0.5">
                  <GripVertical className="h-5 w-5 cursor-grab text-text-muted" aria-hidden="true" />
                  <button type="button" aria-label={`Move "${t.title}" up`} disabled={index === 0} onClick={() => step(t.id, -1)} className="flex h-8 w-7 items-center justify-center rounded-md text-text-muted hover:bg-white/5 hover:text-white disabled:opacity-30">
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button type="button" aria-label={`Move "${t.title}" down`} disabled={items[index + 1]?.isDone !== false} onClick={() => step(t.id, 1)} className="flex h-8 w-7 items-center justify-center rounded-md text-text-muted hover:bg-white/5 hover:text-white disabled:opacity-30">
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </span>
              )}
              <button
                type="button"
                role="checkbox"
                aria-checked={t.isDone}
                aria-label={`Mark "${t.title}" as ${t.isDone ? "not done" : "done"}`}
                disabled={busyId === t.id}
                onClick={() => update(t.id, { isDone: !t.isDone })}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 transition-colors ${
                  t.isDone ? "border-accent bg-accent text-bg" : "border-white/30 hover:border-accent"
                }`}
              >
                {busyId === t.id ? <Loader2 className="h-4 w-4 animate-spin" /> : t.isDone && <Check className="h-4 w-4" strokeWidth={3} />}
              </button>

              <div className="min-w-0 flex-1">
                <p className={`text-[17px] ${t.isDone ? "text-text-muted line-through" : ""}`}>{t.title}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-muted">
                  {t.notes && <span className="truncate">{t.notes}</span>}
                  {t.incident && (
                    <Link href={`/incidents/${t.incident.id}`} className="inline-flex items-center gap-1 text-accent hover:underline">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.incident.monitorName} incident{t.incident.resolved ? " (resolved)" : ""}
                    </Link>
                  )}
                  {t.githubIssueUrl && (
                    <a href={t.githubIssueUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> GitHub issue
                    </a>
                  )}
                </div>
              </div>

              {due && (
                <span className={`inline-flex items-center gap-1.5 text-sm ${due.overdue ? "text-danger" : "text-text/80"}`}>
                  <CalendarDays className="h-4 w-4" aria-hidden="true" />
                  {due.overdue ? `Overdue: ${due.text}` : due.text}
                </span>
              )}

              <label className="sr-only" htmlFor={`p-${t.id}`}>Priority for {t.title}</label>
              <select
                id={`p-${t.id}`}
                value={t.priority}
                disabled={busyId === t.id}
                onChange={(e) => update(t.id, { priority: e.target.value })}
                className={`h-9 cursor-pointer rounded-lg px-2 text-sm font-medium outline-none ${PRIORITY[t.priority].className}`}
              >
                <option value="high" className="bg-surface text-text">High</option>
                <option value="medium" className="bg-surface text-text">Medium</option>
                <option value="low" className="bg-surface text-text">Low</option>
              </select>

              <button type="button" aria-label={`Delete "${t.title}"`} disabled={busyId === t.id} onClick={() => remove(t)} className={`${btn.icon} hover:border-danger/50 hover:text-danger`}>
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
