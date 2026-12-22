import { printStatus, separate, signatureOf } from "@/flavors/press/lib/proof";

import { getProjects, getSiteIdentity } from "@/lib/data";
import { pad2 } from "@/lib/pad2";
import { ogDisplayUrl, renderOgImage } from "@/components/og/render";
import { ogFonts } from "@/components/og/theme";

/** The paper proof in sRGB hex: the renderer has no light-dark() and no stylesheet. */
const PROOF = {
  stock: "#e7e8e4",
  sheet: "#f2f3f0",
  ink: "#2a4690",
  soft: "#4a5a86",
  pink: "#ff48b0",
  blue: "#3255a4",
  yellow: "#ffe800",
};

/** How far the pink plate prints out of register, in px. */
const MIS = 7;

const mono = {
  fontFamily: ogFonts.mono,
  fontSize: 20,
  letterSpacing: 3,
  textTransform: "uppercase",
} satisfies React.CSSProperties;

/** Every project gets a card. */
export async function projectImageParams() {
  return (await getProjects()).map((project) => ({ slug: project.slug }));
}

/** A word in two plates: pink set out of register under the blue. */
function TwoPlates({ text, size }: { text: string; size: number }) {
  const type = {
    fontSize: size,
    lineHeight: 1,
    letterSpacing: -size * 0.035,
  } satisfies React.CSSProperties;
  return (
    <div style={{ display: "flex", position: "relative" }}>
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: -MIS,
          top: MIS * 0.7,
          color: PROOF.pink,
          ...type,
        }}
      >
        {text}
      </div>
      <div style={{ display: "flex", color: PROOF.blue, ...type }}>{text}</div>
    </div>
  );
}

/**
 * A project's social card in Press Proof: the signature as a proof sheet
 * on the stock, its name in two plates out of register, the stamp, and a
 * control strip whose patches are the project's real split of P1 and P2
 * inks. Every mark is a fact from the project.
 */
export async function renderProjectImage(slug: string) {
  const projects = await getProjects();
  const project = projects.find((item) => item.slug === slug);
  const site = await getSiteIdentity();
  const sig = project ? signatureOf(projects, project.slug) : 0;
  const plates = separate(project?.stack ?? []);
  const stamp = project ? printStatus[project.status] : null;
  const patches = [
    ...plates.p1.map(() => PROOF.pink),
    ...plates.both.map(() => PROOF.ink),
    ...plates.p2.map(() => PROOF.blue),
  ].slice(0, 18);

  return renderOgImage(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        background: PROOF.stock,
        padding: 36,
        fontFamily: ogFonts.sans,
        color: PROOF.ink,
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flex: 1,
          background: PROOF.sheet,
          padding: "40px 56px",
          boxShadow: "0 2px 0 rgba(42,70,144,0.18)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderBottom: `2px solid ${PROOF.ink}`,
            paddingBottom: 12,
            ...mono,
          }}
        >
          <span style={{ display: "flex" }}>
            {sig > 0
              ? `Sig. ${pad2(sig)} of ${pad2(projects.length)} / Separations`
              : site.name}
          </span>
          <span style={{ display: "flex", color: PROOF.soft }}>
            {project?.year ? `First printed ${project.year}` : ""}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <TwoPlates text={project?.name ?? site.name} size={104} />
          <div
            style={{
              display: "flex",
              marginTop: 28,
              maxWidth: 860,
              fontSize: 32,
              lineHeight: 1.3,
              color: PROOF.soft,
            }}
          >
            {project?.tagline ?? ""}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex" }}>
              {patches.map((colour, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    width: 22,
                    height: 22,
                    marginRight: 6,
                    background: colour,
                  }}
                />
              ))}
            </div>
            <span
              style={{
                display: "flex",
                marginTop: 10,
                ...mono,
                fontSize: 16,
                color: PROOF.soft,
              }}
            >
              {`P1 ${plates.p1.length} / both ${plates.both.length} / P2 ${plates.p2.length} / ${ogDisplayUrl(`/projects/${slug}`)}`}
            </span>
          </div>
          {stamp ? (
            <div
              style={{
                display: "flex",
                border: `3px ${stamp.stamp === "dashed" ? "dashed" : "solid"} ${PROOF.blue}`,
                color: PROOF.blue,
                padding: "10px 18px 8px",
                transform: "rotate(-3deg)",
                textDecoration:
                  stamp.stamp === "struck" ? "line-through" : "none",
                ...mono,
                fontSize: 24,
              }}
            >
              {stamp.label}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
