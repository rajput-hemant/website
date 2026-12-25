import * as React from "react";
import { HourNote } from "@/flavors/nephele/components/site/hour-note";
import {
  CH_C,
  CH_R,
  CH_SIZE,
  condensed,
  crossingsOf,
  EXP_MAX,
  EXP_MIN,
  EXP_REST,
  fogOf,
  KIND_NAMES,
  PER_EXPANSION,
  ratioOf,
  roundsOf,
  SOURCE,
  stateOf,
  tracksOf,
  type Drop,
  type TrackKind,
} from "@/flavors/nephele/lib/chamber";
import { spell } from "@/flavors/nephele/lib/collection";
import { UNREAD_CLOCK } from "@/flavors/nephele/lib/hour";
import { cssVars } from "@/flavors/nephele/lib/utils";

const Drops = ({ drops }: { drops: readonly Drop[] }) =>
  drops.map((p, i) => (
    <circle
      key={i}
      cx={p.x}
      cy={p.y}
      r={p.r}
      className="nf-ch-drop"
      style={cssVars({ "--d": String(p.d) })}
    />
  ));

/**
 * The cloud chamber: Wilson's jar seen from above, black velvet on its
 * floor and a lamp at its side, each study's track condensed across it
 * from the source at the rim. It stands expanded just past the threshold,
 * so every track shows; the piston (the slider, or drawing across the
 * jar) relaxes it, and the tracks evaporate, or expands it again, and
 * they condense from the source outward. "Expand again" does it in one
 * stroke. The kinds of track and what they stand for are in the key.
 */
