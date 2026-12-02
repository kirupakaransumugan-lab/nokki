"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Pin, PinOff, RefreshCw } from "lucide-react";
import { btn } from "@/frontend/components/ui/ui";
import { apiSend } from "@/frontend/lib/format";

/** Pins a repo to the top of the Repos list. */
export function RepoPinButton({ id, isPinned, name }: { id: string; isPinned: boolean; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      aria-pressed={isPinned}
      aria-label={isPinned ? `Unpin ${name}` : `Pin ${name}`}
      title={isPinned ? "Unpin" : "Pin to top"}
      className={`${btn.icon} ${isPinned ? "border-accent/50 text-accent" : ""}`}
      onClick={async () => {
        setBusy(true);
        const res = await apiSend(`/api/repos/${id}`, "PATCH", { isPinned: !isPinned });
        setBusy(false);
        if (!res.ok) window.alert(res.error ?? "Couldn't update the repository.");
        router.refresh();
      }}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : isPinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
    </button>
  );
}

/** Re-runs the GitHub sync (repos, commits, PR stats) and refreshes the page. */
export function RepoSyncButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="flex items-center gap-3">
      {msg && (
        <span role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-success" : "text-danger"}`}>
          {msg.text}
        </span>
      )}
      <button
        type="button"
        disabled={busy}
        className={btn.secondary}
        onClick={async () => {
          setBusy(true);
          setMsg(null);
          const res = await apiSend<{ projects?: number }>("/api/repos/sync", "POST");
          setBusy(false);
          setMsg(res.ok ? { ok: true, text: `Synced ${res.data.projects ?? 0} repositories.` } : { ok: false, text: res.error ?? "Sync failed." });
          router.refresh();
        }}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-4 w-4" aria-hidden="true" />}
        Sync now
      </button>
    </div>
  );
}
