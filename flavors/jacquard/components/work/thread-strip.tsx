import { cn } from "@/flavors/jacquard/lib/utils";
import { yarnClass, type Loom } from "@/flavors/jacquard/lib/weave";

const pct = (n: number) => `${(n * 100).toFixed(3)}%`;

/**
 * The threads, compact, as the reading head of /work: one fine band per role
 * on the month axis, with the carries between them. It stays at the top of
 * the page on wide screens; `ThreadReader` thickens the band of the entry
 * being read and moves the scrubber along its months. Decoration over the
 * entries below, which say the same in words.
 */
export function ThreadStrip({ loom }: { loom: Loom }) {
  const n = loom.rows.length;
  return (
    <div aria-hidden className="thread-strip relative">
      <div className="relative">
        <ol className="relative grid">
          {loom.rows.map((row) => (
            <li
              key={row.role.id}
              data-strip-role={row.role.id}
              className={cn("strip-row relative h-5", yarnClass[row.yarn])}
            >
              <span
                className="strip-name absolute top-1/2 z-10 -translate-y-1/2 rounded-[2px] bg-ground font-mono text-[0.625rem] leading-none tracking-[0.04em] whitespace-nowrap text-ink-soft"
                style={
                  row.start > 0.5
                    ? {
                        right: `calc(${pct(1 - row.start)} + 0.375rem)`,
                        paddingInline: "0.125rem",
                      }
                    : {
                        left: `calc(${pct(row.start + row.length)} + 0.375rem)`,
                        paddingInline: "0.125rem",
                      }
                }
              >
                {row.role.company}
              </span>
              <i
                className="strip-band yarn absolute top-1/2 h-[3px] -translate-y-1/2 rounded-[2px]"
                style={{ left: pct(row.start), width: pct(row.length) }}
              />
            </li>
          ))}
        </ol>
        <svg
          viewBox={`0 0 100 ${n}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full overflow-visible"
        >
          {loom.carries.map((carry) => {
            const from = loom.rows[carry.from];
            const to = loom.rows[carry.to];
            if (!from || !to) return null;
            const x1 = (from.start + from.length) * 100;
            const x2 = to.start * 100;
            const y1 = carry.from + 0.5;
            const y2 = carry.to + 0.5;
            const bend = Math.max(1, Math.abs(x2 - x1) * 0.5 + 0.8);
            return (
              <path
                key={`${carry.from}-${carry.to}`}
                className={cn("fill-none stroke-(--y)", yarnClass[carry.yarn])}
                strokeWidth="2"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                d={`M${x1 - 1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2 + 1} ${y2}`}
              />
            );
          })}
        </svg>
        <i
          data-scrubber
          className="scrubber absolute top-0 bottom-0 w-px bg-madder"
        />
      </div>
      <div className="relative mt-1 h-5 border-t border-rule font-mono text-[0.5625rem] tracking-[0.06em] text-ink-faint uppercase">
        <span className="absolute top-1 left-0">{loom.from}</span>
        {loom.years.map((tick) => (
          <span
            key={tick.year}
            className="absolute top-1 -translate-x-1/2"
            style={{ left: pct(tick.at) }}
          >
            {tick.year}
          </span>
        ))}
        <span className="absolute top-1 right-0">Now</span>
      </div>
    </div>
  );
}
