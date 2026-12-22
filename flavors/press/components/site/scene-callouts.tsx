import { posesFor, type SceneRoute } from "@/flavors/press/lib/scene/poses";

import { getSiteIdentity } from "@/lib/data";

/**
 * The live press's callouts, the same words as the poster's: each sits at a
 * point on the press (the scene projects it there every frame the press
 * draws, `placeCallouts` in scene/world.tsx) with a leader out to the label
 * column. Hidden until the canvas is live; the poster carries its own.
 * Stacked over the fixed canvas (z 10), which would otherwise hide the
 * leaders where they cross the drums.
 */
export async function SceneCallouts({ route }: { route: SceneRoute }) {
  const pose = posesFor((await getSiteIdentity()).initials)[route];
  const [sheet = "", job = ""] = pose.slug.split("  /  ");
  const callouts = [
    { id: "p1", name: "P1 drum", note: "interface" },
    { id: "p2", name: "P2 drum", note: "systems" },
    { id: "sheet", name: sheet, note: job },
  ];
  return (
    <div
      aria-hidden
      data-press-callouts
      className="pointer-events-none invisible absolute inset-x-0 top-0 z-[11] aspect-[560/460] group-has-[[data-scene-live]]/fig:visible max-sm:hidden"
    >
      {callouts.map((c) => (
        <div
          key={c.id}
          data-callout={c.id}
          className="press-callout"
          style={{ visibility: "hidden" }}
        >
          <span className="press-callout-line" />
          <span className="press-callout-text slug">
            <b className="font-semibold text-ink">{c.name}</b>
            <br />
            {c.note}
          </span>
        </div>
      ))}
    </div>
  );
}
