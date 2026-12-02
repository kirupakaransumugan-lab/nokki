/** Lightweight SVG charts in the design-token colours, with screen-reader summaries and data-table fallbacks. */

type Bar = { label: string; a: number; b?: number };

/** Stacked bars: `a` (lavender) with optional `b` (red) on top. */
export function BarChart({ data, aLabel, bLabel, height = 180 }: { data: Bar[]; aLabel: string; bLabel?: string; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.a + (d.b ?? 0)));
  const totalA = data.reduce((n, d) => n + d.a, 0);
  const totalB = data.reduce((n, d) => n + (d.b ?? 0), 0);
  const step = Math.max(1, Math.ceil(data.length / 8));

  return (
    <figure>
      <div
        role="img"
        aria-label={`${aLabel}: ${totalA}${bLabel ? `, ${bLabel}: ${totalB}` : ""} over ${data.length} days`}
        className="flex items-end gap-[3px]"
        style={{ height }}
      >
        {data.map((d, i) => (
          <div key={i} className="flex h-full flex-1 flex-col justify-end" title={`${d.label}: ${d.a}${bLabel ? ` / ${d.b ?? 0}` : ""}`}>
            {!!d.b && <span className="rounded-t-sm bg-danger/80" style={{ height: `${(d.b / max) * 100}%` }} />}
            <span
              className={`${d.b ? "" : "rounded-t-sm"} ${d.a ? "bg-linear-to-t from-[#6a37e0] to-[#b9a2ff]" : "bg-white/[0.06]"}`}
              style={{ height: d.a ? `${(d.a / max) * 100}%` : "2px" }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-text-muted" aria-hidden="true">
        {data.map((d, i) => (i % step === 0 ? <span key={i}>{d.label}</span> : null))}
      </div>
      <figcaption className="mt-3 flex gap-5 text-sm text-text/80">
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-accent" aria-hidden="true" />
          {aLabel}
        </span>
        {bLabel && (
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-danger" aria-hidden="true" />
            {bLabel}
          </span>
        )}
      </figcaption>
    </figure>
  );
}

type Point = { label: string; values: (number | null)[] };

/** Line chart with up to two series (lavender + yellow). Gaps where values are null. */
export function LineChart({ data, series, unit = "", height = 200 }: { data: Point[]; series: string[]; unit?: string; height?: number }) {
  const all = data.flatMap((d) => d.values.filter((v): v is number => v !== null));
  const max = Math.max(1, ...all) * 1.1;
  const W = 600;
  const H = 200;
  const x = (i: number) => (data.length <= 1 ? W / 2 : (i / (data.length - 1)) * W);
  const y = (v: number) => H - (v / max) * H;
  const colors = ["#c9b8ff", "#f2d675"];
  const step = Math.max(1, Math.ceil(data.length / 8));

  const path = (s: number) => {
    let d = "";
    let pen = false;
    data.forEach((p, i) => {
      const v = p.values[s];
      if (v === null || v === undefined) {
        pen = false;
        return;
      }
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
      pen = true;
    });
    return d;
  };

  if (all.length === 0) {
    return <p className="flex items-center justify-center rounded-2xl border border-dashed border-white/10 text-text-muted" style={{ height }}>No data for this period yet.</p>;
  }

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full" style={{ height }} role="img" aria-label={`${series.join(" and ")} chart, max ${Math.round(Math.max(...all))}${unit}`}>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="rgba(255,255,255,0.06)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ))}
        {series.map((_, s) => (
          <path key={s} d={path(s)} fill="none" stroke={colors[s]} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        ))}
      </svg>
      <div className="mt-2 flex justify-between text-xs text-text-muted" aria-hidden="true">
        {data.map((d, i) => (i % step === 0 ? <span key={i}>{d.label}</span> : null))}
      </div>
      <figcaption className="mt-3 flex gap-5 text-sm text-text/80">
        {series.map((name, s) => (
          <span key={name} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: colors[s] }} aria-hidden="true" />
            {name}
          </span>
        ))}
        <span className="ml-auto text-text-muted">max {Math.round(Math.max(...all))}{unit}</span>
      </figcaption>
    </figure>
  );
}

/** One bar per day; colour by uptime %. Grey = no data. (PRD UptimeStrip) */
export function UptimeStrip({ days, height = 36 }: { days: { day: string; pct: number | null }[]; height?: number }) {
  const color = (pct: number | null) =>
    pct === null ? "bg-white/[0.08]" : pct >= 99.5 ? "bg-success" : pct >= 95 ? "bg-accent-2" : "bg-danger";
  const measured = days.filter((d) => d.pct !== null);
  return (
    <div role="img" aria-label={`Daily uptime for the last ${days.length} days, ${measured.length} days with data`} className="flex gap-[2px]" style={{ height }}>
      {days.map((d) => (
        <span key={d.day} title={`${d.day}: ${d.pct === null ? "no data" : `${d.pct}%`}`} className={`flex-1 rounded-[2px] ${color(d.pct)}`} />
      ))}
    </div>
  );
}
