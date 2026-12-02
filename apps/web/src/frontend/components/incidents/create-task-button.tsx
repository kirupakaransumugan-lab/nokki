"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { btn } from "@/frontend/components/ui/ui";
import { apiSend } from "@/frontend/lib/format";

/** "Create task" on an incident: makes a high-priority task linked to it (PRD US-07). */
export function CreateTaskButton({ incidentId, monitorName }: { incidentId: string; monitorName: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    const title = window.prompt("Task title", `Investigate ${monitorName} outage`);
    if (!title) return;
    setBusy(true);
    setError(null);
    const res = await apiSend("/api/tasks", "POST", { title, priority: "high", incidentId });
    setBusy(false);
    if (!res.ok) setError(res.error);
    router.refresh();
  }

  return (
    <div>
      <button type="button" onClick={create} disabled={busy} className={btn.secondary}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
        Create task
      </button>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
