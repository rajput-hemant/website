import { cn, cssVars } from "@/flavors/surface/lib/utils";

import { updateCategoryLabels } from "@/lib/data/labels";
import type { Update, UpdateCategory } from "@/lib/data/types";
import { parseIsoDate } from "@/lib/format";

const ORDER: readonly UpdateCategory[] = [
  "work",
  "project",
  "site",
  "learning",
  "life",
];

/** Months since year 0, so two dates subtract to a month count. */
const monthOf = (date: string) => {
  const { year, month, day } = parseIsoDate(date);
  return year * 12 + (month - 1) + (day - 1) / 31;
};

export type ChartPen = {
  category: UpdateCategory;
  label: string;
  /** Where each entry's blip sits, 0 (oldest month) to 1 (today). */
  marks: { id: string; at: number; date: string; text: string }[];
};

/**
 * The log as a strip-chart recorder's paper: one pen per category that has
 * entries, each entry a blip at its date, the paper running from the month
 * of the first entry to today. Only real entries make marks.
 */
export function chartPens(
  entries: readonly Update[],
  today: Date
): {
  pens: ChartPen[];
  from: number;
  to: number;
  years: { year: number; x: number }[];
} {
  const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const end = monthOf(iso);
  const first =
    entries.length > 0
      ? Math.floor(Math.min(...entries.map((entry) => monthOf(entry.date))))
      : end - 12;
  const span = Math.max(1, end - first);
  const at = (date: string) =>
    Math.min(1, Math.max(0, (monthOf(date) - first) / span));
  const pens = ORDER.flatMap((category): ChartPen[] => {
    const mine = entries.filter((entry) => entry.category === category);
    if (mine.length === 0) return [];
    return [
      {
        category,
        label: updateCategoryLabels[category],
        marks: mine.map((entry) => ({
          id: entry.id,
          at: at(entry.date),
          date: entry.date,
          text: entry.text,
        })),
      },
    ];
  });
  const fromYear = Math.floor(first / 12);
  const toYear = today.getFullYear();
  const years = Array.from({ length: toYear - fromYear }, (_, i) => {
    const year = fromYear + i + 1;
    return { year, x: (year * 12 - first) / span };
  });
  return { pens, from: fromYear, to: toYear, years };
}

/** The recorder: pens on gridded paper, year lines, today at the right edge (or the top). */
export function StripChart({
  entries,
  today,
  vertical = false,
  className,
}: {
  entries: readonly Update[];
  today: Date;
  /**
   * The paper runs down the page (today at the top, a pen per column), for
   * the rail beside the log. A second view of the chart, so it is hidden
   * from assistive tech.
   */
  vertical?: boolean;
  className?: string;
}) {
  const { pens, from, to, years } = chartPens(entries, today);
  if (pens.length === 0) return null;

  return (
    <figure
      aria-hidden={vertical || undefined}
      className={cn(
        "mod p-2.5",
        vertical && "chart-v flex min-h-[18rem] flex-col",
        className
      )}
    >
      <figcaption className="flex flex-wrap justify-between gap-2 px-2.5 pt-1 pb-2.5">
        <span className="legend">Strip chart</span>
        <span className="legend text-ink-2">
          {from} to {to} &nbsp;·&nbsp; {entries.length}{" "}
          {entries.length === 1 ? "entry" : "entries"}
        </span>
      </figcaption>
      <div className="chart-paper" aria-hidden>
        <span className="chart-years">
          {years.map(({ x, year }) => (
            <span
              key={year}
              className="chart-year"
              style={cssVars({ "--x": String(x) })}
            >
              {year}
            </span>
          ))}
        </span>
        <ol className="chart-pens">
          {pens.map((pen) => (
            <li key={pen.category} className="chart-pen">
              <span className="chart-pen-label">{pen.label}</span>
              <span className="chart-trace">
                {pen.marks.map((mark) => (
                  <span
                    key={mark.id}
                    className="chart-blip"
                    style={cssVars({ "--x": String(mark.at) })}
                  />
                ))}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <ul className={vertical ? "hidden" : "sr-only"}>
        {pens.map((pen) => (
          <li key={pen.category}>
            {pen.label}: {pen.marks.length}{" "}
            {pen.marks.length === 1 ? "entry" : "entries"}
          </li>
        ))}
      </ul>
    </figure>
  );
}
