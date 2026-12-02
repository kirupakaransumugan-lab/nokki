"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";

type FieldErrors = Partial<Record<"name" | "url" | "method" | "intervalSec" | "timeoutMs" | "expectedStatus" | "keyword", string>>;

const input =
  "h-12 w-full rounded-xl border bg-white/[0.03] px-4 text-[15px] placeholder:text-text-muted outline-none focus:border-accent/70";

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 text-sm text-text-muted">{hint}</p>
      )}
    </div>
  );
}

/** Create-monitor form (PRD F-05). Saves, runs the first check, then refreshes the page. */
export function MonitorForm({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setErrors({});
    setFormError(null);

    try {
      const res = await fetch("/api/monitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form)),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(data.fieldErrors ?? {});
        setFormError(data.error ?? "Couldn't create the monitor.");
        return;
      }
      router.refresh();
      onDone();
    } catch {
      setFormError("Can't reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const border = (f: keyof FieldErrors) => (errors[f] ? "border-danger/70" : "border-white/10");

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-3xl border border-accent/30 bg-white/[0.03] p-6">
      <h2 className="text-xl font-semibold">New monitor</h2>
      {formError && (
        <p role="alert" className="mt-4 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
          {formError}
        </p>
      )}

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <Field id="name" label="Name" error={errors.name}>
          <input id="name" name="name" required placeholder="My portfolio" className={`${input} ${border("name")}`} />
        </Field>
        <Field id="url" label="URL" error={errors.url}>
          <input id="url" name="url" type="url" required placeholder="https://example.com" className={`${input} ${border("url")}`} />
        </Field>
        <Field id="intervalSec" label="Check every" error={errors.intervalSec}>
          <select id="intervalSec" name="intervalSec" defaultValue="300" className={`${input} ${border("intervalSec")}`}>
            <option value="60" className="bg-surface">1 minute</option>
            <option value="300" className="bg-surface">5 minutes</option>
            <option value="900" className="bg-surface">15 minutes</option>
          </select>
        </Field>
        <Field id="method" label="Method" error={errors.method}>
          <select id="method" name="method" defaultValue="GET" className={`${input} ${border("method")}`}>
            <option value="GET" className="bg-surface">GET</option>
            <option value="HEAD" className="bg-surface">HEAD</option>
            <option value="POST" className="bg-surface">POST</option>
          </select>
        </Field>
        <Field id="expectedStatus" label="Expected status" error={errors.expectedStatus}>
          <input id="expectedStatus" name="expectedStatus" type="number" defaultValue={200} min={100} max={599} className={`${input} ${border("expectedStatus")}`} />
        </Field>
        <Field id="timeoutMs" label="Timeout (ms)" error={errors.timeoutMs}>
          <input id="timeoutMs" name="timeoutMs" type="number" defaultValue={10000} min={1000} max={30000} step={1000} className={`${input} ${border("timeoutMs")}`} />
        </Field>
        <div className="md:col-span-2">
          <Field id="keyword" label="Keyword (optional)" error={errors.keyword} hint="The check fails if this text isn't in the page.">
            <input id="keyword" name="keyword" placeholder="e.g. Welcome" className={`${input} ${border("keyword")}`} />
          </Field>
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={onDone} className="h-12 rounded-xl border border-white/15 px-6 hover:border-white/30">
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="flex h-12 items-center gap-2 rounded-xl bg-linear-to-b from-[#dccfff] to-[#b9a2ff] px-6 font-semibold text-bg disabled:opacity-70"
        >
          {submitting && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
          {submitting ? "Creating and checking..." : "Create monitor"}
        </button>
      </div>
    </form>
  );
}
