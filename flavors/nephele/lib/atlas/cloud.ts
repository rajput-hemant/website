import { hashString, sequence } from "./hash";

/** What a cloud is read from: one project, as the register lists it. */
export type CloudSource = {
  slug: string;
  name: string;
  status: string;
  year: number | null;
  /** How many technologies the project names. */
  stack: number;
  featured: boolean;
};

export type Genus =
  | "cumulus"
  | "cumulonimbus"
  | "altocumulus"
  | "stratocumulus"
  | "cirrus"
  | "stratus";

/** The étage: the band of the sky a genus forms in. */
export type Etage = "low" | "middle" | "high" | "towering";

/**
 * One rounded mass of the cloud: an ellipsoid in kilometres, x across the
 * sky, y up (altitude), z towards the observer, turned by `a` radians in
 * the plane of the sky. `d` is its density weight, 0..1.
 */
export type Puff = {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  a: number;
  d: number;
  /**
   * Drawn as fibres (an anvil's streaming edge): the plate roughens it
   * along the wind, not into heaps, and the live sky streaks its billows.
   */
  fibrous?: boolean;
};

export type Box = {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
};

export type Cloud = {
  index: number;
  slug: string;
  name: string;
  status: string;
  year: number | null;
  featured: boolean;
  genus: Genus;
  species: string;
  /** Base and top of the cloud, km above the observer. */
  base: number;
  top: number;
  /** The width its masses are built across, km (the tower's, for a storm). */
  extent: number;
  /** Its whole breadth as drawn, edge to edge of its masses, km: what the caption prints. */
  across: number;
  /** Years the project has run, read into `extent`. */
  years: number;
  /** How many tools the project names, read into the species and masses. */
  stack: number;
  puffs: Puff[];
  box: Box;
  /** Seeds every jitter: a cloud is always drawn the same. */
  seed: number;
};

type GenusInfo = {
  name: string;
  abbr: string;
  etage: Etage;
  /** The range its base forms at, km. */
  base: readonly [number, number];
  /** Species by stack: the first for the fewest tools, the last for the most. */
  species: readonly [string, string, string];
};

export const GENERA: Record<Genus, GenusInfo> = {
  cumulus: {
    name: "Cumulus",
    abbr: "Cu",
    etage: "low",
    base: [0.7, 1.3],
    species: ["humilis", "mediocris", "congestus"],
  },
  cumulonimbus: {
    name: "Cumulonimbus",
    abbr: "Cb",
    etage: "towering",
    base: [0.8, 1.2],
    species: ["calvus", "calvus", "capillatus"],
  },
  altocumulus: {
    name: "Altocumulus",
    abbr: "Ac",
    etage: "middle",
    base: [3, 4.4],
    species: ["stratiformis", "lenticularis", "castellanus"],
  },
  stratocumulus: {
    name: "Stratocumulus",
    abbr: "Sc",
    etage: "low",
    base: [0.6, 1.1],
    species: ["stratiformis", "stratiformis", "castellanus"],
  },
  cirrus: {
    name: "Cirrus",
    abbr: "Ci",
    etage: "high",
    base: [7.2, 8.8],
    species: ["fibratus", "uncinus", "spissatus"],
  },
  stratus: {
    name: "Stratus",
    abbr: "St",
    etage: "low",
    base: [0.25, 0.5],
    species: ["nebulosus", "nebulosus", "fractus"],
  },
};

/** The genus a status forms, before a featured project towers. */
const GENUS_BY_STATUS: Record<string, Genus> = {
  active: "cumulus",
  wip: "altocumulus",
  maintained: "stratocumulus",
  archived: "cirrus",
};

export const STATUS_NAME: Record<string, string> = {
  active: "Active",
  wip: "In progress",
  maintained: "Maintained",
  archived: "Archived",
};

/** How the register reads a status into the sky, for captions. */
export const STATUS_READING: Record<string, string> = {
  active: "fair-weather cumulus, still growing",
  wip: "altocumulus, forming in the middle sky",
  maintained: "stratocumulus, a settled layer",
  archived: "cirrus, high and thinning",
};

