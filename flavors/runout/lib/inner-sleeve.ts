/**
 * The record in the liner notes' inner sleeve: the repertoire pressed as
 * one disc, a band per skill group, outermost first, each as wide as the
 * group is long (never thinner than a third of an even share). Sliding the
 * disc out of its sleeve carries each band past the sleeve's mouth in
 * turn, and the readout names the one there. Distances are in the disc's
 * own units: 500 is its edge.
 */
export const DISC: Readonly<
  Record<"edge" | "outer" | "inner" | "label" | "land" | "pitch", number>
> = {
  edge: 500,
  outer: 478,
  inner: 196,
  label: 168,
  land: 9,
  pitch: 7,
};

/** The disc's width as a share of the sleeve's, and how far it travels out, in its own widths (CSS matches both). */
export const SLIDE: Readonly<Record<"size" | "travel", number>> = {
  size: 0.92,
  travel: 1.04,
};

export type DiscBand = {
  title: string;
  items: readonly string[];
  outer: number;
  inner: number;
};

/** The repertoire's groups as bands, with no empty group. */
export function repertoireBands(
  groups: readonly { title: string; items: readonly string[] }[]
): DiscBand[] {
  const { outer, inner, land } = DISC;
  const shown = groups.filter((g) => g.items.length > 0).slice(0, 10);
  if (shown.length === 0) return [];
  const even = 1 / shown.length;
  const total = shown.reduce((sum, g) => sum + g.items.length, 0);
  const shares = shown.map((g) => Math.max(g.items.length / total, even / 3));
  const sum = shares.reduce((a, b) => a + b, 0);
  const program = outer - inner - land * (shown.length - 1);
  let at = outer;
  return shown.map((group, i) => {
    const width = (program * (shares[i] ?? 0)) / sum;
    const band = {
      title: group.title,
      items: group.items,
      outer: Math.round(at * 100) / 100,
      inner: Math.round((at - width) * 100) / 100,
    };
    at -= width + land;
    return band;
  });
}

/** Every groove line's radius in a band, outer to inner. */
export function groovesOf(band: DiscBand): number[] {
  const out: number[] = [];
  for (let r = band.outer; r > band.inner + 0.01; r -= DISC.pitch) {
    out.push(Math.round(r * 100) / 100);
  }
  return out;
}

export type Mouth =
  | { kind: "in" }
  | { kind: "out" }
  | { kind: "label" }
  | { kind: "band"; index: number };

/**
 * What is at the sleeve's mouth with the disc `out` of the way out (0 in
 * its sleeve, 1 clear of it). The disc travels a little more than its own
 * width (`SLIDE`); the mouth is the sleeve's open edge, so it meets the
 * disc's rim, then each band inwards, the label, and each band again
 * outwards on the other half. Between two bands it names the nearer one.
 */
export function mouthAt(
  out: number,
  bands: readonly Pick<DiscBand, "outer" | "inner">[]
): Mouth {
  const t = Number.isFinite(out) ? Math.min(1, Math.max(0, out)) : 0;
  if (t <= 0.005) return { kind: "in" };
  if (t >= 0.995) return { kind: "out" };
  // The disc's centre against the sleeve's open edge, in disc units.
  const off = 0.5 - t * SLIDE.travel * SLIDE.size;
  const d = (Math.abs(off) / (SLIDE.size / 2)) * DISC.edge;
  if (off > 0 && d >= DISC.edge) return { kind: "in" };
  if (d < DISC.label) return { kind: "label" };
  if (bands.length === 0) return { kind: "label" };
  let best = 0;
  let gap = Number.POSITIVE_INFINITY;
  bands.forEach((band, i) => {
    const miss =
      d > band.outer ? d - band.outer : d < band.inner ? band.inner - d : 0;
    if (miss < gap) {
      gap = miss;
      best = i;
    }
  });
  return { kind: "band", index: best };
}

/** The key of a mouth reading, for the readout's lines. */
export const mouthKey = (mouth: Mouth) =>
  mouth.kind === "band" ? `band-${mouth.index}` : mouth.kind;
