"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Filter, Layers } from "lucide-react";
import type { ProjectSort, ProjectTab, ProjectType } from "@/backend/services/projects/types";
import { PROJECT_TYPE_LABELS } from "./project-meta";

const TABS: { key: ProjectTab; label: string }[] = [
  { key: "all", label: "All Projects" },
  { key: "active", label: "Active" },
  { key: "archived", label: "Archived" },
];

const SORTS: { key: ProjectSort; label: string }[] = [
  { key: "updated", label: "Recently Updated" },
  { key: "created", label: "Newest" },
  { key: "name", label: "Name (A-Z)" },
];

/** Tabs + sort + type filter. Everything lives in the URL, so filters survive reloads and can be shared. */
export function ProjectToolbar({
  counts,
  tab,
  sort,
  type,
}: {
  counts: Record<ProjectTab, number>;
  tab: ProjectTab;
  sort: ProjectSort;
  type: ProjectType | "all";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const hrefWith = (key: string, value: string, defaultValue: string) => {
    const next = new URLSearchParams(params.toString());
    if (value === defaultValue) next.delete(key);
    else next.set(key, value);
    const qs = next.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  const selectWrap = "relative flex h-12 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] pr-4 pl-4";
  const selectClass = "cursor-pointer appearance-none bg-transparent pr-7 text-[16px] outline-none";

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <nav aria-label="Project status" className="flex gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
        {TABS.map((t) => {
          const active = t.key === tab;
          return (
            <Link
              key={t.key}
              href={hrefWith("tab", t.key, "all")}
              aria-current={active ? "page" : undefined}
              className={`flex h-11 items-center gap-2 rounded-full px-5 text-[16px] transition-colors ${
                active ? "bg-white font-medium text-bg" : "text-text/85 hover:text-white"
              }`}
            >
              {t.label}
              <span className={`rounded-full px-2 py-0.5 text-sm ${active ? "bg-accent/40 text-bg" : "bg-white/10"}`}>{counts[t.key]}</span>
            </Link>
          );
        })}
      </nav>

      <div className="flex flex-wrap gap-3">
        <label className={selectWrap}>
          <Filter className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="text-text/80">Sort:</span>
          <select value={sort} onChange={(e) => router.push(hrefWith("sort", e.target.value, "updated"))} className={selectClass}>
            {SORTS.map((s) => (
              <option key={s.key} value={s.key} className="bg-surface">{s.label}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 h-4 w-4" aria-hidden="true" />
        </label>

        <label className={selectWrap}>
          <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="sr-only">Project type</span>
          <select value={type} onChange={(e) => router.push(hrefWith("type", e.target.value, "all"))} className={selectClass}>
            <option value="all" className="bg-surface">All Types</option>
            {Object.entries(PROJECT_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value} className="bg-surface">{label}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-4 h-4 w-4" aria-hidden="true" />
        </label>
      </div>
    </div>
  );
}
