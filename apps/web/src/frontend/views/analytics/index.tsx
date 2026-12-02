import type { AnalyticsRange, DayPoint } from "@/backend/services/analytics/analytics";
import { BarChart, LineChart } from "@/frontend/components/ui/charts";
import { Card, PageHeader, PillTabs, StatTile } from "@/frontend/components/ui/ui";

type Series = { label: string; value: number | null }[];
type Props = {
  data: {
    range: AnalyticsRange;
    totals: { uptimePct: number | null; checks: number; deploys: number; failedDeploys: number; incidents: number; downtimeMinutes: number; tasksDone: number };
    uptime: Series;
    response: Series;
    deploys: DayPoint[];
    tasks: DayPoint[];
    incidents: DayPoint[];
  };
};

export default function AnalyticsView({ data }: Props) {
  const { totals } = data;
  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        subtitle="Trends across uptime, deployments, incidents and tasks."
        actions={
          <PillTabs
            active={data.range}
            items={[
              { key: "7d", label: "7d", href: "/analytics?range=7d" },
              { key: "30d", label: "30d", href: "/analytics" },
              { key: "90d", label: "90d", href: "/analytics?range=90d" },
            ]}
          />
        }
      />

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Uptime" value={totals.uptimePct === null ? "—" : `${totals.uptimePct}%`} hint={`${totals.checks.toLocaleString()} checks`} />
        <StatTile label="Incidents" value={totals.incidents} hint={`${totals.downtimeMinutes} min downtime`} />
        <StatTile label="Deployments" value={totals.deploys} hint={`${totals.failedDeploys} failed`} />
        <StatTile label="Tasks completed" value={totals.tasksDone} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Uptime per day">
          <LineChart unit="%" series={["Uptime"]} data={data.uptime.map((p) => ({ label: p.label, values: [p.value] }))} />
        </Card>
        <Card title="Average response time">
          <LineChart unit=" ms" series={["Avg response"]} data={data.response.map((p) => ({ label: p.label, values: [p.value] }))} />
        </Card>
        <Card title="Deployments">
          <BarChart data={data.deploys} aLabel="Successful" bLabel="Failed" />
        </Card>
        <Card title="Incidents opened">
          <BarChart data={data.incidents.map((d) => ({ label: d.label, a: d.a }))} aLabel="Incidents" />
        </Card>
        <Card title="Tasks" className="xl:col-span-2">
          <BarChart data={data.tasks.map((d) => ({ label: d.label, a: d.a }))} aLabel="Completed" />
        </Card>
      </div>
    </div>
  );
}
