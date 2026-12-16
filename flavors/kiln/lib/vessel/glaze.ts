/**
 * The glaze shelf and the clay bins. Colours are sRGB hex, read by both the
 * static SVG plate and the live shader (which converts them to linear), so
 * the two show the same pot. `pool` is the glaze where it runs thick, `base`
 * its body, `thin` where it breaks over an edge.
 */

export type GlazeId =
  | "celadon"
  | "tenmoku"
  | "shino"
  | "ash"
  | "chun"
  | "tin"
  | "kaki"
  | "dolomite";

export type Glaze = {
  name: string;
  /** What it is, in a potter's words, for the caption. */
  note: string;
  pool: string;
  base: string;
  thin: string;
  /** 1 is glass, 0 is a dry matte. */
  gloss: number;
  /** How readily the body's iron speckles through, 0 to 1. */
  speckle: number;
  /** How far the glaze tends to crawl back from the body, 0 to 1. */
  crawl: number;
  atmosphere: "reduction" | "oxidation";
};

export const glazes: Record<GlazeId, Glaze> = {
  celadon: {
    name: "Celadon",
    note: "iron in a clear feldspar glaze",
    pool: "#557f6c",
    base: "#8cae9b",
    thin: "#c4d1bd",
    gloss: 0.92,
    speckle: 0.1,
    crawl: 0,
    atmosphere: "reduction",
  },
  tenmoku: {
    name: "Tenmoku",
    note: "a saturated iron black, rust at the edges",
    pool: "#1a120e",
    base: "#33221a",
    thin: "#8d4e2a",
    gloss: 0.88,
    speckle: 0.05,
    crawl: 0,
    atmosphere: "reduction",
  },
  shino: {
    name: "Shino",
    note: "a thick feldspar white, flashed orange",
    pool: "#e8dccb",
    base: "#dcc3a6",
    thin: "#c27445",
    gloss: 0.34,
    speckle: 0.45,
    crawl: 0.55,
    atmosphere: "reduction",
  },
  ash: {
    name: "Wood ash",
    note: "ash and clay, running olive where it pools",
    pool: "#5f6a35",
    base: "#9a9156",
    thin: "#c3b48a",
    gloss: 0.55,
    speckle: 0.3,
    crawl: 0.1,
    atmosphere: "reduction",
  },
  chun: {
    name: "Chun blue",
    note: "an opalescent blue, milky where thick",
    pool: "#6b78a6",
    base: "#9aa6c2",
    thin: "#c9bba3",
    gloss: 0.8,
    speckle: 0.08,
    crawl: 0.05,
    atmosphere: "reduction",
  },
  tin: {
    name: "Tin white",
    note: "a soft opaque white over a warm body",
    pool: "#d6cdbb",
    base: "#ebe4d5",
    thin: "#bfa98a",
    gloss: 0.74,
    speckle: 0.12,
    crawl: 0,
    atmosphere: "oxidation",
  },
  kaki: {
    name: "Kaki",
    note: "an iron saturate, persimmon red",
    pool: "#5c2a16",
    base: "#93492a",
    thin: "#c07b4b",
    gloss: 0.42,
    speckle: 0.2,
    crawl: 0,
    atmosphere: "oxidation",
  },
  dolomite: {
    name: "Dolomite matte",
    note: "a buttery matte, dry to the touch",
    pool: "#c9bda7",
    base: "#ddd3c1",
    thin: "#b19f83",
    gloss: 0.12,
    speckle: 0.5,
    crawl: 0.2,
    atmosphere: "oxidation",
  },
};

export type ClayId = "porcelain" | "stoneware" | "speckled" | "earthenware";

export type Clay = {
  name: string;
  /** Fired, where it shows bare at the foot. */
  fired: string;
  /** Wet, on the wheel. */
  wet: string;
  /** Iron spots that come through the glaze. */
  iron: string;
  /** How many spots the body carries, 0 to 1. */
  speckle: number;
};

export const clays: Record<ClayId, Clay> = {
  porcelain: {
    name: "Porcelain",
    fired: "#e4ddd0",
    wet: "#a8a196",
    iron: "#6b5a49",
    speckle: 0.04,
  },
  stoneware: {
    name: "Buff stoneware",
    fired: "#c2a17b",
    wet: "#7f6852",
    iron: "#4b3021",
    speckle: 0.3,
  },
  speckled: {
    name: "Speckled stoneware",
    fired: "#cfb894",
    wet: "#857259",
    iron: "#3b2618",
    speckle: 0.8,
  },
  earthenware: {
    name: "Red earthenware",
    fired: "#a65d3d",
    wet: "#6d3b27",
    iron: "#3a1b10",
    speckle: 0.15,
  },
};

export type Finish = "gloss" | "satin" | "crackle" | "raw";

/** The finish each project status fires to, and what the caption calls it. */
export const finishes: Record<
  Finish,
  { word: string; firing: string; glazes: readonly [GlazeId, ...GlazeId[]] }
> = {
  gloss: {
    word: "In the kiln",
    firing: "Glaze firing, still warm",
    glazes: ["celadon", "tenmoku", "chun", "tin"],
  },
  satin: {
    word: "Fired, in use",
    firing: "Glaze fired",
    glazes: ["ash", "kaki", "shino", "celadon", "tenmoku"],
  },
  crackle: {
    word: "Crazed, retired",
    firing: "Glaze fired, crazed with age",
    glazes: ["celadon", "tin", "shino"],
  },
  raw: {
    word: "Bisque, half glazed",
    firing: "Bisque fired, glaze trial",
    glazes: ["dolomite", "shino", "ash"],
  },
};
