import type { UpdateCategory } from "@/lib/data/types";

/**
 * The field notes' symbols, drawn after the station model's cloud signs:
 * a heap for a project, a row of cells for work, a level layer for the
 * site, a hooked wisp for learning, and the sun for life.
 */
const PATHS: Record<UpdateCategory, string> = {
  project: "M3 17H21M6 17a6 6 0 0 1 12 0",
  work: "M2 16H22M4 16a3.5 3.5 0 0 1 7 0M13 16a3.5 3.5 0 0 1 7 0",
  site: "M2 10H22M2 15H22",
  learning: "M3 18C9 18 15 14 19 7M19 7c1.5-1.8 3.5-1 3 1",
  life: "M12 8a4 4 0 1 0 0.01 0ZM12 2V5M12 19V22M2 12H5M19 12H22M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2",
};

export function NoteSymbol({ category }: { category: UpdateCategory }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      focusable="false"
      className="nf-note-symbol"
    >
      <path d={PATHS[category]} />
    </svg>
  );
}
