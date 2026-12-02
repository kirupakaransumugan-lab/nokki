"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import type { ProjectCard } from "@/backend/services/projects/types";
import { PROJECT_ICONS, PROJECT_TYPE_LABELS, type ProjectIconKey } from "./project-meta";

type FieldErrors = Partial<Record<"name" | "description" | "type" | "icon" | "repoUrl" | "monitorId", string>>;

const input =
  "h-12 w-full rounded-xl border bg-white/[0.03] px-4 text-[15px] placeholder:text-text-muted outline-none focus:border-accent/70";

/** Create / edit project dialog. `project` set = edit mode. */
export function ProjectDialog({
  project,
  monitors,
  onClose,
}: {
  project?: ProjectCard;
  monitors: { id: string; name: string }[];
  onClose: () => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [icon, setIcon] = useState<ProjectIconKey>((project?.icon as ProjectIconKey) ?? "code");
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Close on Escape; focus the first field when opened.
  useEffect(() => {
    dialogRef.current?.querySelector<HTMLInputElement>("input")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = { ...Object.fromEntries(new FormData(event.currentTarget)), icon };
    setSubmitting(true);
    setErrors({});
    setFormError(null);
    try {
      const res = await fetch(project ? `/api/projects/${project.id}` : "/api/projects", {
        method: project ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(data.fieldErrors ?? {});
        setFormError(data.error ?? "Couldn't save the project.");
        return;
      }
      router.refresh();
      onClose();
    } catch {
      setFormError("Can't reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const border = (f: keyof FieldErrors) => (errors[f] ? "border-danger/70" : "border-white/10");
  const error = (f: keyof FieldErrors) =>
    errors[f] && (
      <p id={`${f}-error`} className="mt-1 text-sm text-danger">
        {errors[f]}
      </p>
    );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-dialog-title"
        onMouseDown={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-accent/30 bg-[#110c1e] p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-center justify-between">
          <h2 id="project-dialog-title" className="text-2xl font-semibold">
            {project ? "Edit project" : "New project"}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/5">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          {formError && (
            <p role="alert" className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
              {formError}
            </p>
          )}

          <div>
            <label htmlFor="p-name" className="mb-1.5 block text-[15px] font-medium">Name</label>
            <input id="p-name" name="name" defaultValue={project?.name} placeholder="kelu-web" className={`${input} ${border("name")}`} />
            {error("name")}
          </div>

          <div>
            <label htmlFor="p-description" className="mb-1.5 block text-[15px] font-medium">Description</label>
            <input
              id="p-description"
              name="description"
              defaultValue={project?.description ?? ""}
              placeholder="What is this project?"
              className={`${input} ${border("description")}`}
            />
            {error("description")}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="p-type" className="mb-1.5 block text-[15px] font-medium">Type</label>
              <select id="p-type" name="type" defaultValue={project?.type ?? "web_app"} className={`${input} ${border("type")}`}>
                {Object.entries(PROJECT_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value} className="bg-surface">{label}</option>
                ))}
              </select>
              {error("type")}
            </div>
            <div>
              <label htmlFor="p-monitor" className="mb-1.5 block text-[15px] font-medium">Uptime monitor</label>
              <select id="p-monitor" name="monitorId" defaultValue={project?.monitorId ?? ""} className={`${input} ${border("monitorId")}`}>
                <option value="" className="bg-surface">None</option>
                {monitors.map((m) => (
                  <option key={m.id} value={m.id} className="bg-surface">{m.name}</option>
                ))}
              </select>
              {error("monitorId")}
            </div>
          </div>

          <div>
            <label htmlFor="p-repo" className="mb-1.5 block text-[15px] font-medium">GitHub repository (optional)</label>
            <input
              id="p-repo"
              name="repoUrl"
              type="url"
              defaultValue={project?.repoUrl ?? ""}
              placeholder="https://github.com/you/repo"
              className={`${input} ${border("repoUrl")}`}
            />
            {error("repoUrl")}
          </div>

          <fieldset>
            <legend className="mb-2 text-[15px] font-medium">Icon</legend>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(PROJECT_ICONS) as ProjectIconKey[]).map((key) => {
                const Icon = PROJECT_ICONS[key];
                const selected = icon === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setIcon(key)}
                    aria-label={`Icon: ${key}`}
                    aria-pressed={selected}
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${
                      selected ? "border-accent bg-accent/20 text-accent" : "border-white/10 text-text/80 hover:border-white/25"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="h-12 rounded-xl border border-white/15 px-6 hover:border-white/30">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex h-12 items-center gap-2 rounded-xl bg-linear-to-b from-[#dccfff] to-[#b9a2ff] px-6 font-semibold text-bg disabled:opacity-70"
            >
              {submitting && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
              {project ? "Save changes" : "Create project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
