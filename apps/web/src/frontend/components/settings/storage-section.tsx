"use client";

import { useState } from "react";
import { CircleCheck, CloudUpload, Loader2, TriangleAlert } from "lucide-react";
import { btn, Card } from "@/frontend/components/ui/ui";
import { apiSend } from "@/frontend/lib/format";

/** AWS S3 status + (admins) manual backup. */
export function StorageSection({ s3Ready, isAdmin }: { s3Ready: boolean; isAdmin: boolean }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function backup() {
    setBusy(true);
    setMsg(null);
    const res = await apiSend<{ key?: string; bytes?: number }>("/api/admin/backup", "POST");
    setBusy(false);
    setMsg(
      res.ok
        ? { ok: true, text: `Backup uploaded (${Math.round((res.data.bytes ?? 0) / 1024)} KB): ${res.data.key}` }
        : { ok: false, text: res.error ?? "Backup failed." },
    );
  }

  return (
    <Card title="Storage & backups (AWS S3)" id="storage">
      {s3Ready ? (
        <p className="flex items-center gap-2 text-success">
          <CircleCheck className="h-5 w-5" aria-hidden="true" /> S3 is connected. Status page logos are stored there and the database is backed up nightly (kept 14 days).
        </p>
      ) : (
        <p className="flex items-start gap-2 text-accent-2">
          <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          S3 isn&apos;t configured. Add AWS_REGION, S3_BUCKET, AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY to apps/web/.env.local to enable logo uploads and nightly backups.
        </p>
      )}
      {isAdmin && s3Ready && (
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button type="button" onClick={backup} disabled={busy} className={btn.secondary}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CloudUpload className="h-4 w-4" aria-hidden="true" />}
            Back up now
          </button>
          {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-success" : "text-danger"}`}>{msg.text}</p>}
        </div>
      )}
    </Card>
  );
}
