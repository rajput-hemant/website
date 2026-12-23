import { FigureNumbers } from "@/flavors/ringdown/components/harmonograph/figure-caption";
import {
  figureFor,
  trace,
  type Figure,
} from "@/flavors/ringdown/lib/harmonograph/figure";
import { figurePath } from "@/flavors/ringdown/lib/harmonograph/path";
import { cn } from "@/flavors/ringdown/lib/utils";

import type { Experience } from "@/lib/data/types";

/**
 * A role's own figure, made the way a plate's is: the pen's ratio steps
 * up from 2 : 1 with each of the role's highlights, the pen stays down
 * longer for each year it ran, and a role still running is lifted while
 * its swing is wide, as active work is. Deterministic from the role.
 */
export function roleFigure(
  role: Experience,
  index: number,
  today: Date
): Figure {
  const start = Number(role.startDate.slice(0, 4));
  const end = role.endDate
    ? Number(role.endDate.slice(0, 4))
    : today.getFullYear();
  return figureFor(
    {
      slug: role.id,
      name: role.company,
      status: role.endDate ? "archived" : "active",
      year: Number.isFinite(start) ? start : null,
      stack: role.highlights.length + 2,
      featured: false,
    },
    index,
    Number.isFinite(end) ? end : null
  );
}

/**
 * The role's figure on a small card beside its specification, drawn by
 * the pen as the role is read (a scroll-driven stroke, no script and no
 * frame loop), whole with motion off and on paper.
 */
export function RoleTrace({
  role,
  index,
  numeral,
  today,
  className,
}: {
  role: Experience;
  index: number;
  numeral: string;
  today: Date;
  className?: string;
}) {
  const figure = roleFigure(role, index, today);
  return (
    <figure className={cn("rd-spec-trace", className)}>
      <span aria-hidden className="rd-spec-trace-card rd-sheet">
        <svg
          viewBox="-116 -116 232 232"
          focusable="false"
          className="absolute inset-[8%] block size-[84%]"
        >
          <path
            d={figurePath(trace(figure))}
            pathLength={1}
            className="rd-trace-ink"
          />
        </svg>
      </span>
      <figcaption className="mt-3 grid gap-1 text-sm text-soft">
        <span className="label">
          Weight {numeral} · {role.company}, its swing
        </span>
        <FigureNumbers figure={figure} />
        <span>
          {figure.swings} swings, drawn as you read. The ratio steps up with
          each highlight; the pen stays down ten swings more for each year.
        </span>
      </figcaption>
    </figure>
  );
}