/**
 * The observer's note on a plate: why the cloud is the one drawn, read
 * back from the project it was classified from.
 */
export function noteOf(
  c: Pick<Cloud, "genus" | "status" | "featured" | "stack" | "years" | "year">
): string {
  const status = STATUS_READING[c.status] ?? "a low veil of stratus";
  const tools =
    c.stack === 0
      ? "no tools named"
      : c.stack === 1
        ? "one tool"
        : `${c.stack} tools`;
  const span =
    c.year === null
      ? "undated"
      : c.years > 1
        ? `${c.years} years across`
        : "a single year across";
  const grown = c.featured
    ? c.genus === "cirrus"
      ? " Featured, but cirrus is already at the top of the sky."
      : ` Featured, so it grows to ${GENERA[c.genus].name.toLowerCase()}.`
    : "";
  return `Its status reads as ${status}; ${tools} set the species; ${span}.${grown}`;
}

export const ETAGE_NAME: Record<Etage, string> = {
  low: "Low étage",
  middle: "Middle étage",
  high: "High étage",
  towering: "Through every étage",
};

/** The most masses a cloud is built from (the scene's uniform budget). */
export const MAX_PUFFS = 24;

/**
 * The genus a project forms. Featured work towers: what is still building
 * (active, in progress) becomes cumulonimbus; a maintained layer heaps up
 * into towering cumulus; archived featured work leaves the dense cirrus of
 * a storm's spent anvil.
 */
export function genusOf(status: string, featured: boolean): Genus {
  const genus = GENUS_BY_STATUS[status] ?? "stratus";
  if (!featured) return genus;
  if (genus === "stratocumulus") return "cumulus";
  if (genus === "cirrus") return "cirrus";
  return "cumulonimbus";
}

/** 0, 1 or 2: few tools, some, many. */
export function stackBand(stack: number): 0 | 1 | 2 {
  const n = Number.isFinite(stack) ? Math.max(0, Math.floor(stack)) : 0;
  if (n <= 2) return 0;
  if (n <= 4) return 1;
  return 2;
}

export function speciesOf(
  genus: Genus,
  stack: number,
  towering = false
): string {
  if (towering && genus === "cumulus") return "congestus";
  if (towering && genus === "cirrus") return "spissatus";
  return GENERA[genus].species[stackBand(stack)];
}

/** Years outside the plausible range read as undated. */
export function plausibleYear(year: number | null): number | null {
  if (year === null || !Number.isFinite(year)) return null;
  const y = Math.round(year);
  return y >= 1950 && y <= 2200 ? y : null;
}

/**
 * Years the project has run, to the newest year in the register: one at
 * least, six at most; an undated project counts two.
 */
export function yearsOf(year: number | null, latest: number | null): number {
  const y = plausibleYear(year);
  if (y === null || latest === null) return 2;
  return Math.min(6, Math.max(1, latest - y + 1));
}

export function latestYear(sources: readonly CloudSource[]): number | null {
  let latest: number | null = null;
  for (const s of sources) {
    const y = plausibleYear(s.year);
    if (y !== null && (latest === null || y > latest)) latest = y;
  }
  return latest;
}

/** Width across the sky, km, from the genus and the years. */
export function extentOf(genus: Genus, years: number): number {
  switch (genus) {
    case "cumulus":
      return 1.5 + 0.42 * years;
    case "cumulonimbus":
      return 3.2 + 0.45 * years;
    case "altocumulus":
      return 3.2 + 0.7 * years;
    case "stratocumulus":
      return 4.2 + 0.8 * years;
    case "cirrus":
      return 6 + 0.9 * years;
    case "stratus":
      return 6 + 0.8 * years;
  }
}

const clampCount = (n: number) => Math.max(1, Math.min(MAX_PUFFS, n));

type Rand = () => number;

