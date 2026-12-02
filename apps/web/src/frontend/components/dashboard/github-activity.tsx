import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpRight, CircleAlert, Code2, GitPullRequest, MessageCircle } from "lucide-react";
import type { GitHubActivity } from "@/backend/services/dashboard/types";
import { GitHubIcon } from "@/frontend/components/landing/icons";

const LEVEL_COLORS = ["bg-white/[0.06]", "bg-[#3b2a6b]", "bg-[#5b3fa8]", "bg-[#8b6ad8]", "bg-[#c9b8ff]"];
const DAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];

/** Month label above the first week that starts in a new month. */
function monthLabels(weeks: GitHubActivity["weeks"]) {
  let last = -1;
  return weeks.map((w) => {
    const month = new Date(`${w.start}T00:00:00Z`).getUTCMonth();
    if (month === last) return "";
    last = month;
    return new Date(Date.UTC(2000, month, 1)).toLocaleString("en", { month: "short", timeZone: "UTC" });
  });
}

export function GitHubActivityPanel({ data, rangeLabel }: { data: GitHubActivity; rangeLabel: string }) {
  const months = monthLabels(data.weeks);
  const totals = [
    { label: "Commits", value: data.totals.commits, icon: Code2 },
    { label: "Pull Requests", value: data.totals.pullRequests, icon: GitPullRequest },
    { label: "Open Issues", value: data.totals.issues, icon: CircleAlert },
    { label: "Code Reviews", value: data.totals.codeReviews, icon: MessageCircle },
  ];

  return (
    <section className="rounded-3xl border border-accent/20 bg-white/[0.03] p-6" aria-labelledby="gh-title">
      <div className="flex items-center justify-between gap-4">
        <h2 id="gh-title" className="flex items-center gap-3 text-[22px] font-semibold">
          <GitHubIcon className="h-8 w-8" />
          GitHub Activity Overview
        </h2>
        {data.githubLogin && (
          <a
            href={`https://github.com/${data.githubLogin}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 text-accent hover:underline"
          >
            View on GitHub
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        )}
      </div>

      {!data.connected && (
        <p className="mt-4 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 text-text/80">
          GitHub isn&apos;t connected yet, so there&apos;s no activity to show.{" "}
          <Link href="/settings#integrations" className="font-medium text-accent hover:underline">
            Connect GitHub in Settings
          </Link>
        </p>
      )}

      {/* Heatmap: columns are weeks, rows are days */}
      <div className="mt-5 overflow-x-auto">
        <div
          role="img"
          aria-label={`Contribution heatmap: ${data.contributions} commits in the ${rangeLabel}`}
          className="inline-grid min-w-full gap-[3px]"
          style={{ gridTemplateColumns: `2.5rem repeat(${data.weeks.length}, minmax(12px, 1fr))` }}
        >
          <span />
          {months.map((m, i) => (
            <span key={i} className="text-[13px] whitespace-nowrap text-text/80">
              {m}
            </span>
          ))}
          {DAY_LABELS.map((day, d) => (
            <div key={d} className="contents">
              <span className="pr-2 text-[13px] leading-[14px] text-text/80">{day}</span>
              {data.weeks.map((w) => (
                <span key={w.start} className={`aspect-square rounded-[3px] ${LEVEL_COLORS[w.levels[d] ?? 0]}`} />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[15px]">
        <p>
          <span className="font-semibold">{data.contributions}</span> contributions in the {rangeLabel}
          {data.trend && (
            <span
              className={`ml-2 inline-flex items-center gap-0.5 font-medium ${
                data.trend.direction === "up" ? "text-success" : "text-accent-2"
              }`}
            >
              {data.trend.direction === "up" ? (
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              )}
              {data.trend.value}
            </span>
          )}
        </p>
        <div className="flex items-center gap-1.5 text-text/80" aria-hidden="true">
          Less
          {LEVEL_COLORS.map((c) => (
            <span key={c} className={`h-3.5 w-3.5 rounded-[3px] ${c}`} />
          ))}
          More
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {totals.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3">
            <Icon className="h-7 w-7 shrink-0 text-accent" aria-hidden="true" />
            <div>
              <dt className="text-[13px] text-text/80">{label}</dt>
              <dd className="text-xl font-semibold">{value ?? "—"}</dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}
