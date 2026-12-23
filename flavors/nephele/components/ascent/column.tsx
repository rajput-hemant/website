import * as React from "react";
import { OnThePlate, SkyStage } from "@/flavors/nephele/components/atlas/sky";
import {
  CEILING,
  ETAGES,
  levelOf,
  reading,
  ringGroups,
} from "@/flavors/nephele/lib/ascent";
import {
  plateOf,
  type Cloud,
  type CloudSource,
} from "@/flavors/nephele/lib/atlas/cloud";
import { ascentZoom } from "@/flavors/nephele/lib/atlas/frame";
import { cn, cssVars } from "@/flavors/nephele/lib/utils";

/** The tape's zoom for the cloud met first, so the first paint is already true. */
const ascentZoomOf = (clouds: readonly Cloud[], index: number) => {
  const cloud = clouds.find((c) => c.index === index);
  return cloud ? ascentZoom(cloud) : 1;
};

const KM = Array.from({ length: CEILING + 1 }, (_, km) => km);

/**
 * The altimeter's tape and the air it measures: a kilometre scale up the
 * window's margin, the étages ruled across the column, the ground below
 * the first kilometre, and a small ring at each plate's level (plates met
 * within a kilometre of each other share one, so no ring covers another). The whole
 * layer is drawn once with its 0 km line on the reading line and slides
 * down by the altitude (`--alt-km` on the column), so the scale, the
 * étage lines and the ground pass downward as the reader climbs.
 */
export function Air({ clouds }: { clouds: readonly Cloud[] }) {
  return (
    <div className="nf-air" aria-hidden>
      <div className="nf-earth" />
      {ETAGES.slice(1).map((etage) => (
        <span
          key={etage.name}
          className="nf-etage-line"
          style={cssVars({ "--at": String(etage.from) })}
        >
          <span>{etage.name}</span>
          <span className="figures">from {etage.from} km</span>
        </span>
      ))}
      <span
        className="nf-etage-line nf-tropopause"
        style={cssVars({ "--at": String(CEILING) })}
      >
        <span>Tropopause</span>
        <span className="figures">{CEILING} km</span>
      </span>
      <span className="nf-tape" />
      {KM.map((km) => (
        <span
          key={km}
          className="nf-tape-km figures"
          style={cssVars({ "--at": String(km) })}
        >
          {km}
        </span>
      ))}
      {ringGroups(
        clouds.map((c) => ({ index: c.index, level: levelOf(c) }))
      ).map((g) => (
        <span
          key={g.members[0]?.index ?? 0}
          className="nf-tape-plate"
          style={cssVars({ "--at": g.at.toFixed(2) })}
        >
          {g.members.map((m, i) => (
            <React.Fragment key={m.index}>
              {i > 0 ? <span className="nf-tape-sep">·</span> : null}
              <span data-plate={m.index}>{plateOf(m.index)}</span>
            </React.Fragment>
          ))}
        </span>
      ))}
    </div>
  );
}

/**
 * The column of air: the window the reader climbs in. The sky's colour
 * deepens with altitude, the tape slides past the altimeter's reading,
 * and the stage in the middle holds the cloud of the band in hand (drawn,
 * and live when the scene is up), sinking as the reader climbs past it.
 * All of it is aria-hidden: the bands beside it carry every name, level
 * and classification as text.
 */
export function Column({
  sources,
  clouds,
  first,
  className,
}: {
  sources: readonly CloudSource[];
  clouds: readonly Cloud[];
  /** The board index of the cloud met first (the one on the first paint). */
  first: number;
  className?: string;
}) {
  return (
    <div
      data-ascent-column
      className={cn("nf-sky nf-column", className)}
      style={cssVars({
        "--alt-km": "0",
        "--alt": "0",
        "--nf-zoom": ascentZoomOf(clouds, first).toFixed(3),
      })}
    >
      <Air clouds={clouds} />
      <div className="nf-column-stage">
        <SkyStage
          sources={sources}
          clouds={clouds}
          focus={first}
          route="projects"
          idPrefix="ascent"
          shape="ascent"
          className="nf-ascent-stage"
        />
      </div>
      <div aria-hidden className="nf-altimeter">
        <span className="nf-altimeter-needle" />
        <span className="nf-altimeter-value figures" data-ascent-reading>
          {reading(0)}
        </span>
        <span className="nf-altimeter-etage" data-ascent-etage>
          The station
        </span>
      </div>
      {clouds.length > 0 ? (
        <div aria-hidden className="nf-column-caption">
          <OnThePlate clouds={clouds} focus={first} />
        </div>
      ) : null}
    </div>
  );
}
