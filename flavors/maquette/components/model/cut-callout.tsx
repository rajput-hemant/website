import type { PosterFrame } from "@/flavors/maquette/components/site/scene-poster";
import { cutBay, toolsAt } from "@/flavors/maquette/lib/section";

import { pad2 } from "@/lib/pad2";

/** The section's stage: 16 by 11, and 6 by 5 on a phone (`stageClassName` below). */
export const CUT_FRAMES: readonly PosterFrame[] = [
  { aspect: 16 / 11, className: "max-sm:hidden" },
  { aspect: 6 / 5, className: "sm:hidden" },
];

/**
 * The note over the section's cut: the bay the plane is cutting and the
 * tool in each of its rows (an open bay where the stack runs out). The
 * scene pins it over the cut face's top edge; the poster draws it there.
 */
export function CutCallout({
  cut,
  tools,
  cols,
  rows,
}: {
  cut: number;
  tools: readonly string[];
  cols: number;
  rows: number;
}) {
  const col = cutBay(cut, cols);
  return (
    <span className="ml-2 inline-grid -translate-y-full gap-0.5 rounded-[2px] bg-raise/90 px-2 py-1 text-xs whitespace-nowrap text-ink shadow-vitrine">
      <span className="num">Bay {pad2(col + 1)}</span>
      {toolsAt(tools, col, cols, rows).map((tool, r) => (
        <span key={r}>{tool ?? "Open bay"}</span>
      ))}
    </span>
  );
}
