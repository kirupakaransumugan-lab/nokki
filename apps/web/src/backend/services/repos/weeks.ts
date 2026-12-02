const DAY_MS = 86_400_000;

/**
 * Groups per-day counts ("YYYY-MM-DD" → n) into `weeks` Sunday-starting UTC weeks ending with the current week.
 * Pure, so it's unit tested. Labels are "Mon D" of each week's first day.
 */
export function weeklyBuckets(perDay: Map<string, number>, weeks: number, now: Date): { label: string; start: string; count: number }[] {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const firstWeek = today - new Date(today).getUTCDay() * DAY_MS - (weeks - 1) * 7 * DAY_MS;

  return Array.from({ length: weeks }, (_, w) => {
    const start = firstWeek + w * 7 * DAY_MS;
    let count = 0;
    for (let d = 0; d < 7; d++) count += perDay.get(new Date(start + d * DAY_MS).toISOString().slice(0, 10)) ?? 0;
    const date = new Date(start);
    return {
      start: date.toISOString().slice(0, 10),
      label: date.toLocaleString("en", { month: "short", day: "numeric", timeZone: "UTC" }),
      count,
    };
  });
}
