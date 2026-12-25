import { cn, cssVars } from "@/flavors/darkroom/lib/utils";

import { LazyStripProgress } from "./lazy-strip-progress";
import { StepTime } from "./step-time";

export type Exposure = { id: string; label: string };

/**
 * The project's story as a test strip: one exposure per section across the
 * top, lightest to darkest, as a strip is stepped under the enlarger, and
 * then the parts of the page after them, five steps at least (`testStrip`).
 * The
 * section being read is the correct exposure, circled in wax. Each step
 * carries its time, which the enlarger head re-times as it rises. Each step is
 * a link to its section, so the strip is also the page's contents. The
 * strip is server-rendered with the first exposure marked; which section is
 * being read is followed by a small layer loaded after the page.
 */
export function TestStrip({
  exposures,
  unexposed = 0,
  className,
}: {
  exposures: readonly Exposure[];
  /** Steps left as blank paper, so the strip always shows its gradient. */
  unexposed?: number;
  className?: string;
}) {
  const total = exposures.length + unexposed;
  const last = Math.max(1, total - 1);
  const density = (i: number) => (0.08 + (i / last) * 0.62).toFixed(2);
  return (
    <nav
      aria-label="Exposures"
      data-print="hide"
      className={cn("test-strip", className)}
    >
      <ol className="perfs grid auto-cols-fr grid-flow-col gap-x-1 px-1.5 py-5">
        {exposures.map((step, i) => (
          <li key={step.id} className="min-w-0">
            <a
              href={`#${step.id}`}
              aria-current={i === 0 ? "step" : undefined}
              style={cssVars({
                "--density": density(i),
              })}
              className="test-step group relative grid h-full min-h-16 content-end gap-0.5 px-2.5 pt-7 pb-2"
            >
              <StepTime step={i} />
              <span className="relative w-fit edge text-[0.6875rem] text-inherit">
                {i + 1}
                <span aria-hidden> / {total}</span>
                <svg
                  aria-hidden
                  viewBox="0 0 100 60"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute -inset-x-2.5 -inset-y-2 h-[calc(100%+1rem)] w-[calc(100%+1.25rem)] overflow-visible"
                >
                  <path
                    pathLength={1}
                    className="grease"
                    d="M12 50C0 38 4 8 40 5c34-3 58 4 56 24-2 22-30 28-58 26C20 54 6 44 8 28"
                  />
                </svg>
              </span>
              <span className="relative truncate text-sm font-semibold max-sm:sr-only">
                {step.label}
              </span>
            </a>
          </li>
        ))}
        {Array.from({ length: unexposed }, (_, k) => (
          <li
            key={`unexposed-${k}`}
            aria-hidden
            data-unexposed
            className="test-step relative grid min-h-16 content-end px-2.5 pt-7 pb-2"
            style={cssVars({ "--density": density(exposures.length + k) })}
          >
            <span className="edge text-[0.6875rem] text-inherit">
              {exposures.length + k + 1} / {total}
            </span>
          </li>
        ))}
      </ol>
      <LazyStripProgress ids={exposures.map((step) => step.id)} />
    </nav>
  );
}
