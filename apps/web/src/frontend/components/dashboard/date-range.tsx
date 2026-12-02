"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { CalendarDays, ChevronDown, Loader2 } from "lucide-react";
import type { RangeKey } from "@/backend/services/dashboard/types";

const RANGES: { key: RangeKey; label: string }[] = [
  { key: "24h", label: "Last 24 hours" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "90d", label: "Last 90 days" },
];

/** Range picker: updates ?range= in the URL, and the server re-renders the dashboard for that period. */
export function DateRange({ value }: { value: RangeKey }) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  return (
    <label className="relative flex h-14 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] pr-4 pl-5">
      {pending ? (
        <Loader2 className="h-5 w-5 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        <CalendarDays className="h-5 w-5 shrink-0" aria-hidden="true" />
      )}
      <span className="sr-only">Date range</span>
      <select
        value={value}
        onChange={(e) => startTransition(() => router.push(`${pathname}?range=${e.target.value}`))}
        className="cursor-pointer appearance-none bg-transparent pr-7 text-[17px] outline-none"
      >
        {RANGES.map((r) => (
          <option key={r.key} value={r.key} className="bg-surface">
            {r.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-4 h-5 w-5" aria-hidden="true" />
    </label>
  );
}
