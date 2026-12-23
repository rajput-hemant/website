import {
  flatBase,
  type Cloud,
  type Puff,
} from "@/flavors/nephele/lib/atlas/cloud";
import {
  fitCloud,
  toU,
  toV,
  type Fit,
  type Shape,
} from "@/flavors/nephele/lib/atlas/frame";
import { DEFAULT_HOUR, lightAt } from "@/flavors/nephele/lib/atlas/light";
import { cn } from "@/flavors/nephele/lib/utils";

/** The page's shared filters and washes (in AtlasDefs). */
export const BILLOW = "nf-billow";
export const WISP = "nf-wisp";
export const SOFT = "nf-soft";
export const SKY = "nf-sky-grad";
export const ROUND = "nf-round";
export const FIBRE = "nf-fibre";

const r1 = (n: number) => Math.round(n * 10) / 10;

/** The plate's light: the morning sun the server draws every poster in. */
const POSTER_LIGHT = lightAt(DEFAULT_HOUR, false);
const LIGHT_U = (() => {
  const len = Math.hypot(POSTER_LIGHT.x, POSTER_LIGHT.y) || 1;
  return { u: POSTER_LIGHT.x / len, v: -POSTER_LIGHT.y / len };
})();

type Mass = {
  key: number;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  deg: number;
  fibrous: boolean;
};

/**
 * The share of a mass's radius the drawing fills: the live sky's billows
 * erode a mass's rim, so its visible edge stands inside the ellipsoid, and
 * the drawing keeps to that edge, not the ellipsoid's.
 */
const DRAWN = 0.88;

function massesOf(cloud: Cloud, fit: Fit): Mass[] {
  return (
    [...cloud.puffs]
      .map((p: Puff, key) => ({ p, key }))
      // Far masses first, so the near ones lie over them.
      .sort((a, b) => a.p.z - b.p.z)
      .map(({ p, key }) => ({
        key,
        cx: r1(toU(fit, p.x)),
        cy: r1(toV(fit, p.y)),
        rx: r1(p.rx * fit.scale * DRAWN),
        ry: r1(p.ry * fit.scale * DRAWN),
        deg: r1((-p.a * 180) / Math.PI),
        fibrous: p.fibrous === true,
      }))
  );
}

function Ellipse({
  m,
  dx,
  dy,
  sx,
  sy,
}: {
  m: Mass;
  dx: number;
  dy: number;
  sx: number;
  sy: number;
}) {
  return (
    <ellipse
      cx={r1(m.cx + dx * m.rx)}
      cy={r1(m.cy + dy * m.ry)}
      rx={r1(m.rx * sx)}
      ry={r1(m.ry * sy)}
      transform={m.deg ? `rotate(${m.deg} ${m.cx} ${m.cy})` : undefined}
    />
  );
}

/** Whether a nearer mass hides the point (u, v) of a farther one. */
function hidden(masses: Mass[], at: number, u: number, v: number) {
  for (let i = at + 1; i < masses.length; i++) {
    const m = masses[i];
    if (!m) continue;
    const t = (-m.deg * Math.PI) / 180;
    const du = u - m.cx;
    const dv = v - m.cy;
    const x = du * Math.cos(t) - dv * Math.sin(t);
    const y = du * Math.sin(t) + dv * Math.cos(t);
    if ((x / m.rx) ** 2 + (y / m.ry) ** 2 < 0.8) return true;
  }
  return false;
}

/**
 * One cloud as a plate draws it, from the same masses the live sky
 * marches through, in three washes laid one over another as a watercolour
 * is: the whole cloud in its shadow tone, darkening toward the base; the
 * lit face, every mass set a little toward the sun and softened so the
 * washes melt; and a highlight on each crown the nearer masses leave
 * open. One shared filter roughens the edges into smaller heaps. Heaped
 * clouds are cut flat at their base. Units are the frame's (1000 tall).
 */
