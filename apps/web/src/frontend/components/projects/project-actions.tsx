"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Archive, ArchiveRestore, MoreVertical, Pencil, Plus, Trash2 } from "lucide-react";
import type { ProjectCard } from "@/backend/services/projects/types";
import { ProjectDialog } from "./project-dialog";

type Monitors = { id: string; name: string }[];

export function NewProjectButton({ monitors }: { monitors: Monitors }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-14 items-center gap-2 rounded-2xl bg-linear-to-b from-[#dccfff] to-[#b9a2ff] px-7 text-lg font-semibold text-bg shadow-[0_10px_40px_rgba(185,162,255,0.3)] transition hover:brightness-105"
      >
        <Plus className="h-5 w-5" aria-hidden="true" />
        New Project
      </button>
      {open && <ProjectDialog monitors={monitors} onClose={() => setOpen(false)} />}
    </>
  );
}

/** The ⋮ menu on each card: Edit, Archive/Unarchive, Delete. */
export function ProjectMenu({ project, monitors }: { project: ProjectCard; monitors: Monitors }) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function send(method: "PATCH" | "DELETE", body?: object) {
    setBusy(true);
    setOpen(false);
    const res = await fetch(`/api/projects/${project.id}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    }).catch(() => null);
    if (!res?.ok) window.alert("That didn't work. Please try again.");
    setBusy(false);
    router.refresh();
  }

  const archived = project.status === "archived";
  const item = "flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left hover:bg-white/5";

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={busy}
        aria-label={`Actions for ${project.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-10 w-8 items-center justify-center rounded-lg text-text/80 hover:bg-white/5 hover:text-white disabled:opacity-50"
      >
        <MoreVertical className="h-5 w-5" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-1 w-48 rounded-2xl border border-white/10 bg-surface p-2 shadow-2xl">
          <button role="menuitem" type="button" className={item} onClick={() => { setOpen(false); setEditing(true); }}>
            <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
          </button>
          <button role="menuitem" type="button" className={item} onClick={() => send("PATCH", { status: archived ? "active" : "archived" })}>
            {archived ? <ArchiveRestore className="h-4 w-4" aria-hidden="true" /> : <Archive className="h-4 w-4" aria-hidden="true" />}
            {archived ? "Unarchive" : "Archive"}
          </button>
          <button
            role="menuitem"
            type="button"
            className={`${item} text-danger hover:bg-danger/10`}
            onClick={() => window.confirm(`Delete "${project.name}"? This can't be undone.`) && send("DELETE")}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
          </button>
        </div>
      )}

      {editing && <ProjectDialog project={project} monitors={monitors} onClose={() => setEditing(false)} />}
    </div>
  );
}
