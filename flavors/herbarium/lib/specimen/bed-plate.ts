import {
  BED_HALF_H,
  BED_SOIL,
  bedFit,
  bedShape,
  type BedPlant,
  type BedShape,
} from "./bed-layout";
import { decodeGrowth, growSpecimen, type Specimen } from "./grow";
import {
  FOCAL,
  K,
  plateParts,
  restYaw,
  VIEW,
  type PlateParts,
  type Projector,
} from "./plate";

/**
 * The bed's poster: the live bed's row drawn flat, at true size, rooted on
 * the same soil line and framed the way the scene frames it for a slot of
 * `aspect`, so the live bed takes its place without a jump. Each plant is
 * projected exactly as the scene's camera sees it (its turn, its place in
 * the row, the bed's scale and the view's pitch). The viewBox is the whole
 * frame, `aspect` wide by 1 high in focal units.
 */
export type BedPlate = {
  viewBox: string;
  plants: (PlateParts & { slug: string })[];
  /** The plants' shape, for framing the one plant the key leaves. */
  shape: BedShape;
  aspect: number;
};

function bedProjector(
  specimen: Specimen,
  at: number,
  scale: number,
  shift: number
): Projector {
  const yaw = restYaw(specimen.params.seed);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(VIEW.pitch);
  const sp = Math.sin(VIEW.pitch);
  const soil = -BED_HALF_H * BED_SOIL;
  return (p) => {
    const x = (at + cy * p.x + sy * p.z) * scale + shift;
    const y = p.y * scale + soil;
    const z = (-sy * p.x + cy * p.z) * scale;
    const y2 = cp * y - sp * z;
    const z2 = sp * y + cp * z;
    const depth = VIEW.distance - z2;
    return { u: (FOCAL * x) / depth, v: (FOCAL * y2) / depth, depth };
  };
}

/** The bed's row drawn for a slot of `aspect` (width over height). */
export function drawBed(plants: readonly BedPlant[], aspect: number): BedPlate {
  const grown = plants.flatMap((plant) => {
    const params = decodeGrowth(plant.board);
    return params ? [{ slug: plant.slug, specimen: growSpecimen(params) }] : [];
  });
  const shape = bedShape(grown.map((g) => g.specimen));
  const fit = bedFit(shape, BED_HALF_H, aspect, null, { scale: 0, x: 0 });
  const w = aspect * K;
  return {
    viewBox: `${-Math.round(w)} ${-K} ${Math.round(2 * w)} ${2 * K}`,
    plants: grown.map(({ slug, specimen }, i) => ({
      slug,
      ...plateParts(
        specimen,
        bedProjector(specimen, shape.xs[i] ?? 0, fit.scale, fit.x),
        "thumb",
        fit.scale,
        1
      ),
    })),
    shape,
    aspect,
  };
}

/**
 * The poster's own version of the bed drawing up round the one plant the
 * key leaves: a scale `k` about the soil and a shift, in viewBox units, that
 * carry the whole row's drawing to the scene's framing of that plant. The
 * camera's narrow field makes the projection all but linear at the plants'
 * depth, so one transform of the drawing matches it.
 */
export function bedFocus(
  shape: Readonly<BedShape>,
  aspect: number,
  focus: number | null
): { k: number; x: number; y: number } {
  if (focus === null) return { k: 1, x: 0, y: 0 };
  const all = bedFit(shape, BED_HALF_H, aspect, null, { scale: 0, x: 0 });
  const one = bedFit(shape, BED_HALF_H, aspect, focus, { scale: 0, x: 0 });
  const k = one.scale / all.scale;
  const toU = (FOCAL / VIEW.distance) * K;
  const soil = toU * BED_HALF_H * BED_SOIL * Math.cos(VIEW.pitch);
  return {
    k,
    x: toU * (one.x - k * all.x),
    y: (1 - k) * soil,
  };
}
