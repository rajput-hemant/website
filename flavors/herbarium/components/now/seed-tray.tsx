import { stageAt, type Tray } from "@/flavors/herbarium/lib/tray";
import { cssVars } from "@/flavors/herbarium/lib/utils";

import { updateCategoryLabels } from "@/lib/data/labels";
import type { UpdateCategory } from "@/lib/data/types";
import { formatMonthYear } from "@/lib/format";

import { TrayScrubber } from "./tray-scrubber";

/** A leaf for each kind of entry, drawn pointing right from its node. */
const LEAVES: Record<UpdateCategory, string> = {
  work: "M0 0C4-3.2 10-3.4 15-.6C10 2 4 2 0 0Z",
  project: "M0 0C2-5 9-6 11-.5C9 4 2 4 0 0Z",
  learning: "M0 0C3-4.5 8-4.5 9.5 0C8 3.5 3 3.5 0 0Z",
  site: "M0 0C1-6 9-7.5 10.5-1.5C8.5 3 2 3 0 0Z",
  life: "M0 0C2-4 6.5-6 8.5-2.5C6.5 2 3 3 0 0Z",
};

/** The seed leaves are round whatever comes after them. */
const SEED_LEAF = "M0 0C1.5-3.5 6.5-3.5 7 0C6.5 3 1.5 3 0 0Z";

/** Where each part of a seedling stands (viewBox units, the soil at y 56). */
const SOIL = 56;
const NODES: readonly number[] = [48, 38, 28, 19];

function Pair({
  y,
  d,
  k,
  lean,
}: {
  y: number;
  d: string;
  k: number;
  lean: number;
}) {
  return (
    <g
      className="tp-part"
      style={cssVars({ "--k": String(k), "--o": `20px ${y}px` })}
    >
      <path d={d} transform={`translate(20.6 ${y}) rotate(${-18 - lean})`} />
      <path
        d={d}
        transform={`translate(19.4 ${y}) scale(-1 1) rotate(${-18 + lean})`}
      />
    </g>
  );
}

/**
 * One seedling, every stage drawn: the split seed, the seed leaves, three
 * pairs of true leaves in the entry's own leaf, and a bud. The tray's CSS
 * shows each part once the cell's stage (`--s`) reaches its own (`--k`).
 */
function Seedling({
  category,
  lean,
}: {
  category: UpdateCategory;
  lean: number;
}) {
  const leaf = LEAVES[category];
  const [n0 = 48, n1 = 38, n2 = 28, n3 = 19] = NODES;
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 40 60"
      className="tray-plant"
    >
      <g
        className="tp-part tp-seed"
        style={cssVars({ "--k": "1", "--o": `20px ${SOIL}px` })}
      >
        <path
          d={`M16.5 ${SOIL}c.6-2.6 3-3.4 3.5-.8M23.5 ${SOIL}c-.6-2.6-3-3.4-3.5-.8`}
        />
      </g>
      <g className="tp-stem">
        <path
          className="tp-part"
          style={cssVars({ "--k": "2", "--o": `20px ${SOIL}px` })}
          d={`M20 ${SOIL}V${n0}`}
        />
        <path
          className="tp-part"
          style={cssVars({ "--k": "3", "--o": `20px ${n0}px` })}
          d={`M20 ${n0}V${n1}`}
        />
        <path
          className="tp-part"
          style={cssVars({ "--k": "4", "--o": `20px ${n1}px` })}
          d={`M20 ${n1}V${n2}`}
        />
        <path
          className="tp-part"
          style={cssVars({ "--k": "5", "--o": `20px ${n2}px` })}
          d={`M20 ${n2}V${n3}`}
        />
      </g>
      <g className="tp-leaf">
        <Pair y={n0} d={SEED_LEAF} k={2} lean={lean} />
        <Pair y={n1} d={leaf} k={3} lean={lean} />
        <Pair y={n2} d={leaf} k={4} lean={-lean} />
        <Pair y={n3} d={leaf} k={5} lean={lean} />
      </g>
      <g
        className="tp-part tp-bud"
        style={cssVars({ "--k": "6", "--o": `20px ${n3}px` })}
      >
        <path d={`M20 ${n3}c-2.2-1.6-2.2-4.6 0-6.6c2.2 2 2.2 5 0 6.6Z`} />
      </g>
    </svg>
  );
}

/** A small, steady lean for a cell, from its id: no two seedlings stand alike. */
function leanOf(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ((Math.abs(h) % 9) - 4) * 1.5;
}

/**
 * The seed tray: every ledger entry sown in its own cell in the month it
 * was entered, oldest first, each grown as far as the months since then
 * carry it. Below the tray a scrubber turns the season back, so the tray
 * stands as it did in any month since the first sowing. Each cell is a
 * link to its line in the ledger. Server drawn; only the scrubber is script.
 */
export function SeedTray({ tray }: { tray: Tray }) {
  // A tray comes in rows of twelve (six to a row on a phone): the cells not
  // sown are left as bare soil.
  const spare = (12 - (tray.cells.length % 12)) % 12;
  return (
    <TrayScrubber from={tray.from} to={tray.to} total={tray.cells.length}>
      <ol className="seed-tray">
        {tray.cells.map((cell) => {
          const stage = stageAt(cell.sown, tray.to);
          return (
            <li
              key={cell.id}
              className="tray-cell"
              data-sown={cell.sown}
              data-stage={stage}
              style={cssVars({ "--s": String(stage) })}
            >
              <a href={`#entry-${cell.id}`} className="tray-cell__link">
                <span className="tray-cell__soil">
                  <Seedling category={cell.category} lean={leanOf(cell.id)} />
                </span>
                <time dateTime={cell.date} className="tray-cell__tag">
                  {formatMonthYear(cell.date).replace(" ", "\n")}
                </time>
                <span className="sr-only">
                  , {updateCategoryLabels[cell.category]}: {cell.text}
                </span>
              </a>
            </li>
          );
        })}
        {Array.from({ length: spare }, (_, i) => (
          <li key={`spare-${i}`} aria-hidden className="tray-cell">
            <span className="tray-cell__soil" />
          </li>
        ))}
      </ol>
    </TrayScrubber>
  );
}
