"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Loader2, Plus, Upload, X } from "lucide-react";
import { btn, inputClass, StatusChip } from "@/frontend/components/ui/ui";
import { apiSend } from "@/frontend/lib/format";
import { OverallBanner, overallFrom } from "./status-badge-banner";

type Props = {
  page: { id: string; title: string; slug: string; logoUrl: string | null; isPublic: boolean };
  selected: { monitorId: string; displayName: string }[];
  monitors: { id: string; name: string; status: string }[];
};

/** Status page editor with live preview (PRD page list: title, logo, monitor picker, ordering). */
export function StatusPageEditor({ page, selected: initial, monitors }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(page.title);
  const [slug, setSlug] = useState(page.slug);
  const [logoUrl, setLogoUrl] = useState(page.logoUrl ?? "");
  const [isPublic, setIsPublic] = useState(page.isPublic);
  const [selected, setSelected] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const statusOf = new Map(monitors.map((m) => [m.id, m.status]));
  const available = monitors.filter((m) => !selected.some((s) => s.monitorId === m.id));

  const move = (i: number, dir: -1 | 1) =>
    setSelected((list) => {
      const next = [...list];
      const j = i + dir;
      if (j < 0 || j >= next.length) return list;
      [next[i], next[j]] = [next[j]!, next[i]!];
      return next;
    });

  async function uploadLogo(file: File) {
    setUploading(true);
    setMessage(null);
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`/api/status-pages/${page.id}/logo`, { method: "POST", body: form }).catch(() => null);
    const data = (await res?.json().catch(() => ({}))) as { logoUrl?: string; error?: string } | undefined;
    setUploading(false);
    if (!res?.ok || !data?.logoUrl) {
      setMessage({ ok: false, text: data?.error ?? "Upload failed." });
      return;
    }
    setLogoUrl(data.logoUrl);
    setMessage({ ok: true, text: "Logo uploaded and saved." });
    router.refresh();
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    setErrors({});
    const res = await apiSend(`/api/status-pages/${page.id}`, "PATCH", { title, slug, logoUrl, isPublic, monitors: selected });
    setSaving(false);
    if (!res.ok) {
      setErrors(res.fieldErrors);
      setMessage({ ok: false, text: res.error ?? "Couldn't save." });
      return;
    }
    setMessage({ ok: true, text: "Saved." });
    router.refresh();
  }

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      {/* ---------- editor ---------- */}
      <div className="space-y-5 rounded-3xl border border-accent/20 bg-white/[0.03] p-6">
        <div>
          <label htmlFor="e-title" className="mb-1.5 block font-medium">Title</label>
          <input id="e-title" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
          {errors.title && <p className="mt-1 text-sm text-danger">{errors.title}</p>}
        </div>
        <div>
          <label htmlFor="e-slug" className="mb-1.5 block font-medium">Address</label>
          <div className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] pl-4 focus-within:border-accent/70">
            <span className="text-text-muted">/s/</span>
            <input id="e-slug" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} className="h-12 flex-1 bg-transparent px-1 outline-none" />
          </div>
          {errors.slug && <p className="mt-1 text-sm text-danger">{errors.slug}</p>}
        </div>
        <div>
          <label htmlFor="e-logo" className="mb-1.5 block font-medium">Logo (optional)</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input id="e-logo" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://example.com/logo.png" className={inputClass} />
            <label className={`${btn.secondary} cursor-pointer whitespace-nowrap`}>
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
              Upload
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void uploadLogo(file);
                }}
              />
            </label>
          </div>
          <p className="mt-1 text-sm text-text-muted">PNG, JPEG or WebP up to 512 KB (stored in S3), or paste an https URL.</p>
          {errors.logoUrl && <p className="mt-1 text-sm text-danger">{errors.logoUrl}</p>}
        </div>
        <label className="flex cursor-pointer items-center gap-3">
          <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="h-5 w-5 accent-[#b9a2ff]" />
          Public (anyone with the link can view it)
        </label>

        <fieldset>
          <legend className="mb-2 font-medium">Monitors on this page</legend>
          {selected.length === 0 && <p className="text-text/80">No monitors yet. Add some below.</p>}
          <ul className="space-y-2">
            {selected.map((s, i) => (
              <li key={s.monitorId} className="flex items-center gap-2 rounded-xl border border-white/10 p-2">
                <label className="sr-only" htmlFor={`dn-${s.monitorId}`}>Display name</label>
                <input
                  id={`dn-${s.monitorId}`}
                  value={s.displayName}
                  onChange={(e) => setSelected((list) => list.map((x) => (x.monitorId === s.monitorId ? { ...x, displayName: e.target.value } : x)))}
                  className="h-10 flex-1 rounded-lg bg-white/[0.03] px-3 outline-none focus:ring-1 focus:ring-accent/60"
                />
                <button type="button" aria-label="Move up" onClick={() => move(i, -1)} className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/5"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" aria-label="Move down" onClick={() => move(i, 1)} className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/5"><ArrowDown className="h-4 w-4" /></button>
                <button type="button" aria-label={`Remove ${s.displayName}`} onClick={() => setSelected((list) => list.filter((x) => x.monitorId !== s.monitorId))} className="flex h-10 w-10 items-center justify-center rounded-lg text-danger hover:bg-danger/10"><X className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
          {available.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {available.map((m) => (
                <button key={m.id} type="button" onClick={() => setSelected((list) => [...list, { monitorId: m.id, displayName: m.name }])} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 px-4 text-sm hover:border-accent/50">
                  <Plus className="h-4 w-4" aria-hidden="true" /> {m.name}
                </button>
              ))}
            </div>
          )}
          {monitors.length === 0 && <p className="mt-2 text-sm text-text-muted">Create a monitor on the Uptime page first.</p>}
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={save} disabled={saving} className={btn.primary}>
            {saving && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />} Save
          </button>
          {page.isPublic && (
            <a href={`/s/${page.slug}`} target="_blank" rel="noreferrer" className={btn.secondary}>
              <ExternalLink className="h-4 w-4" aria-hidden="true" /> Open public page
            </a>
          )}
          {message && <p role="status" className={message.ok ? "text-success" : "text-danger"}>{message.text}</p>}
        </div>
      </div>

      {/* ---------- live preview ---------- */}
      <div aria-label="Live preview" className="rounded-3xl border border-white/10 bg-[#0b0814] p-6">
        <p className="mb-4 text-sm tracking-wide text-text-muted uppercase">Preview</p>
        <div className="flex items-center gap-3">
          {(logoUrl.startsWith("https://") || logoUrl.startsWith("/files/")) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="h-10 w-10 rounded-lg object-contain" />
          )}
          <p className="text-2xl font-semibold">{title || "Untitled"}</p>
        </div>
        <div className="mt-5">
          <OverallBanner status={overallFrom(selected.map((s) => statusOf.get(s.monitorId) ?? "pending"))} />
        </div>
        <ul className="mt-5 space-y-3">
          {selected.map((s) => (
            <li key={s.monitorId} className="flex items-center justify-between rounded-xl border border-white/10 px-4 py-3">
              <span>{s.displayName || "Unnamed"}</span>
              <StatusChip status={statusOf.get(s.monitorId) ?? "pending"} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
