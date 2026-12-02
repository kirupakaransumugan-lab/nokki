"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ExternalLink, Globe, Loader2, Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { btn, EmptyState, inputClass } from "@/frontend/components/ui/ui";
import { apiSend } from "@/frontend/lib/format";

type Page = { id: string; title: string; slug: string; isPublic: boolean; monitorCount: number };

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

export function StatusPageList({ pages }: { pages: Page[] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(pages.length === 0);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  async function create(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setError(null);
    const res = await apiSend<{ page: { id: string } }>("/api/status-pages", "POST", { title, slug });
    setBusy(false);
    if (!res.ok) {
      setErrors(res.fieldErrors);
      setError(res.error);
      return;
    }
    router.push(`/status-pages/${res.data.page.id}/edit`);
  }

  async function remove(p: Page) {
    if (!window.confirm(`Delete the status page "${p.title}"? Its public link stops working.`)) return;
    const res = await apiSend(`/api/status-pages/${p.id}`, "DELETE");
    if (!res.ok) setError(res.error);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {creating ? (
        <form onSubmit={create} className="rounded-3xl border border-accent/30 bg-white/[0.03] p-6">
          <h2 className="text-xl font-semibold">New status page</h2>
          {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="sp-title" className="mb-1.5 block font-medium">Title</label>
              <input
                id="sp-title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                placeholder="Acme status"
                className={inputClass}
              />
              {errors.title && <p className="mt-1 text-sm text-danger">{errors.title}</p>}
            </div>
            <div>
              <label htmlFor="sp-slug" className="mb-1.5 block font-medium">Address</label>
              <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] pl-4 focus-within:border-accent/70">
                <span className="text-text-muted">/s/</span>
                <input
                  id="sp-slug"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                  placeholder="acme"
                  className="h-12 flex-1 bg-transparent px-1 outline-none"
                />
              </div>
              {errors.slug && <p className="mt-1 text-sm text-danger">{errors.slug}</p>}
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-3">
            {pages.length > 0 && <button type="button" onClick={() => setCreating(false)} className={btn.secondary}>Cancel</button>}
            <button type="submit" disabled={busy} className={btn.primary}>
              {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
              Create and edit
            </button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setCreating(true)} className={btn.primary}>
          <Plus className="h-5 w-5" aria-hidden="true" /> New status page
        </button>
      )}

      {pages.length === 0 && !creating ? (
        <EmptyState title="No status pages yet">Share a public page so clients can check service health themselves.</EmptyState>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {pages.map((p) => (
            <li key={p.id} className="rounded-3xl border border-accent/20 bg-white/[0.03] p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-xl font-semibold">{p.title}</p>
                  <p className="mt-1 truncate text-text-muted">/s/{p.slug}</p>
                </div>
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm ${p.isPublic ? "bg-success/10 text-success" : "bg-white/10 text-text/80"}`}>
                  {p.isPublic ? <Globe className="h-3.5 w-3.5" aria-hidden="true" /> : <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
                  {p.isPublic ? "Public" : "Hidden"}
                </span>
              </div>
              <p className="mt-4 text-text/80">{p.monitorCount} monitor{p.monitorCount === 1 ? "" : "s"}</p>
              <div className="mt-5 flex gap-2">
                <Link href={`/status-pages/${p.id}/edit`} className={btn.secondary}>
                  <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
                </Link>
                {p.isPublic && (
                  <a href={`/s/${p.slug}`} target="_blank" rel="noreferrer" className={btn.secondary}>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" /> View
                  </a>
                )}
                <button type="button" aria-label={`Delete ${p.title}`} onClick={() => remove(p)} className={`${btn.icon} ml-auto h-12 w-12 hover:border-danger/50 hover:text-danger`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