export function CloudShape({
  cloud,
  shape,
  id,
  className,
}: {
  cloud: Cloud;
  shape: Shape;
  /** Unique on the page: the base clip's and washes' ids. */
  id: string;
  className?: string | undefined;
}) {
  const fit = fitCloud(cloud, shape);
  const masses = massesOf(cloud, fit);
  const wisp = cloud.genus === "cirrus";
  const flat = flatBase(cloud.genus);
  const clip = `${id}-base`;
  const shade = `${id}-shade`;
  const lit = `${id}-lit`;
  const lee = `${id}-lee`;
  const foot = `${id}-foot`;
  // A storm is drawn large enough to model as a whole: its lee flank turned
  // from the sun in shadow, and its flat base rain-dark under it.
  const modelled = cloud.genus === "cumulonimbus";
  const leftU = r1(toU(fit, cloud.box.x0));
  const rightU = r1(toU(fit, cloud.box.x1));
  const baseV = r1(toV(fit, cloud.box.y0));
  const topV = r1(toV(fit, cloud.box.y1));
  const cut = r1(toV(fit, cloud.base));
  const { u, v } = LIGHT_U;
  const crowns = wisp
    ? []
    : masses.filter(
        (m, i) =>
          !m.fibrous &&
          !hidden(masses, i, m.cx + u * 0.34 * m.rx, m.cy + v * 0.4 * m.ry)
      );
  // An anvil's streaming edge is roughened along the wind, not into heaps.
  const heaped = wisp ? masses : masses.filter((m) => !m.fibrous);
  const fibres = wisp ? [] : masses.filter((m) => m.fibrous);
  return (
    <g className={cn("nf-cloud", className)} data-genus={cloud.genus}>
      <linearGradient
        id={shade}
        gradientUnits="userSpaceOnUse"
        x1="0"
        x2="0"
        y1={topV}
        y2={baseV}
      >
        <stop offset="0" className="nf-stop-shade" />
        <stop offset="1" className="nf-stop-deep" />
      </linearGradient>
      <linearGradient
        id={lit}
        gradientUnits="userSpaceOnUse"
        x1="0"
        x2="0"
        y1={topV}
        y2={baseV}
      >
        <stop offset="0" className="nf-stop-lit" />
        <stop offset="0.62" className="nf-stop-litlow" />
        <stop offset="1" className="nf-stop-litlow nf-stop-fade" />
      </linearGradient>
      {modelled ? (
        <>
          <linearGradient
            id={lee}
            gradientUnits="userSpaceOnUse"
            x1={u >= 0 ? rightU : leftU}
            x2={u >= 0 ? leftU : rightU}
            y1="0"
            y2="0"
          >
            <stop offset="0" className="nf-stop-lee nf-stop-clear" />
            <stop offset="0.16" className="nf-stop-lee nf-stop-clear" />
            <stop offset="0.5" className="nf-stop-lee" />
            <stop offset="1" className="nf-stop-lee" />
          </linearGradient>
          <linearGradient
            id={foot}
            gradientUnits="userSpaceOnUse"
            x1="0"
            x2="0"
            y1={r1(cut - (cut - topV) * 0.3)}
            y2={cut}
          >
            <stop offset="0" className="nf-stop-foot nf-stop-clear" />
            <stop offset="1" className="nf-stop-foot" />
          </linearGradient>
        </>
      ) : null}
      {flat ? (
        <clipPath id={clip}>
          <rect x="0" y="0" width={fit.w} height={cut} />
        </clipPath>
      ) : null}
      <g filter={`url(#${wisp ? WISP : BILLOW})`}>
        <g clipPath={flat ? `url(#${clip})` : undefined}>
          <g className="nf-c-shade" fill={`url(#${shade})`}>
            {heaped.map((m) => (
              <Ellipse key={m.key} m={m} dx={0} dy={0} sx={1} sy={1} />
            ))}
          </g>
          <g
            className="nf-c-lit"
            fill={`url(#${lit})`}
            filter={`url(#${SOFT})`}
          >
            {heaped.map((m) => (
              <Ellipse
                key={m.key}
                m={m}
                dx={u * 0.24}
                dy={v * 0.3}
                sx={0.76}
                sy={0.7}
              />
            ))}
          </g>
          {modelled ? (
            <>
              <g className="nf-c-lee" fill={`url(#${lee})`}>
                {heaped.map((m) => (
                  <Ellipse key={m.key} m={m} dx={0} dy={0} sx={1} sy={1} />
                ))}
              </g>
              <g className="nf-c-foot" fill={`url(#${foot})`}>
                {heaped.map((m) => (
                  <Ellipse key={m.key} m={m} dx={0} dy={0} sx={1} sy={1} />
                ))}
              </g>
            </>
          ) : null}
          {wisp ? null : (
            <g className="nf-c-round" fill={`url(#${ROUND})`}>
              {heaped.map((m) => (
                <Ellipse key={m.key} m={m} dx={0} dy={0} sx={1} sy={1} />
              ))}
            </g>
          )}
          <g className="nf-c-high" filter={`url(#${SOFT})`}>
            {crowns.map((m) => (
              <Ellipse
                key={m.key}
                m={m}
                dx={u * 0.42}
                dy={v * 0.5}
                sx={0.4}
                sy={0.32}
              />
            ))}
          </g>
        </g>
      </g>
      {fibres.length > 0 ? (
        <g filter={`url(#${FIBRE})`} className="nf-c-fibres">
          <g className="nf-c-shade" fill={`url(#${shade})`}>
            {fibres.map((m) => (
              <Ellipse key={m.key} m={m} dx={0} dy={0} sx={1} sy={1} />
            ))}
          </g>
          <g className="nf-c-lit" fill={`url(#${lit})`}>
            {fibres.map((m) => (
              <Ellipse
                key={m.key}
                m={m}
                dx={u * 0.1}
                dy={v * 0.3}
                sx={0.92}
                sy={0.62}
              />
            ))}
          </g>
        </g>
      ) : null}
    </g>
  );
}

