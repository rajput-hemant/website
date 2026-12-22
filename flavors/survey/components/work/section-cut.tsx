import { BAND_ASPECT } from "@/flavors/survey/components/sheet/ground-band";
import {
  LANE_BOTTOM,
  LANE_TOP,
  screenY,
  type Relief,
} from "@/flavors/survey/lib/relief";
import { fit, poseFor } from "@/flavors/survey/lib/scene/poses";
import {
  crestY,
  cut,
  CUT_H,
  CUT_W,
  yearTicks,
} from "@/flavors/survey/lib/section";

/** The west and east ends of the section: the /work band's west edge to the coast (or the band's east edge, if that comes first). */
export function workSpan(relief: Relief) {
  const win = fit(poseFor(relief, "work").window, BAND_ASPECT);
  return {
    x0: win.cx - win.w / 2,
    x1: Math.min(win.cx + win.w / 2, relief.coast),
  };
}

/** Where the cutting line starts: through the current role's crest, or the tallest. */
export function cutStart(relief: Relief) {
  const current =
    relief.summits.find((s) => s.current) ??
    relief.summits.reduce<(typeof relief.summits)[number] | undefined>(
      (top, s) => (!top || s.h > top.h ? s : top),
      undefined
    );
  return Math.round(current?.p ?? (LANE_TOP + LANE_BOTTOM) / 2);
}

/**
 * The section along the cutting line drawn on the /work band, rendered on
 * the server at the line's first position so the page is whole without
 * script; the section instrument redraws it as the line is moved.
 */
export function SectionCut({ relief }: { relief: Relief }) {
  const { x0, x1 } = workSpan(relief);
  const p = cutStart(relief);
  const hills = relief.summits.map(({ x, p, sx, h, company }) => ({
    x,
    p,
    sx,
    h,
    company,
  }));
  const top = Math.max(8, ...relief.summits.map((s) => s.h));
  const section = cut(hills, p, x0, x1, top);
  return (
    <figure
      data-section
      data-hills={JSON.stringify(hills)}
      data-span={`${x0} ${x1} ${top}`}
      data-lanes={`${LANE_TOP} ${LANE_BOTTOM}`}
      data-p={p}
      className="m-0 mt-6"
    >
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <span className="caps text-ink-faint">
          Section A to B, along the cutting line
        </span>
        <span className="caps text-ink-soft tabular-nums" data-section-at>
          Northing {String(p).padStart(3, "0")}
        </span>
      </figcaption>
      <div className="relative mt-2">
        <svg
          aria-hidden
          viewBox={`0 0 ${CUT_W} ${CUT_H}`}
          preserveAspectRatio="none"
          className="block h-28 w-full overflow-visible sm:h-32"
        >
          <path data-cut-fill d={section.fill} className="fill-tint-3" />
          <path
            data-cut-line
            d={section.line}
            className="fill-none stroke-contour"
            strokeWidth="1.75"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`M0 108H${CUT_W}`}
            className="stroke-rule-strong"
            vectorEffect="non-scaling-stroke"
          />
          {yearTicks(relief, x0, x1).map((tick) => (
            <path
              key={tick.label}
              d={`M${tick.at * CUT_W} 108v6`}
              className="stroke-rule-strong"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        <div
          aria-hidden
          data-cut-labels
          className="pointer-events-none absolute inset-0"
        >
          {section.crests.map((c) => (
            <span
              key={c.company}
              className="halo absolute -translate-x-1/2 -translate-y-full font-serif text-sm whitespace-nowrap text-ink italic"
              style={{
                left: `${c.at * 100}%`,
                top: `${(crestY(c.h, top) / CUT_H) * 100}%`,
                marginTop: `-${c.row * 1.3}em`,
              }}
            >
              {c.company}
            </span>
          ))}
        </div>
      </div>
      <div className="relative mt-1 h-5" aria-hidden>
        {yearTicks(relief, x0, x1).map((tick) => (
          <span
            key={tick.label}
            className="caps absolute -translate-x-1/2 text-ink-faint tabular-nums"
            style={{ left: `${tick.at * 100}%` }}
          >
            {tick.label}
          </span>
        ))}
      </div>
      <ul data-cut-crests className="sr-only">
        {section.crests.map((c) => (
          <li key={c.company}>
            {c.company}, {c.h} months high on this line
          </li>
        ))}
      </ul>
      <div data-instrument="section" data-print="hide" />
    </figure>
  );
}

/** The cutting line drawn on the band, in sheet units: A at the west end, B at the east. */
export function CutMark({ relief }: { relief: Relief }) {
  const { x0, x1 } = workSpan(relief);
  const p = cutStart(relief);
  const y = screenY(p);
  return (
    <g data-cut-mark transform={`translate(0 ${y})`}>
      <path
        d={`M${x0} 0H${x1}`}
        className="stroke-revision"
        strokeWidth="1.5"
        strokeDasharray="10 5"
        vectorEffect="non-scaling-stroke"
      />
      <text
        x={x0 + 8}
        y={-6}
        className="halo fill-revision font-sans text-[11px] font-semibold"
      >
        A
      </text>
      <text
        x={x1 - 8}
        y={-6}
        textAnchor="end"
        className="halo fill-revision font-sans text-[11px] font-semibold"
      >
        B
      </text>
    </g>
  );
}
