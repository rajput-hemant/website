/**
 * The marbler's pots and papers. Inks are the earth and lake pigments of
 * the old Turkish and European shops, ground in ox gall; each sheet takes a
 * few of them from one of the sets below, in the order they were thrown.
 * Colours are sRGB, as a sheet reads under daylight; they are the same in
 * either theme, because a pulled sheet is an object, not a surface colour.
 */
export type Pigment = { name: string; hex: string };

export const PIGMENTS = {
  indigo: { name: "Indigo", hex: "#26385c" },
  prussian: { name: "Prussian blue", hex: "#1f4a6e" },
  lapis: { name: "Lapis", hex: "#3a5a9a" },
  madder: { name: "Madder lake", hex: "#9c2f37" },
  rose: { name: "Rose madder", hex: "#c47a7c" },
  oxblood: { name: "Oxblood", hex: "#5e1f25" },
  ochre: { name: "Yellow ochre", hex: "#c8963f" },
  orpiment: { name: "Orpiment", hex: "#dcae4c" },
  verdigris: { name: "Verdigris", hex: "#4c8577" },
  sap: { name: "Sap green", hex: "#5d6a35" },
  umber: { name: "Burnt umber", hex: "#5b3a26" },
  bole: { name: "Armenian bole", hex: "#a8553a" },
  black: { name: "Lamp black", hex: "#1c1c1f" },
  chalk: { name: "Chalk", hex: "#e8dfcb" },
  slate: { name: "Payne's grey", hex: "#4a5563" },
} satisfies Record<string, Pigment>;

export type PigmentId = keyof typeof PIGMENTS;

/**
 * The pots on the marbler's shelf, in the order a set is ground: one a
 * group of skills (the About page's pots, the resume's comb rack).
 */
export const SKILL_POTS: readonly Pigment[] = [
  PIGMENTS.madder,
  PIGMENTS.indigo,
  PIGMENTS.ochre,
  PIGMENTS.verdigris,
  PIGMENTS.umber,
  PIGMENTS.lapis,
  PIGMENTS.sap,
  PIGMENTS.bole,
];

/**
 * Sets of pots that sit well together, each in throwing order: the ground
 * first, the colour that opens the sheet last. A sheet takes the last few
 * of a set (so the opening colour is always there) and keeps the order.
 */
export const INK_SETS: readonly (readonly PigmentId[])[] = [
  ["chalk", "ochre", "indigo", "madder", "prussian"],
  ["umber", "verdigris", "orpiment", "chalk", "oxblood"],
  ["black", "chalk", "bole", "lapis", "ochre"],
  ["sap", "ochre", "rose", "chalk", "indigo"],
  ["slate", "orpiment", "madder", "chalk", "verdigris"],
];

/** Suminagashi floats one or two inks only, on a soft paper. */
export const SUMI_SETS: readonly (readonly PigmentId[])[] = [
  ["black", "indigo", "bole"],
  ["indigo", "slate", "madder"],
  ["black", "umber", "lapis"],
];

export const PAPERS = {
  laid: { name: "Laid cream", hex: "#f2e9d6" },
  wove: { name: "Wove white", hex: "#f6f2e8" },
  buff: { name: "Buff", hex: "#ebdcbd" },
  kozo: { name: "Kozo", hex: "#f3eee2" },
} satisfies Record<string, Pigment>;

export type PaperId = keyof typeof PAPERS;

/** "#c8963f" to 0..1 sRGB channels, into `out`. */
export function channels(hex: string, out: [number, number, number]) {
  const n = Number.parseInt(hex.slice(1), 16);
  const v = Number.isFinite(n) ? n : 0;
  out[0] = ((v >> 16) & 255) / 255;
  out[1] = ((v >> 8) & 255) / 255;
  out[2] = (v & 255) / 255;
  return out;
}
