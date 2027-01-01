import { drawBed } from "@/flavors/herbarium/lib/specimen/bed-plate";

/** The slot's shape (width over height), the same at every width. */
export const BED_ASPECT = 3;

/**
 * The bed's poster: the row drawn flat at true size on its soil. Loaded
 * apart from the page's own script (`specimen/lazy-drawn.tsx`), so the
 * grower is not in any page's first load.
 */
export function BedPoster({
  plants,
}: {
  plants: readonly { slug: string; board: string }[];
}) {
  const plate = drawBed(plants, BED_ASPECT);
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox={plate.viewBox}
      preserveAspectRatio="xMidYMid meet"
      className="plate bed-poster"
    >
      <g className="bed-poster__row">
        {plate.plants.map((plant) => (
          <g
            key={plant.slug}
            data-slug={plant.slug}
            className="bed-poster__plant"
          >
            {plant.lines.map((line) => (
              <path
                key={line.tone}
                d={line.d}
                data-tone={line.tone}
                className="line"
              />
            ))}
            {plant.stems.map((stem) => (
              <path
                key={stem.width}
                d={stem.d}
                strokeWidth={stem.width}
                className="stem"
              />
            ))}
            {plant.blades.map((blade, i) => (
              <path
                key={i}
                d={blade.d}
                data-tone={blade.tone}
                className="blade"
              />
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}