const between = (a: number, b: number, r: Rand) => a + (b - a) * r();

/** The masses of one cloud, in km, from its genus, species and size. */
function puffsFor(
  genus: Genus,
  band: 0 | 1 | 2,
  stack: number,
  towering: boolean,
  base: number,
  width: number,
  r: Rand
): { puffs: Puff[]; top: number } {
  const puffs: Puff[] = [];
  const add = (p: Omit<Puff, "a" | "d"> & { a?: number; d?: number }) => {
    if (puffs.length >= MAX_PUFFS) return null;
    const puff = { a: 0, d: 1, ...p };
    puffs.push(puff);
    return puff;
  };
  /** Small heads boiling up on a mass's upper surface: the cauliflower. */
  const crown = (p: Puff, k: number, spread = 1.9) => {
    for (let j = 0; j < k; j++) {
      const t = k === 1 ? 0 : j / (k - 1) - 0.5;
      const angle = Math.PI / 2 + t * spread + between(-0.15, 0.15, r);
      const rad = p.rx * between(0.4, 0.58, r);
      add({
        x: p.x + Math.cos(angle) * p.rx * 0.72,
        y: p.y + Math.sin(angle) * p.ry * 0.74,
        z: p.z + between(-0.3, 0.3, r) * p.rz,
        rx: rad,
        ry: rad * 0.92,
        rz: rad,
        d: p.d,
      });
    }
  };
  /**
   * A heap from a flat base: rows of heads narrowing as they rise. Each
   * cloud draws its own habit from its seed: which way and how far the
   * tower leans, where the main updraught stands off the middle, and how
   * unevenly its heads sit, so two plates of one species never match.
   */
  const heap = (
    cx: number,
    w: number,
    depth: number,
    levels: number,
    taper = 0.32
  ) => {
    const heads: Puff[] = [];
    const rad0 = w * 0.27;
    const rise = Math.max(0, depth - rad0 * 1.3);
    // Tall heaps stretch their heads upward so the levels never part.
    const step = levels > 1 ? rise / (levels - 1) : 0;
    const leanBy = between(-0.06, 0.16, r);
    const updraught = between(-0.14, 0.14, r);
    const uneven = between(0.08, 0.24, r);
    for (let level = 0; level < levels; level++) {
      const k = levels === 1 ? 0 : level / (levels - 1);
      // Always a head on the axis, so the heap never parts in two.
      // A column (little taper) keeps three heads abreast to its top.
      const n = k < 0.72 || taper < 0.2 ? 3 : 1;
      const rad = rad0 * (1 - taper * k) * between(0.88, 1.1, r);
      // A column (little taper) holds its breadth; a dome draws in.
      const spread = w * (0.66 - 0.36 * k * Math.min(1, taper * 4));
      // Each level leans downwind, as a growing tower does, and the upper
      // levels gather over the strongest updraught.
      const lean = k * k * w * leanBy + k * w * updraught;
      for (let i = 0; i < n; i++) {
        const u = n === 1 ? 0 : i / (n - 1) - 0.5;
        const own = between(0.8, 1.15, r);
        const p = add({
          x: cx + lean + u * spread + between(-1, 1, r) * uneven * rad,
          y:
            base +
            rad * 0.62 * own +
            k * rise +
            between(-0.06, 0.1, r) * rad * (k > 0 ? 1 : 0),
          z: between(-0.18, 0.18, r) * rad,
          rx: rad * own * between(1, 1.12, r),
          ry: Math.max(rad * own, step * 0.82),
          rz: rad * own * 1.05,
        });
        if (p) heads.push(p);
      }
    }
    return heads;
  };
  const tools = Math.max(0, Math.min(12, Math.floor(stack)));
  switch (genus) {
    case "cumulus": {
      // A flat base and a dome of heads, taller with each band: humilis is
      // wider than tall, congestus a tower; a featured layer towers most.
      const depth = towering ? 4.2 : ([0.8, 1.6, 3][band] ?? 1.6);
      const levels = towering ? 6 : ([2, 3, 5][band] ?? 3);
      const heads = heap(0, towering ? width * 1.35 : width, depth, levels);
      const tops = [...heads].sort((p, q) => q.y - p.y);
      for (const [i, p] of tops.entries()) crown(p, i < 2 ? 3 : 2);
      break;
    }
    case "cumulonimbus": {
      // A storm as the atlases draw one, never as a figure: nothing about
      // it is mirrored, and no single head reads on its own. A flat, dark
      // base, wider than the column, where the rain falls from; a column
      // of merged heads leaning a little downwind as the shear carries its
      // upper parts, cauliflower heads boiling out of its upwind flank;
      // and at the tropopause the anvil: a slab two to three kilometres
      // thick over the column, spreading well beyond it, a short shelf
      // upwind and a long reach downwind whose underside rises and whose
      // end stays blunt and frays to fibres, never a spike. A low dome
      // overshoots it over the upwind flank, where the updraught is
      // strongest. The whole is not much wider than it is tall, so a plate
      // can draw it large. The wind blows toward +x.
      const top = 9.4 + band * 0.6;
      const root = -width * between(0.46, 0.5, r);
      // How far the column's axis has been carried downwind at its head.
      const carry = width * between(0.38, 0.42, r);
      const towerTop = top - 2.7;
      const axis = (k: number) => root + carry * k ** 1.3;
      // The base: one broad, flattened mass a little wider than the column.
      add({
        x: root + width * between(-0.02, 0.02, r),
        y: base + 0.62,
        z: between(-0.1, 0.1, r) * width,
        rx: width * 0.86,
        ry: 0.78,
        rz: width * 0.55,
      });
      // The column: rows of heads between the base and the anvil, packed
      // so close they merge (no waist, no single ball), widening a little
      // toward the anvil. The upwind heads stand a touch higher.
      const rows = [3, 3, 3, 2];
      const y0 = base + 1.3;
      const rise = towerTop - y0;
      const pitch = rise / (rows.length - 1);
      const flank: Puff[] = [];
      for (const [level, n] of rows.entries()) {
        const k = level / (rows.length - 1);
        const tw = width * (0.78 + 0.14 * k);
        const rad0 = Math.min((tw / n) * 0.95, pitch * 0.95);
        for (let i = 0; i < n; i++) {
          const u = n === 1 ? 0 : i / (n - 1) - 0.5;
          const rad = rad0 * (1 - u * 0.14) * between(0.94, 1.06, r);
          const p = add({
            x: axis(k) + u * tw * 0.62 + between(-0.03, 0.03, r) * width,
            y: y0 + k * rise - u * rad * 0.25,
            z: between(-0.2, 0.2, r) * rad,
            rx: rad * between(1.02, 1.1, r),
            ry: Math.max(rad * 0.95, pitch * 0.9),
            rz: rad * 1.1,
          });
          if (p && i === 0 && level > 0) flank.push(p);
        }
      }
      // Cauliflower: smaller heads boiling out of the upwind flank and
      // up under the anvil's shelf.
      for (const p of flank) {
        const rad = p.rx * between(0.46, 0.54, r);
        add({
          x: p.x - p.rx * 0.68,
          y: p.y + p.ry * 0.36,
          z: p.z + rad * 0.3,
          rx: rad,
          ry: rad * 0.94,
          rz: rad,
        });
      }
      const headX = axis(1);
      // The anvil: a slab whose top is level with the tropopause, thickest
      // over the column, its underside rising downwind but its end still a
      // kilometre deep; a short, blunt shelf upwind of the column.
      const from = headX - width * 0.82;
      const to = headX + width * (1.32 + 0.05 * band);
      const lens = 5;
      const gap = (to - from) / (lens - 1);
      for (let i = 0; i < lens; i++) {
        const u = i / (lens - 1);
        // Thickest a little downwind of the shelf, over the column.
        const ry = 1.5 - 0.9 * Math.abs(u - 0.32) ** 1.1;
        add({
          x: from + (to - from) * u,
          y: top - ry * 0.98 - u * 0.12,
          z: between(-0.1, 0.1, r) * width,
          rx: gap * (i === 0 ? 0.85 : 1.18),
          ry: Math.max(0.6, ry),
          rz: width * (0.6 + 0.3 * u),
          a: i === 0 ? 0.05 : -0.02 * u,
          d: 0.97 - u * 0.15,
          fibrous: u > 0.85,
        });
      }
      // The overshooting top: a low dome off-centre over the upwind flank.
      add({
        x: headX - width * between(0.24, 0.3, r),
        y: top + 0.05,
        z: 0,
        rx: width * 0.36,
        ry: 0.62,
        rz: width * 0.3,
        a: 0.06,
      });
      // Fibres streaming off the blunt downwind end, drooping a little.
      const fibrous = band === 2;
      const fibres = fibrous ? 3 : 2;
      for (let i = 0; i < fibres; i++) {
        const k = i / (fibres - 1);
        add({
          x: to + width * (0.1 + 0.1 * k) + between(-0.03, 0.03, r) * width,
          y: top - 0.5 - k * 0.55 - between(0, 0.1, r),
          z: between(-0.3, 0.3, r) * width,
          rx: width * between(0.16, 0.2, r),
          ry: fibrous ? 0.2 : 0.26,
          rz: width * 0.3,
          a: -0.04 - k * 0.06,
          d: fibrous ? 0.6 : 0.72,
          fibrous: true,
        });
      }
      break;
    }
    case "altocumulus": {
      if (band === 1) {
        // Lenticularis: smooth lenses stacked like plates.
        const lenses = 2 + Math.min(2, Math.floor(tools / 3));
        for (let i = 0; i < lenses; i++) {
          add({
            x: between(-0.08, 0.08, r) * width,
            y: base + 0.14 + i * 0.3,
            z: 0,
            rx: (width / 2) * (1 - i * 0.2),
            ry: 0.16,
            rz: width * 0.25,
            d: 0.95,
          });
        }
        break;
      }
      // A field of rounded cells in loose rows; castellanus raises turrets.
      const n = clampCount(12 + tools);
      const rows = 2;
      const perRow = Math.ceil(n / rows);
      for (let i = 0; i < n; i++) {
        const row = i % rows;
        const col = Math.floor(i / rows);
        const u = perRow === 1 ? 0 : (col + row * 0.5) / perRow - 0.5;
        const rad = (width / perRow) * between(0.42, 0.62, r);
        const turret = band === 2 && row === 0 && col % 2 === 1;
        add({
          x: u * width * 0.94,
          y: base + rad * 0.6 + (turret ? rad * 1.2 : 0) + row * 0.08,
          z: (row - 0.5) * width * 0.16,
          rx: rad,
          ry: rad * (turret ? 1.1 : 0.66),
          rz: rad,
          d: 0.85,
        });
      }
      break;
    }
    case "stratocumulus": {
      // A deck of rolls in two ranks, lumpy on top, flat beneath;
      // castellanus raises turrets along it.
      const n = Math.max(4, Math.min(8, 4 + Math.floor(tools / 2)));
      const rolls: Puff[] = [];
      for (let rank = 0; rank < 2; rank++) {
        for (let i = 0; i < n; i++) {
          const u = (i + rank * 0.5) / n - 0.5 + 0.5 / n - (rank * 0.25) / n;
          const rad = (width / n) * between(0.55, 0.75, r) * (1 - rank * 0.15);
          const ry = between(0.24, 0.38, r) * (1 - rank * 0.1);
          const p = add({
            x: u * (width - rad),
            y: base + ry * 0.7 + rank * 0.06,
            z: (rank === 0 ? 0.2 : -0.25) * width * 0.25,
            rx: rad,
            ry,
            rz: rad * 0.8,
            d: 0.92,
          });
          if (p && rank === 0) rolls.push(p);
        }
      }
      const raised = band === 2 ? 3 : 1;
      rolls.sort((p, q) => q.ry - p.ry);
      for (const p of rolls.slice(0, raised + 2)) {
        crown(p, band === 2 ? 2 : 1, 1.2);
      }
      break;
    }
    case "cirrus": {
      if (towering) {
        // Spissatus left by a storm: the dense anvil outlives its tower.
        for (let i = 0; i < 4; i++) {
          const u = i / 3 - 0.5;
          add({
            x: u * width * 0.55,
            y: base + 0.9 - Math.abs(u) * 0.5,
            z: between(-0.3, 0.3, r),
            rx: width * 0.2,
            ry: 0.32,
            rz: width * 0.12,
            a: u * -0.18,
            d: 0.9,
          });
        }
      }
      // Fine streaks across the high sky, each a long thin mass laid at
      // its own slope; uncinus hooks the end of each; spissatus is dense.
      const n = clampCount(towering ? 6 : 5 + tools);
      for (let i = 0; i < n; i++) {
        const len = width * between(0.16, 0.3, r);
        const x = between(-0.5, 0.5, r) * (width - len);
        const y = base + between(0, 1.6, r);
        const a = between(-0.18, 0.06, r);
        add({
          x,
          y,
          z: between(-0.4, 0.4, r) * width * 0.2,
          rx: len,
          ry: band === 2 ? 0.1 : 0.06,
          rz: len * 0.3,
          a,
          d: band === 2 ? 0.9 : 0.62,
        });
        if (band === 1) {
          // The hook: a little tuft at the head of the streak, a shade higher.
          add({
            x: x + Math.cos(a) * len * 0.92,
            y: y + Math.sin(a) * len * 0.92 + 0.12,
            z: 0,
            rx: 0.22,
            ry: 0.13,
            rz: 0.22,
            a: 0.9,
            d: 0.75,
          });
        }
      }
      break;
    }
    case "stratus": {
      const frag = band === 2;
      const n = clampCount(frag ? 6 + Math.floor(tools / 2) : 4);
      for (let i = 0; i < n; i++) {
        const u = n === 1 ? 0 : i / (n - 1) - 0.5;
        const len = frag ? width * between(0.12, 0.2, r) : width * 0.34;
        add({
          x: u * (width - len) + (frag ? between(-0.3, 0.3, r) : 0),
          y: base + 0.18 + (frag ? between(-0.08, 0.12, r) : i * 0.02),
          z: between(-0.3, 0.3, r),
          rx: len,
          ry: frag ? 0.16 : 0.22,
          rz: width * 0.2,
          d: frag ? 0.75 : 0.62,
        });
      }
      break;
    }
  }
  let top = base;
  for (const p of puffs) top = Math.max(top, p.y + reachY(p));
  return { puffs, top };
}

