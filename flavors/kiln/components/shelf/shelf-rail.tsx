import { FinishChip } from "@/flavors/kiln/components/catalogue/finish-chip";
import { VesselPlate } from "@/flavors/kiln/components/vessel/vessel-plate";
import {
  catalogueNo,
  finishesIn,
  type Piece,
} from "@/flavors/kiln/lib/catalogue";
import { cssVars } from "@/flavors/kiln/lib/utils";
import { finishes } from "@/flavors/kiln/lib/vessel/glaze";
import { drawPlate, STAGE_ASPECT } from "@/flavors/kiln/lib/vessel/plate";

import type { Project } from "@/lib/data/types";
import { ProjectList } from "@/components/semantic/showcase/project-list";

import { RailDeferred } from "./rail-deferred";

const statusWord: Record<Piece["status"], string> = {
  active: "In the kiln",
  maintained: "Fired, in use",
  archived: "Crazed, retired",
  wip: "Raw, drying",
  unknown: "Unrecorded",
};

/**
 * The studio shelf: one long plank scrolled sideways, every piece standing
 * on it at one millimetre scale in catalogue order. The list underneath is
 * the shared `ProjectList` (server rendered, every lot card a link); the
 * pots are its pictures. Once the page is idle, the driver turns the pot
 * nearest the middle round on the live wheel and raises its lot card.
 */
export function ShelfRail({
  projects,
  pieces,
}: {
  /** In catalogue order, the same order as `pieces`. */
  projects: readonly Project[];
  pieces: readonly Piece[];
}) {
  const plates = pieces.map((piece) => drawPlate(piece.params, 40));
  // The tallest pot sets the wall's height, so every pot stands on one plank.
  const tall = Math.max(120, ...plates.map((plate) => -plate.top + 14));
  const years = pieces.flatMap((p) => (p.year === null ? [] : [p.year]));
  const first = years.length > 0 ? Math.min(...years) : null;
  const last = years.length > 0 ? Math.max(...years) : null;
  const tallest = pieces.reduce<Piece | null>(
    (best, p) => (!best || p.height > best.height ? p : best),
    null
  );

  return (
    <>
      {/*
       * Over the shelf, so they are on the first screen with it: the
       * along-the-shelf keys and the position rule, both filled by the
       * driver, their room kept.
       */}
      <div className="rail-top" data-print="hide">
        <div data-rail-controls="" className="min-h-11 min-w-[13.5rem]" />
        <div data-rail-scale="" className="rail-scale-slot" />
      </div>
      <div className="rail-frame" style={cssVars({ "--tall": String(tall) })}>
        <div data-rail="" className="rail">
          {/* The shelf's own label, on the wall before the first pot (md up). */}
          <div className="rail-lead" aria-hidden>
            <p className="label">Shelf one, in catalogue order</p>
            <p className="rail-lead-count">
              {pieces.length} {pieces.length === 1 ? "piece" : "pieces"}
            </p>
            <p className="text-sm text-soft">
              {first !== null && last !== null
                ? first === last
                  ? `Thrown ${first}. `
                  : `Thrown ${first} to ${last}. `
                : null}
              {tallest
                ? `Tallest ${catalogueNo(tallest.n)}, H ${tallest.height} mm.`
                : null}
            </p>
            <ul className="rail-lead-finishes">
              {finishesIn(pieces).map((finish) => {
                const one = pieces.find((p) => p.finish === finish);
                return (
                  <li key={finish}>
                    {one ? <FinishChip piece={one} /> : null}
                    {finishes[finish].word}{" "}
                    <span className="text-faint figures">
                      {pieces.filter((p) => p.finish === finish).length}
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="rail-lead-hint label">
              Drag or scroll along the shelf <span>→</span>
            </p>
          </div>
          <ProjectList
            projects={projects}
            label="Pieces on the shelf, in catalogue order"
            className="rail-list"
            classNames={{
              item: "rail-item",
              link: "rail-card",
              name: "rail-name",
              tagline: "rail-tagline",
              year: "rail-year",
              status: "rail-status",
            }}
            statusLabel={(status) => statusWord[status]}
            renderExtra={(_, i) => {
              const piece = pieces[i];
              const plate = plates[i];
              if (!piece || !plate) return null;
              const reach = (plate.section.radius + 18) * 2;
              return (
                <>
                  <div
                    aria-hidden
                    className="rail-pot"
                    style={cssVars({
                      "--reach": String(Math.round(reach)),
                      "--span": String(Math.round(plate.span * 10) / 10),
                      "--wide": String(
                        Math.round(plate.span * STAGE_ASPECT * 10) / 10
                      ),
                    })}
                  >
                    <div className="rail-box">
                      <VesselPlate
                        plate={plate}
                        id={`rail-${piece.n}`}
                        className="rail-plate"
                      />
                      <div data-rail-slot="" className="rail-slot" />
                    </div>
                  </div>
                  <p className="rail-lot" aria-hidden>
                    {catalogueNo(piece.n)}
                  </p>
                  <p className="rail-caption">
                    {piece.form}, {piece.glaze.toLowerCase()}.{" "}
                    <span className="figures">
                      H {piece.height} mm, Ø {piece.diameter} mm
                    </span>
                  </p>
                </>
              );
            }}
          />
        </div>
        <RailDeferred
          boards={Object.fromEntries(pieces.map((p) => [p.slug, p.board]))}
          names={Object.fromEntries(
            pieces.map((p) => [p.slug, `${catalogueNo(p.n)}, ${p.name}`])
          )}
        />
      </div>
    </>
  );
}
