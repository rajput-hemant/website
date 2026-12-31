import {
  CHART_W,
  heldAt,
  tracePath,
  xOf,
  yOf,
  type Trace,
} from "@/flavors/nephele/lib/barograph";

/*
 * The chart on the drum's paper. Every facet of the drum draws it whole
 * (and shows its own slice), so the server writes it once per facet; it is
 * hydrated after idle through `lazy-chart.tsx`, so the page's RSC payload
 * carries the record once instead of every facet's paths again.
 */

export type Role = {
  id: string;
  company: string;
  title: string;
  startDate: string;
  endDate?: string | undefined;
};

/** The chart on the drum's paper, in chart units; every facet shows its slice. */
export function Chart({
  record,
  roles,
}: {
  record: Trace;
  roles: readonly Role[];
}) {
  const years: { x: number; year: number }[] = [];
  const months: number[] = [];
  for (let i = 0; i <= record.months; i++) {
    const m = record.start + i;
    if (m % 12 === 0) years.push({ x: xOf(i, record.months), year: m / 12 });
    else months.push(xOf(i, record.months));
  }
  return (
    <>
      {[50, 90, 130, 170].map((y) => (
        <path key={y} d={`M0 ${y}H${CHART_W}`} className="nf-baro-grid" />
      ))}
      {months.map((x) => (
        <path key={x} d={`M${x.toFixed(1)} 34V182`} className="nf-baro-month" />
      ))}
      {years.map((y) => (
        <g key={y.year}>
          <path d={`M${y.x.toFixed(1)} 26V186`} className="nf-baro-year" />
          <text x={(y.x + 4).toFixed(1)} y="22" className="nf-baro-label">
            {y.year}
          </text>
        </g>
      ))}
      <path d={tracePath(record)} className="nf-baro-trace" />
      {record.spans.map((span, i) => {
        const role = roles[i];
        if (!role) return null;
        const held = heldAt(record.spans, span.from).length;
        return (
          <text
            key={span.id}
            x={(xOf(span.from, record.months) + 3).toFixed(1)}
            y={(yOf(held) - 7).toFixed(1)}
            className="nf-baro-role"
          >
            {role.company}
          </text>
        );
      })}
    </>
  );
}