/** How far a turned ellipsoid reaches across (x) and up (y) from its centre. */
export function reachX(p: Puff): number {
  const c = Math.cos(p.a);
  const s = Math.sin(p.a);
  return Math.sqrt(p.rx * p.rx * c * c + p.ry * p.ry * s * s);
}

export function reachY(p: Puff): number {
  const c = Math.cos(p.a);
  const s = Math.sin(p.a);
  return Math.sqrt(p.rx * p.rx * s * s + p.ry * p.ry * c * c);
}

/** The cloud's bounds, padded a little so the volume never clips a mass. */
/** Edge to edge of a cloud's masses across the sky, km: an anvil included. */
export function breadthOf(puffs: readonly Puff[]): number {
  let x0 = Infinity;
  let x1 = -Infinity;
  for (const p of puffs) {
    const rx = reachX(p);
    x0 = Math.min(x0, p.x - rx);
    x1 = Math.max(x1, p.x + rx);
  }
  return x1 > x0 ? x1 - x0 : 0;
}

export function boxOf(puffs: readonly Puff[]): Box {
  if (puffs.length === 0) return { x0: -1, y0: 0, z0: -1, x1: 1, y1: 1, z1: 1 };
  let x0 = Infinity;
  let y0 = Infinity;
  let z0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  let z1 = -Infinity;
  for (const p of puffs) {
    const rx = reachX(p);
    const ry = reachY(p);
    x0 = Math.min(x0, p.x - rx);
    x1 = Math.max(x1, p.x + rx);
    y0 = Math.min(y0, p.y - ry);
    y1 = Math.max(y1, p.y + ry);
    z0 = Math.min(z0, p.z - p.rz);
    z1 = Math.max(z1, p.z + p.rz);
  }
  const px = (x1 - x0) * 0.04;
  const py = (y1 - y0) * 0.06;
  const pz = (z1 - z0) * 0.04;
  return {
    x0: x0 - px,
    y0: y0 - py,
    z0: z0 - pz,
    x1: x1 + px,
    y1: y1 + py,
    z1: z1 + pz,
  };
}

