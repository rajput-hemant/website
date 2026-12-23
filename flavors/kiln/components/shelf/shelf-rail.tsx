import { VesselPlate } from "@/flavors/kiln/components/vessel/vessel-plate";
import { catalogueNo, type Piece } from "@/flavors/kiln/lib/catalogue";
import { cssVars } from "@/flavors/kiln/lib/utils";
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

  return (
    <div className="rail-frame" style={cssVars({ "--tall": String(tall) })}>
      <div data-rail="" className="rail">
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
  );
}
