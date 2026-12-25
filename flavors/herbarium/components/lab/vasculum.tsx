import Link from "next/link";
import type { Cutting } from "@/flavors/herbarium/lib/cuttings";
import { plateOfBoard } from "@/flavors/herbarium/lib/specimen/plate";

import { labStatusLabels } from "@/lib/data/labels";

import { Plate } from "../specimen/plate";
import { VasculumBolt } from "./vasculum-bolt";

/**
 * The vasculum: the collector's tin that carries cuttings back from the
 * field, here holding every experiment in the glasshouse as a cutting grown
 * from its own data (`cuttingOf`). Shut, its brass plate says how many it
 * holds and from which seasons; slide its bolt and the door drops forward
 * (and stays in view, foreshortened under the tin) on a dark enamelled
 * inside where the cuttings lie on damp paper, each with a tie-on tag: its title, year and condition,
 * the tags it was raised with, and the way to its frame. Server drawn; the
 * bolt is the only script.
 */
export function Vasculum({
  cuttings,
  seasons,
}: {
  cuttings: readonly Cutting[];
  seasons: string;
}) {
  const contentsId = "vasculum-contents";
  const count = `${cuttings.length} ${cuttings.length === 1 ? "cutting" : "cuttings"}`;
  return (
    <section aria-labelledby="vasculum-heading" className="vasculum-wrap">
      <h2 id="vasculum-heading" className="label">
        The vasculum &middot; brought in from the field
      </h2>
      <VasculumBolt contentsId={contentsId}>
        <div className="vasculum__tin">
          <div className="vasculum__inside">
            <ul id={contentsId} className="vasculum__contents">
              {cuttings.map((cutting) => {
                const drawing = plateOfBoard(cutting.board, "thumb");
                return (
                  <li key={cutting.slug} className="cutting">
                    <span aria-hidden className="cutting__plant">
                      {drawing ? <Plate drawing={drawing} /> : null}
                    </span>
                    <Link
                      href={`/lab/${cutting.slug}`}
                      className="cutting__tag"
                    >
                      <span className="label">
                        {cutting.year} &middot; {cutting.condition} &middot;{" "}
                        {labStatusLabels[cutting.status]}
                      </span>
                      <span className="cutting__title">{cutting.title}</span>
                      <span className="cutting__tags">
                        Raised with {cutting.tags.join(", ")}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
          {/* The door, dropped open on its hinge, lies forward under the tin. */}
          <span aria-hidden className="vasculum__flap" />
          <div className="vasculum__door">
            <span className="vasculum__plate">
              <span>Glasshouse</span>
              <span>
                {count}
                {seasons ? `, ${seasons}` : ""}
              </span>
            </span>
          </div>
        </div>
      </VasculumBolt>
    </section>
  );
}