/** The cloud for one project. Deterministic: the same project, the same sky. */
export function cloudFor(
  source: CloudSource,
  index: number,
  latest: number | null
): Cloud {
  const seed = hashString(source.slug || `plate-${index}`);
  const r = sequence(seed);
  const genus = genusOf(source.status, source.featured);
  const info = GENERA[genus];
  const band = stackBand(source.stack);
  const years = yearsOf(source.year, latest);
  const extent = extentOf(genus, years);
  const base = between(info.base[0], info.base[1], r);
  const stack = Number.isFinite(source.stack)
    ? Math.max(0, Math.floor(source.stack))
    : 0;
  const towering = source.featured;
  const { puffs, top } = puffsFor(
    genus,
    towering && genus === "cumulus"
      ? 2
      : towering && genus === "cirrus"
        ? 2
        : band,
    stack,
    towering,
    base,
    extent,
    r
  );
  // The flat base of a heaped cloud is where its masses begin to form.
  let low = Infinity;
  for (const p of puffs) low = Math.min(low, p.y - reachY(p));
  const realBase = flatBase(genus) ? base : Math.max(0.1, low);
  return {
    index,
    slug: source.slug,
    name: source.name,
    status: source.status,
    year: plausibleYear(source.year),
    featured: source.featured,
    genus,
    species: speciesOf(genus, stack, towering),
    base: realBase,
    top,
    extent,
    across: breadthOf(puffs),
    years,
    stack,
    puffs,
    box: boxOf(puffs),
    seed,
  };
}

