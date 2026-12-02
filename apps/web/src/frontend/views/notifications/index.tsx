import Link from "next/link";
import { BellOff, CircleAlert, CircleCheck, Rocket } from "lucide-react";
import type { NotificationItem } from "@/backend/services/notifications/notifications";
import { EmptyState, PageHeader, btn } from "@/frontend/components/ui/ui";
import { formatDateTime, timeAgo } from "@/frontend/lib/format";

const KIND = {
  down: { icon: CircleAlert, className: "text-danger bg-danger/10" },
  up: { icon: CircleCheck, className: "text-success bg-success/10" },
  deploy_failed: { icon: Rocket, className: "text-danger bg-danger/10" },
  alert_failed: { icon: BellOff, className: "text-accent-2 bg-accent-2/10" },
} as const;

export default function NotificationsView({ items }: { items: NotificationItem[] }) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        subtitle="Outages, recoveries, failed deploys and alert problems from the last 30 days."
        actions={<Link href="/settings#alerts" className={btn.secondary}>Alert settings</Link>}
      />
      {items.length === 0 ? (
        <EmptyState title="You're all caught up">Nothing has happened in the last 30 days.</EmptyState>
      ) : (
        <ul className="space-y-2">
          {items.map((n) => {
            const { icon: Icon, className } = KIND[n.kind];
            const body = (
              <>
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${className}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{n.title}</span>
                  <span className="block truncate text-sm text-text-muted">{n.detail}</span>
                </span>
                <time dateTime={n.at} title={formatDateTime(n.at)} className="text-sm whitespace-nowrap text-text-muted">{timeAgo(n.at)}</time>
              </>
            );
            const cls = "flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3";
            return (
              <li key={n.id}>
                {n.href ? <Link href={n.href} className={`${cls} hover:border-accent/40`}>{body}</Link> : <div className={cls}>{body}</div>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
