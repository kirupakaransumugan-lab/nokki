import Link from "next/link";
import { CircleAlert, Globe } from "lucide-react";
import type { MonitorRow } from "@/backend/services/uptime/types";
import { MonitorManager } from "@/frontend/components/uptime/monitor-manager";
import { PageHeader, btn } from "@/frontend/components/ui/ui";

export default function UptimeView({ monitors }: { monitors: MonitorRow[] }) {
  const up = monitors.filter((m) => m.status === "up").length;
  return (
    <div className="space-y-6">
      <PageHeader
        title="Uptime"
        subtitle={
          monitors.length === 0
            ? "Monitor your sites and get notified when they go down."
            : `${up} of ${monitors.length} monitor${monitors.length === 1 ? "" : "s"} up. Checks run automatically in the background.`
        }
        actions={
          <>
            <Link href="/incidents" className={btn.secondary}>
              <CircleAlert className="h-4 w-4" aria-hidden="true" /> Incidents
            </Link>
            <Link href="/status-pages" className={btn.secondary}>
              <Globe className="h-4 w-4" aria-hidden="true" /> Status pages
            </Link>
          </>
        }
      />
      <MonitorManager monitors={monitors} />
    </div>
  );
}