export function cloudsFor(sources: readonly CloudSource[]): Cloud[] {
  const latest = latestYear(sources);
  return sources.map((s, i) => cloudFor(s, i, latest));
}

/* ----------------------------------------------------------------------- */

/** Heaped genera have a flat base where condensation begins. */
export const flatBase = (genus: Genus) =>
  genus === "cumulus" || genus === "cumulonimbus" || genus === "stratocumulus";

/** "Cu med.", as an observer's register abbreviates. */
export function abbreviation(c: Pick<Cloud, "genus" | "species">): string {
  return `${GENERA[c.genus].abbr} ${c.species.slice(0, 3)}.`;
}

/** "Cumulus mediocris". */
export const classification = (c: Pick<Cloud, "genus" | "species">) =>
  `${GENERA[c.genus].name} ${c.species}`;

/** Kilometres to one decimal: "0.9 km". */
export const km = (n: number) => `${(Math.round(n * 10) / 10).toFixed(1)} km`;

const NUMERALS: [number, string][] = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** Plate numbers as the register sets them: 1 → "I", 14 → "XIV". */
export function roman(n: number): string {
  let left = Math.max(1, Math.floor(n));
  let out = "";
  for (const [value, numeral] of NUMERALS) {
    while (left >= value) {
      out += numeral;
      left -= value;
    }
  }
  return out;
}

/** The plate a cloud is printed on: index 0 → "I". */
export const plateOf = (index: number) => roman(index + 1);
