import { seeded } from "./release";

/**
 * The cutting lathe on Lab: each experiment is a take cut into a blank
 * lacquer. Nothing is made up: the bands are the take's tags, in order,
 * each as wide as its name is long (clamped, as a release's bands are),
 * the label carries its take number and title, and the groove pitch comes
 * from its year. Distances are in the drawing's units, measured from the
 * disc's centre.
 */
export const LATHE: Readonly<
  Record<"disc" | "outer" | "inner" | "label" | "land" | "pitch", number>
> = {
  /** The lacquer's edge. */
  disc: 280,
  /** Where the cut starts, just inside the edge. */
  outer: 262,
  /** The innermost the cut may reach. */
  inner: 118,
  /** The label. */
  label: 92,
  /** The land left between two bands. */
  land: 10,
  /** Groove lines are this far apart at the finest pitch. */
  pitch: 4.5,
};

export type LatheBand = {
  name: string;
  outer: number;
  inner: number;
};

export type LatheTake = {
  /** "Take 01". */
  take: string;
  title: string;
  bands: LatheBand[];
  /** Every groove line's radius, outer to inner. */
  grooves: number[];
  /** Where the cut ends: the innermost groove. */
  end: number;
};

/** "Take 01", "Take 12". */
export const takeName = (index: number) =>
  `Take ${String(index + 1).padStart(2, "0")}`;

/**
 * One take as the lathe cuts it. A take with no tags is one band, its
 * title. Bands share the program area by the length of their names,
 * never thinner than a fifth of an even share, and the cut uses as much
 * of the area as the bands need: one short band is a short cut.
 */
export function latheTake(
  experiment: { title: string; tags: readonly string[]; year: number },
  index: number
): LatheTake {
  const { outer, inner, land, pitch } = LATHE;
  const names = experiment.tags
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 8);
  const shown =
    names.length > 0 ? names : [experiment.title.trim() || "Untitled"];
  const weights = shown.map((name) => Math.min(14, Math.max(3, name.length)));
  const even = 1 / shown.length;
  const raw = weights.map((w) => w / weights.reduce((a, b) => a + b, 0));
  const floored = raw.map((share) => Math.max(share, even / 5));
  const sum = floored.reduce((a, b) => a + b, 0);
  // Up to four bands fill part of the area, more fill all of it.
  const span = (outer - inner) * Math.min(1, 0.55 + shown.length * 0.11);
  const program = span - land * (shown.length - 1);
  // The year sets the pitch, a touch coarser or finer per take.
  const rand = seeded(Number.isFinite(experiment.year) ? experiment.year : 0);
  const step = pitch * (1 + rand() * 0.35);
  const bands: LatheBand[] = [];
  const grooves: number[] = [];
  let at = outer;
  shown.forEach((name, i) => {
    const width = (program * (floored[i] ?? 0)) / sum;
    const band = { name, outer: at, inner: at - width };
    bands.push(band);
    for (let r = band.outer; r > band.inner + 0.01; r -= step) {
      grooves.push(Math.round(r * 100) / 100);
    }
    at = band.inner - land;
  });
  const last = bands.at(-1);
  return {
    take: takeName(index),
    title: experiment.title.trim() || "Untitled",
    bands,
    grooves,
    end: last ? Math.round(last.inner * 100) / 100 : outer,
  };
}

/** Steps of the cutting head's travel, from the edge to the end of the cut. */
export const HEAD_STEPS = 100;

/** The head's radius at a share of the travel: 0 at the edge, 1 at the end of the cut. */
export function headRadius(take: Pick<LatheTake, "end">, share: number) {
  const s = Math.min(1, Math.max(0, share));
  return LATHE.outer - s * (LATHE.outer - take.end);
}

/** What the head's maths needs of a take. */
type Cut = { end: number; bands: readonly LatheBand[] };

/** Where the head is over the take: off the edge, in a band, on the land after one, or done. */
export type HeadPlace =
  | { kind: "edge" }
  | { kind: "band"; index: number }
  | { kind: "land"; after: number }
  | { kind: "end" };

export function placeAt(take: Cut, share: number): HeadPlace {
  if (share <= 0) return { kind: "edge" };
  if (share >= 1) return { kind: "end" };
  const r = headRadius(take, share);
  for (const [index, band] of take.bands.entries()) {
    if (r >= band.inner - 0.01) {
      return r <= band.outer + 0.01
        ? { kind: "band", index }
        : { kind: "land", after: index - 1 };
    }
  }
  return { kind: "end" };
}

/** How many of the take's bands are cut whole once the cut has reached `cut`. */
export function bandsCut(take: Cut, cut: number): number {
  if (cut >= 1) return take.bands.length;
  if (cut <= 0) return 0;
  const r = headRadius(take, cut);
  return take.bands.filter((band) => band.inner >= r - 0.01).length;
}

export type LatheLine = { key: string; text: string };

/** What the readout says once a take is cut. */
export function cutLine(take: string, title: string, bands: readonly string[]) {
  return `${take}, ${title}: cut in ${bands.length} ${bands.length === 1 ? "band" : "bands"}, ${bands.join(", ")}`;
}

/**
 * Every line the readout can show for a take, so they can all be laid in
 * one cell and the readout never changes height: the blank, each band
 * being cut or passed over with the head lifted, each land, part cut with
 * the head at rest, and the whole cut.
 */
export function latheLines(take: {
  take: string;
  title: string;
  bands: readonly LatheBand[];
}): LatheLine[] {
  const n = take.bands.length;
  const names = take.bands.map((b) => b.name);
  const of = (i: number) => `band ${i + 1} of ${n}, ${names[i] ?? ""}`;
  return [
    {
      key: "blank",
      text: `${take.take}, ${take.title}: a blank lacquer, ${n} ${n === 1 ? "band" : "bands"} to cut`,
    },
    ...names.flatMap((name, i) => [
      { key: `cut-${i}`, text: `Cutting ${of(i)}` },
      { key: `over-${i}`, text: `Head lifted over ${of(i)}` },
      { key: `land-${i}`, text: `The land after ${name}` },
    ]),
    {
      key: "part",
      text: `${take.take}, ${take.title}: part cut, the head at rest`,
    },
    { key: "done", text: cutLine(take.take, take.title, names) },
  ];
}

/**
 * Which line the readout shows. `head` is where the head is and `cut` the
 * furthest it has been (a groove once cut stays cut), both as shares of
 * the travel. Where the head is at the cut's edge it is cutting; behind
 * it, lifted.
 */
export function latheLineKey(take: Cut, head: number, cut: number): string {
  const place = placeAt(take, head);
  if (place.kind === "edge") {
    return cut <= 0 ? "blank" : cut >= 1 ? "done" : "part";
  }
  if (place.kind === "end") return cut >= 1 ? "done" : "part";
  if (place.kind === "land") return `land-${place.after}`;
  return `${head >= cut ? "cut" : "over"}-${place.index}`;
}
