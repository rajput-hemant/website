/**
 * The conventional signs a kit is keyed with in the legend: drawn marks from
 * the sheet's own vocabulary, assigned in order. Decorative: the kit's name
 * sits beside each.
 */
const SIGNS = [
  // Trig pillar.
  <path
    key="trig"
    d="M12 3L21 19H3Z"
    className="fill-none stroke-ink"
    strokeWidth="1.5"
  />,
  // Index contour.
  <path
    key="contour"
    d="M2 15C7 5 17 5 22 15"
    className="fill-none stroke-contour"
    strokeWidth="2"
  />,
  // Bench mark.
  <path
    key="bm"
    d="M12 4V18M5 18H19M12 4L7 12M12 4L17 12"
    className="fill-none stroke-ink"
    strokeWidth="1.5"
  />,
  // Spot height.
  <circle key="spot" cx="12" cy="12" r="3.5" className="fill-ink" />,
  // Boundary.
  <path
    key="boundary"
    d="M2 12H7M10 12H11M14 12H19M22 12H22"
    className="fill-none stroke-ink"
    strokeWidth="2"
    strokeLinecap="round"
  />,
  // Watercourse.
  <path
    key="water"
    d="M2 14C6 8 10 18 14 12S20 8 22 10"
    className="fill-none stroke-water"
    strokeWidth="2"
  />,
  // Revision.
  <path
    key="revision"
    d="M4 20L20 4M9 20L20 9"
    className="fill-none stroke-revision"
    strokeWidth="1.5"
  />,
  // Antiquity.
  <path
    key="antiquity"
    d="M5 19V9L12 4L19 9V19Z"
    className="fill-none stroke-ink"
    strokeWidth="1.5"
    strokeDasharray="3 2"
  />,
];

export function LegendSign({ index }: { index: number }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className="size-7 shrink-0 overflow-visible"
    >
      {SIGNS[index % SIGNS.length]}
    </svg>
  );
}