/** A plate in the register: the cloud alone in its own sky, square. */
export function PlateDrawing({
  cloud,
  id,
  className,
}: {
  cloud: Cloud;
  id: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 1000 1000"
      aria-hidden
      focusable="false"
      className={cn("nf-plate-drawing", className)}
    >
      <rect width="1000" height="1000" fill={`url(#${SKY})`} />
      <CloudShape cloud={cloud} shape="plate" id={id} />
    </svg>
  );
}

/**
 * The filters and washes every drawing on the page shares, written once:
 * a billow (noise that roughens a mass's edge into a heap of smaller
 * heaps, then softens it) and a wisp (stretched along the wind, for
 * cirrus); a softening for the washes laid over it; the sky of a plate.
 */
export function AtlasDefs() {
  return (
    <svg
      aria-hidden
      focusable="false"
      width="0"
      height="0"
      className="absolute size-0 overflow-hidden"
    >
      <defs>
        <filter
          id={BILLOW}
          x="-15%"
          y="-25%"
          width="130%"
          height="150%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.016"
            numOctaves="3"
            seed="4"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="38"
            xChannelSelector="R"
            yChannelSelector="G"
            result="rough"
          />
          <feGaussianBlur in="rough" stdDeviation="2.4" />
        </filter>
        <filter
          id={WISP}
          x="-10%"
          y="-60%"
          width="120%"
          height="220%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.003 0.05"
            numOctaves="3"
            seed="9"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="46"
            xChannelSelector="R"
            yChannelSelector="G"
            result="rough"
          />
          <feGaussianBlur in="rough" stdDeviation="5 1.6" />
        </filter>
        {/*
         * An anvil's fibres: noise stretched far along the wind tears the
         * downwind edge into streaks, softened more across than along.
         */}
        <filter
          id={FIBRE}
          x="-12%"
          y="-80%"
          width="124%"
          height="260%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.003 0.07"
            numOctaves="3"
            seed="13"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="48"
            xChannelSelector="R"
            yChannelSelector="G"
            result="rough"
          />
          <feGaussianBlur in="rough" stdDeviation="9 2.4" />
        </filter>
        <filter id={SOFT} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        {/*
         * Every mass is rounded the same way: lit where it faces the sun
         * (the poster's morning light), shading off toward its far side, so
         * the near heads stand out from the ones behind them.
         */}
        <radialGradient
          id={ROUND}
          cx="0.5"
          cy="0.5"
          r="0.5"
          fx={(0.5 + LIGHT_U.u * 0.26).toFixed(3)}
          fy={(0.5 + LIGHT_U.v * 0.3).toFixed(3)}
        >
          <stop offset="0" className="nf-stop-round-lit" />
          <stop offset="0.5" className="nf-stop-round-mid" />
          <stop offset="0.86" className="nf-stop-round-edge" />
          <stop offset="1" className="nf-stop-round-out" />
        </radialGradient>
        <linearGradient id={SKY} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" className="nf-stop-zenith" />
          <stop offset="1" className="nf-stop-horizon" />
        </linearGradient>
      </defs>
    </svg>
  );
}