export function CloudChamber({
  studies,
  works = [],
}: {
  studies: readonly {
    slug: string;
    title: string;
    year: number;
    status: string;
    tags: readonly string[];
  }[];
  /** The register's works, which cross the jar a few to an expansion. */
  works?: readonly {
    slug: string;
    name: string;
    year: number | null;
    status: string;
    href: string;
    state: string;
  }[];
}) {
  const tracks = tracksOf(studies);
  const crossings = crossingsOf(works);
  const rounds = works.length > 0 ? roundsOf(works.length) : 0;
  const fog = fogOf();
  const kinds = new Map<TrackKind, number>();
  for (const t of tracks) kinds.set(t.kind, (kinds.get(t.kind) ?? 0) + 1);
  const state = `${ratioOf(EXP_REST)}, ${stateOf(EXP_REST)}`;

  return (
    <figure
      className="nf-ch"
      data-chamber
      data-exp={EXP_REST}
      style={cssVars({ "--c": String(condensed(EXP_REST)) })}
      aria-labelledby="ch-caption"
    >
      <div className="nf-ch-jar" data-ch-surface>
        <svg
          aria-hidden
          focusable="false"
          viewBox={`0 0 ${CH_SIZE} ${CH_SIZE}`}
          className="nf-ch-svg"
        >
          <defs>
            <radialGradient id="nf-ch-floor" cx="50%" cy="50%" r="50%">
              <stop offset="0.6" className="nf-ch-stop-floor" />
              <stop offset="1" className="nf-ch-stop-edge" />
            </radialGradient>
            <linearGradient id="nf-ch-lamp" x1="0" x2="1" y1="0.5" y2="0.5">
              <stop offset="0" className="nf-ch-stop-lamp" stopOpacity="0.32" />
              <stop
                offset="0.45"
                className="nf-ch-stop-lamp"
                stopOpacity="0.06"
              />
              <stop offset="1" className="nf-ch-stop-lamp" stopOpacity="0" />
            </linearGradient>
            <clipPath id="nf-ch-floor-clip">
              <circle cx={CH_C} cy={CH_C} r={CH_R} />
            </clipPath>
          </defs>
          {/* The brass collar and the glass wall. */}
          <circle cx={CH_C} cy={CH_C} r={CH_R + 26} className="nf-ch-collar" />
          <circle cx={CH_C} cy={CH_C} r={CH_R + 10} className="nf-ch-wall" />
          <circle cx={CH_C} cy={CH_C} r={CH_R} fill="url(#nf-ch-floor)" />
          {Array.from({ length: 36 }, (_, k) => {
            const a = (k / 36) * Math.PI * 2;
            const r0 = CH_R + 15;
            const r1 = CH_R + (k % 3 === 0 ? 24 : 20);
            return (
              <path
                key={k}
                d={`M${(CH_C + Math.cos(a) * r0).toFixed(1)} ${(CH_C + Math.sin(a) * r0).toFixed(1)}L${(CH_C + Math.cos(a) * r1).toFixed(1)} ${(CH_C + Math.sin(a) * r1).toFixed(1)}`}
                className="nf-ch-tick"
              />
            );
          })}
          <g clipPath="url(#nf-ch-floor-clip)">
            {/* The lamp, swung round the jar to the side the station's sun is on. */}
            <rect
              x="0"
              y="0"
              width={CH_SIZE}
              height={CH_SIZE}
              fill="url(#nf-ch-lamp)"
              className="nf-ch-lamp"
            />
            <g className="nf-ch-fog">
              <Drops drops={fog} />
            </g>
            {crossings.map((ray) => (
              <g
                key={ray.slug}
                className="nf-ch-cross"
                data-kind={ray.kind}
                data-round={ray.round}
                data-on={ray.round === 0 ? "" : undefined}
              >
                <Drops drops={ray.drops} />
              </g>
            ))}
            {tracks.map((track) => (
              <g
                key={track.slug}
                className="nf-ch-track"
                data-kind={track.kind}
                data-track={track.slug}
              >
                <Drops drops={track.drops} />
                {track.rays.map((ray) => (
                  <g key={ray.tag} className="nf-ch-ray">
                    <Drops drops={ray.drops} />
                  </g>
                ))}
              </g>
            ))}
            {/* The names last, so their halo knocks out any ray under them. */}
            {crossings.map((ray, i) => {
              const work = works[i];
              if (!work) return null;
              return (
                <g
                  key={ray.slug}
                  className="nf-ch-cross"
                  data-label-round={ray.round}
                  data-on={ray.round === 0 ? "" : undefined}
                >
                  <text
                    x={ray.label.x}
                    y={ray.label.y}
                    textAnchor={ray.label.end}
                    className="nf-ch-name nf-ch-work"
                  >
                    {work.name}
                    {work.year ? (
                      <tspan className="nf-ch-year"> {work.year}</tspan>
                    ) : null}
                  </text>
                </g>
              );
            })}
            {tracks.map((track, i) => {
              const study = studies[i];
              if (!study) return null;
              return (
                <g
                  key={track.slug}
                  className="nf-ch-track"
                  data-track-label={track.slug}
                >
                  {track.rays.map((ray) => (
                    <text
                      key={ray.tag}
                      x={ray.x}
                      y={ray.y}
                      textAnchor={ray.end}
                      className="nf-ch-tag"
                    >
                      {ray.tag}
                    </text>
                  ))}
                  <text
                    x={track.label.x}
                    y={track.label.y}
                    textAnchor={track.label.end}
                    className="nf-ch-name"
                  >
                    {study.title}
                    <tspan className="nf-ch-year"> {study.year}</tspan>
                  </text>
                </g>
              );
            })}
          </g>
          {/* The source on its needle, through the wall. */}
          <path
            d={`M${SOURCE.x - 34} ${SOURCE.y}H${SOURCE.x - 2}`}
            className="nf-ch-needle"
          />
          <circle
            cx={SOURCE.x}
            cy={SOURCE.y}
            r="4.5"
            className="nf-ch-source"
          />
          {/* The clock the jar was read at, in its corner. */}
          <text
            x={CH_SIZE - 2}
            y={CH_SIZE - 6}
            textAnchor="end"
            className="nf-ch-clock"
            data-hour-clock
          >
            {UNREAD_CLOCK}
          </text>
          <path
            d={`M${CH_C - 150} ${CH_C - CH_R + 30}A${CH_R - 8} ${CH_R - 8} 0 0 1 ${CH_C + 60} ${CH_C - CH_R + 9}`}
            className="nf-ch-glint"
          />
        </svg>
      </div>
      <div className="nf-ch-controls">
        <label className="nf-ch-range">
          <span className="label">Draw the piston: the expansion</span>
          <input
            type="range"
            min={EXP_MIN}
            max={EXP_MAX}
            step={1}
            defaultValue={EXP_REST}
            aria-valuetext={state}
            data-ch-range
          />
        </label>
        <p className="nf-ch-gauge">
          <span className="figures" data-ch-ratio>
            {ratioOf(EXP_REST)}
          </span>
          <span className="text-sm text-soft" data-ch-state>
            {stateOf(EXP_REST)}
          </span>
        </p>
        <button type="button" className="nf-ch-expand" data-ch-expand>
          Expand again
        </button>
      </div>
      {rounds > 0 ? (
        <div className="nf-ch-caught" data-ch-rounds={rounds}>
          <p className="label">
            Caught on expansion{" "}
            <span className="figures" data-ch-round>
              1
            </span>{" "}
            of <span className="figures">{rounds}</span>
          </p>
          <ul aria-live="polite" className="nf-ch-caught-list">
            {works.map((work, i) => (
              <li
                key={work.slug}
                data-ch-caught={Math.floor(i / PER_EXPANSION)}
                hidden={i >= PER_EXPANSION}
              >
                <a href={work.href}>{work.name}</a>
                <span className="text-sm text-soft">
                  {work.year ? `${work.year}, ` : ""}
                  {work.state}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <figcaption id="ch-caption" className="nf-ch-caption">
        <span className="caption">
          The cloud chamber. Each study in the cabinet leaves its track from the
          source; each of its tags strikes a branch.
          {rounds > 0
            ? ` The register's works cross it from outside, as rays do, ${spell(PER_EXPANSION)} to an expansion: expand again to catch the next.`
            : ""}{" "}
          After C. T. R. Wilson, who began making clouds in a jar in 1895.
        </span>
        <span className="text-sm text-soft">
          <HourNote lead="The lamp at the station’s hour:" />
        </span>
        <span className="nf-ch-key">
          {[...kinds].map(([kind, n]) => (
            <span key={kind} data-kind={kind}>
              <span aria-hidden className="nf-ch-swatch" />
              {KIND_NAMES[kind]}
              {n > 1 ? ` (${n})` : ""}
            </span>
          ))}
          {rounds > 0 ? (
            <span data-kind="cross">
              <span aria-hidden className="nf-ch-swatch" />
              Long, from the wall: a work from the register (dense if running,
              curled if in progress, faint if archived)
            </span>
          ) : null}
        </span>
      </figcaption>
    </figure>
  );
}
