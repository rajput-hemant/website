/**
 * The stone plan (resume) as a small garden of its own, for the live
 * scene: one stone per skill group, in the same seats and at the same
 * size as the drawn plan, raked round and seen from above at a slant,
 * from whichever side the visitor has turned it to. Plain numbers; the
 * drawn plan, the scene and the stones' names all place through them.
 */

import { planStone } from "@/flavors/raking/lib/water-clock";

import { BAND } from "./field";
import { makeFrame, type Frame, type Vec3 } from "./frame";
import { hashString } from "./hash";
import type { Placed } from "./layout";
import { lightAt } from "./light";
import type { StoneForm, StoneSource } from "./stones";

/** The drawn sheet's side (100 units) on the gravel, metres. */
export const PLAN_SIZE = 2.6;
/** The live plan's field of view, degrees. */
export const PLAN_FOV = 26;
/** How high the eye stands over the plan: degrees above the gravel. */
export const PLAN_ELEVATION = 56;

/** Height for each form, as a share of the stone's radius on the plan. */
const HEIGHT: Record<StoneForm, number> = {
  standing: 1.25,
  arching: 0.9,
  flat: 0.42,
  reclining: 0.38,
};

/**
 * The plan's stones on the gravel: a group's seat and size come from the
 * drawn plan (sheet units to metres, the sheet's centre at the origin);
 * its form from its rank by size, the largest standing, the next arching,
 * the rest lying flat or reclining by their name. Each source's `stack` is
 * the group's count of skills.
 */
export function planStones(sources: readonly StoneSource[]): Placed[] {
  const ranked = sources
    .map((s, i) => ({ i, n: s.stack }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .map((r) => r.i);
  return sources.map((source, index) => {
    const at = planStone(source.slug, source.stack, index);
    const r = (at.r / 100) * PLAN_SIZE;
    const seed = Math.abs(hashString(`${source.slug}#plan`));
    const rank = ranked.indexOf(index);
    const form: StoneForm =
      rank === 0
        ? "standing"
        : rank === 1
          ? "arching"
          : seed % 2 === 0
            ? "flat"
            : "reclining";
    return {
      index,
      slug: source.slug,
      name: source.name,
      status: source.status,
      year: null,
      form,
      // The drawn plan's inner ring is 0.92 by 0.78 of the radius.
      rx: r * 0.92,
      rz: r * 0.78,
      height: r * HEIGHT[form],
      angle: 0,
      seed: seed % 1_000_000,
      featured: rank === 0,
      x: ((at.x - 50) / 100) * PLAN_SIZE,
      z: ((at.y - 50) / 100) * PLAN_SIZE,
      group: 0,
    };
  });
}

/** How far the eye stands from the plan's centre, so the whole sheet shows. */
export function planReach(): number {
  // The sheet turns under the eye: fit the circle round it, and the rings.
  const radius = PLAN_SIZE * 0.5 + BAND * 0.5;
  const tanHalf = Math.tan((PLAN_FOV * Math.PI) / 360);
  return radius / tanHalf;
}

/**
 * Where the eye stands for a turn of `turn` degrees: turned clockwise, the
 * plan's east side comes round to the near edge, so the eye goes east.
 * Writes into `out`, so the scene can call it on every frame of a turn.
 */
export function planEye(
  turn: number,
  reach: number,
  out: [number, number, number]
): [number, number, number] {
  const a = (turn * Math.PI) / 180;
  const el = (PLAN_ELEVATION * Math.PI) / 180;
  const flat = Math.cos(el) * reach;
  out[0] = Math.sin(a) * flat;
  out[1] = Math.sin(el) * reach;
  out[2] = Math.cos(a) * flat;
  return out;
}

/** The plan seen from a turn: a square plate, the eye on its slant. */
export function planFrame(turn = 0): Frame {
  const reach = planReach();
  const eye = planEye(turn, reach, [0, 0, 0]);
  const target: Vec3 = [0, 0, 0];
  const frame = makeFrame(
    "wide",
    1,
    PLAN_FOV,
    [eye[0], eye[1], eye[2]],
    target
  );
  return {
    ...frame,
    overhead: true,
    // Past the sheet the gravel fades into the page.
    fogNear: reach * 1.12,
    fogFar: reach * 1.7,
  };
}

/**
 * A light turned with the plan: the plan is turned like a model on a table,
 * so the light keeps its side to the eye and the stones keep the same lit
 * faces and shadows, by day and by moonlight, whichever side they are seen
 * from. Turned about the vertical by `turn` degrees, as `planEye` turns the
 * eye. Writes into `out`, so the scene can call it on every frame of a turn.
 */
export function planLight(
  dir: Vec3,
  turn: number,
  out: [number, number, number]
): [number, number, number] {
  const a = (turn * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const x = dir[0];
  const z = dir[2];
  out[0] = x * c + z * s;
  out[1] = dir[1];
  out[2] = z * c - x * s;
  return out;
}

/** A skill group as a plan stone's source: its id, and its count of skills. */
export function planSources(
  groups: readonly { id: string; items: readonly string[] }[]
): StoneSource[] {
  return groups.map((g) => ({
    slug: g.id,
    name: "",
    status: "",
    year: null,
    stack: g.items.length,
    featured: false,
  }));
}

/** The key a drawn plan's light goes by: its hour and whether it is night. */
export const planLightKey = ({ hour, dark }: { hour: number; dark: boolean }) =>
  `${dark ? "moon" : "sun"}@${hour}`;

/**
 * How strongly the drawn plan's rows should read under an hour's light, as
 * a share of the drawing's own stroke: the live gravel's rows stand out
 * most when the light is low and across them, and fade toward noon. Fitted
 * to the live plan's row contrast (light low: about 0.73; noon: about 0.49;
 * by moonlight, when the drawing's own strokes are paler, above 1).
 */
export function planRowStrength(hour: number, dark: boolean): number {
  const light = lightAt(hour, dark);
  const across = Math.abs(light.dir[2]);
  const strength = dark
    ? (1.6 + 5 * across) / 3.05
    : (2.1 + 3.5 * Math.cos((light.elevation * Math.PI) / 180)) / 7.45;
  return Math.round(strength * 100) / 100;
}
