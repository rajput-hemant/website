import {
  designations,
  missionState,
  stateLabels,
} from "@/flavors/mission/lib/flight";
import { PATCH_C, patchFor } from "@/flavors/mission/lib/patch";

import { getProjects, getSiteIdentity } from "@/lib/data";
import { ogDisplayUrl, renderOgImage } from "@/components/og/render";
import { ogFonts } from "@/components/og/theme";

/** Paper, the edition's light theme, in sRGB hex: the renderer has no light-dark(). */
const PAPER = {
  ground: "#f4f5f3",
  ink: "#121417",
  soft: "#474c54",
  faint: "#5c626b",
  signal: "#d2291d",
};

const C = PATCH_C;

/**
 * The patch drawn for the card: the same geometry as `MissionPatch`, with
 * its colours as attributes (the renderer applies no stylesheet) and the
 * lettering set beside it in the card's own type instead of on a path.
 */
function OgPatch({
  technologies,
  state,
  year,
  size,
}: {
  technologies: number;
  state: Parameters<typeof patchFor>[0]["state"];
  year: number | null;
  size: number;
}) {
  const patch = patchFor({ technologies, state, year, index: 0 });
  const stroke = (kind: "solid" | "dash" | "faint") =>
    kind === "dash"
      ? { stroke: PAPER.signal, strokeWidth: 1.1, strokeDasharray: "2.5 2.5" }
      : kind === "faint"
        ? { stroke: PAPER.faint, strokeWidth: 0.9, strokeDasharray: "1 2.2" }
        : { stroke: PAPER.ink, strokeWidth: 0.9 };
  return (
    <svg width={size} height={size} viewBox="0 0 120 120">
      <defs>
        <clipPath id="k">
          <circle cx={C} cy={C} r="44" />
        </clipPath>
      </defs>
      <circle
        cx={C}
        cy={C}
        r="58"
        fill="none"
        stroke={PAPER.ink}
        strokeWidth="2.4"
      />
      <circle
        cx={C}
        cy={C}
        r="44.5"
        fill="none"
        stroke={PAPER.ink}
        strokeWidth="0.8"
      />
      <circle cx="8.5" cy={C} r="1.6" fill={PAPER.signal} />
      <circle cx="111.5" cy={C} r="1.6" fill={PAPER.signal} />
      <g clipPath="url(#k)">
        <g transform={`rotate(-18 ${C} ${C})`}>
          {patch.orbits.map((orbit) => (
            <ellipse
              key={orbit.rx}
              cx={C}
              cy={C}
              rx={orbit.rx}
              ry={orbit.ry}
              fill="none"
              {...stroke(orbit.kind)}
            />
          ))}
          <circle cx={C} cy={C} r={patch.planet} fill={PAPER.ink} />
          {patch.orbits.map((orbit) =>
            orbit.front ? (
              <g key={orbit.rx}>
                <path
                  d={orbit.front}
                  fill="none"
                  stroke={PAPER.ground}
                  strokeWidth="3.4"
                />
                <path d={orbit.front} fill="none" {...stroke(orbit.kind)} />
              </g>
            ) : null
          )}
          {patch.craft ? (
            <circle
              cx={patch.craft.x}
              cy={patch.craft.y}
              r="3"
              fill={PAPER.signal}
              stroke={PAPER.ground}
              strokeWidth="1.4"
            />
          ) : null}
          {patch.decay ? (
            <g>
              <polyline
                points={patch.decay.points}
                fill="none"
                stroke={PAPER.signal}
                strokeWidth="1.2"
              />
              <circle
                cx={patch.decay.end.x}
                cy={patch.decay.end.y}
                r="1.8"
                fill={PAPER.signal}
              />
            </g>
          ) : null}
        </g>
      </g>
    </svg>
  );
}

const mono = {
  fontFamily: ogFonts.mono,
  fontSize: 22,
  letterSpacing: 3,
  textTransform: "uppercase",
} satisfies React.CSSProperties;

/** Every project gets a card. */
export async function projectImageParams() {
  return (await getProjects()).map((project) => ({ slug: project.slug }));
}

/**
 * A project's social card in Flight Plan: its patch on the left, and the
 * designation, name, objective and state on a Paper sheet under the signal
 * band. Every mark is a fact from the project.
 */
export async function renderProjectImage(slug: string) {
  const projects = await getProjects();
  const project = projects.find((item) => item.slug === slug);
  const site = await getSiteIdentity();
  const code = project ? (designations(projects).get(project.id) ?? "") : "";
  const state = project ? missionState[project.status] : "nominal";
  return renderOgImage(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: PAPER.ground,
        borderTop: `16px solid ${PAPER.signal}`,
        padding: "56px 72px",
        color: PAPER.ink,
        fontFamily: ogFonts.sans,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", marginRight: 64 }}>
        <OgPatch
          technologies={project?.stack.length ?? 0}
          state={state}
          year={project?.year ?? null}
          size={380}
        />
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flex: 1,
        }}
      >
        <div style={{ display: "flex", ...mono, color: PAPER.soft }}>
          <span style={{ color: PAPER.signal, marginRight: 18 }}>2.0</span>
          {`Mission ${code}`}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 96,
              lineHeight: 1,
              letterSpacing: -2.5,
            }}
          >
            {project?.name ?? site.name}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 24,
              fontSize: 32,
              lineHeight: 1.3,
              color: PAPER.soft,
            }}
          >
            {project?.tagline ?? ""}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            borderTop: `3px solid ${PAPER.ink}`,
            paddingTop: 16,
          }}
        >
          <span
            style={{
              display: "flex",
              ...mono,
              fontSize: 20,
              color: state === "inflight" ? PAPER.signal : PAPER.ink,
            }}
          >
            {[
              project?.year ? `Launched ${project.year}` : "",
              stateLabels[state],
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
          <span
            style={{
              display: "flex",
              marginTop: 8,
              fontFamily: ogFonts.mono,
              fontSize: 18,
              color: PAPER.soft,
            }}
          >
            {ogDisplayUrl(`/projects/${slug}`)}
          </span>
        </div>
      </div>
    </div>
  );
}
