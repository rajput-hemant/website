import * as React from "react";
import { LensDrawing } from "@/flavors/lens/components/bench/lens-drawing";
import {
  formName,
  glassReadout,
  pad2,
  type Plate,
} from "@/flavors/lens/lib/optics";
import { focusDistances } from "@/flavors/lens/lib/rack";
import { cssVars } from "@/flavors/lens/lib/utils";

import type { Project } from "@/lib/data/types";
import { forwardTypes } from "@/lib/showcase/view-transition";
import { ProjectList } from "@/components/semantic/showcase/project-list";

/**
 * Rack focus: the projects as glass plates standing one behind another on
 * the optical axis. Scrolling the page pulls focus from plate to plate: the
 * one in focus is sharp, the rest fall away into blur and colour fringes.
 * A focus scale at the side reads the distance and the plate.
 *
 * It is all CSS: a scroll-driven animation runs `--focus` along the
 * section, and each plate works out its own depth, blur and fringe from
 * it, so nothing renders while the page is still. Without scroll timelines,
 * with reduced motion or with motion off, it is a plain column of plates.
 * The plates are the shared ProjectList, server rendered, every link in the
 * tab order; a focused plate comes forward and sharp on its own.
 */
export function Rack({
  projects,
  plates,
  head,
  empty,
}: {
  projects: readonly Project[];
  plates: readonly Plate[];
  /** The page's title block, set at the top left of the stage. */
  head: React.ReactNode;
  /** In place of plates: the empty rack (the 404). */
  empty?: React.ReactNode;
}) {
  const bySlug = new Map(plates.map((plate) => [plate.slug, plate]));
  const count = Math.max(1, empty ? 1 : projects.length);
  const distances = focusDistances(count);

  return (
    <section
      aria-label="Rack focus"
      data-rack
      className="rack"
      style={cssVars({ "--count": String(count) })}
    >
      <div className="rack-stage">
        <div className="rack-head">{head}</div>
        <div className="rack-depth">
          {empty ?? (
            <ProjectList
              projects={projects}
              label="Plates"
              className="rack-plates"
              classNames={{
                item: "rack-plate",
                link: "rack-link",
                name: "rack-name",
                tagline: "rack-tagline",
                year: "sr-only",
                status: "sr-only",
              }}
              transitionTypes={forwardTypes()}
              renderExtra={(project) => {
                const plate = bySlug.get(project.slug);
                if (!plate) return null;
                return (
                  <PlateFace
                    plate={plate}
                    of={projects.length}
                    year={project.year}
                  />
                );
              }}
            />
          )}
        </div>
        <FocusScale distances={distances} labels={plates.map((p) => p.n)} />
      </div>
      <div aria-hidden className="rack-stops">
        {(empty ? [null] : plates).map((plate, i) => (
          <span
            key={plate?.slug ?? "empty"}
            id={plate ? `focus-${plate.slug}` : undefined}
            className="rack-stop"
            style={cssVars({ "--i": String(i) })}
          />
        ))}
      </div>
    </section>
  );
}

/**
 * Everything on a plate besides its link: the number, the glass's
 * readout, the lens it is cut as, and the registration marks. Decorative:
 * the link carries the name, tagline, year and state.
 */
function PlateFace({
  plate,
  of,
  year,
}: {
  plate: Plate;
  of: number;
  year: number | null;
}) {
  return (
    <div aria-hidden className="rack-face">
      <span className="rack-corner" data-corner="tl" />
      <span className="rack-corner" data-corner="tr" />
      <span className="rack-corner" data-corner="bl" />
      <span className="rack-corner" data-corner="br" />
      <span className="rack-number micro">
        Plate {pad2(plate.n)} / {pad2(of)}
      </span>
      <span className="rack-readout micro normal-case">
        {glassReadout(plate.glass)}
      </span>
      <LensDrawing form={plate.form} className="rack-lens overflow-visible" />
      <span className="rack-foot micro">
        {plate.glass.name} · {formName(plate.form)}
        {year !== null ? ` · ${year}` : ""}
      </span>
    </div>
  );
}

/**
 * The focus scale: distances down the side, nearest at the top, and the
 * index that slides with `--focus`. Decorative: the plates are the list.
 */
function FocusScale({
  distances,
  labels,
}: {
  distances: readonly string[];
  labels: readonly number[];
}) {
  return (
    <div aria-hidden className="rack-scale">
      <span className="rack-scale-unit micro">m</span>
      <ol className="rack-scale-marks">
        {distances.map((distance, i) => (
          <li
            key={distance}
            className="rack-scale-mark"
            style={cssVars({ "--i": String(i) })}
          >
            <span className="figure">{distance}</span>
            <span className="micro">
              {labels[i] !== undefined ? pad2(labels[i]) : "--"}
            </span>
          </li>
        ))}
      </ol>
      <span className="rack-scale-index" />
    </div>
  );
}
