import type { Experience, Project, ProjectStatus } from "@/lib/data/types";
import { formatTenure, monthIndex, parseIsoDate } from "@/lib/format";
import { pad2 } from "@/lib/pad2";

/** The model's scale, printed beside the name. */
export const SCALE = "1:100";

export type Material = "card" | "wood" | "grey" | "foam";

export type Finish = {
  material: Material;
  /** What the piece is cut from, set on its plaque. */
  word: string;
  /** The status it stands for, in plain words. */
  meaning: string;
};

/** Material shows state: white card stands, a basswood frame is still going up, grey card is shelved. */
export const finishes: Record<ProjectStatus, Finish> = {
  active: { material: "card", word: "White card", meaning: "Active" },
  maintained: { material: "card", word: "White card", meaning: "Maintained" },
  wip: { material: "wood", word: "Basswood frame", meaning: "In progress" },
  archived: { material: "grey", word: "Grey card", meaning: "Archived" },
};

export type Piece = {
  project: Project;
  /** Catalogue number, from 1. */
  n: number;
  /** One storey per year since the first commit (at least one). */
  storeys: number;
  /** One bay per technology in the stack (at least one). */
  bays: number;
  /** The bays laid out as a grid: two rows once the stack passes five. */
  cols: number;
  rows: number;
  finish: Finish;
  featured: boolean;
};

/** The footprint grid for `bays`: a row up to five, then two rows. */
export function footprint(bays: number) {
  const n = Math.max(1, bays);
  const rows = n > 5 ? 2 : 1;
  return { cols: Math.ceil(n / rows), rows };
}

/** Every project cut to the one rule, in catalogue order. */
export function pieces(projects: readonly Project[], today: Date): Piece[] {
  const year = today.getFullYear();
  return projects.map((project, i) => {
    const bays = Math.max(1, project.stack.length);
    return {
      project,
      n: i + 1,
      storeys: Math.max(1, project.year === null ? 1 : year - project.year),
      bays,
      ...footprint(bays),
      finish: finishes[project.status],
      featured: project.featured,
    };
  });
}

/** `4 storeys · 8 bays`. */
export const dimensions = (piece: Pick<Piece, "storeys" | "bays">) =>
  `${piece.storeys} ${piece.storeys === 1 ? "storey" : "storeys"} · ${piece.bays} ${piece.bays === 1 ? "bay" : "bays"}`;

// The site: the plinth's card in bays. Everything is placed on this grid.

/** One bay, in model units; the plinth is 16 by 11 bays. */
export const BAY = 0.42;
export const SITE_W = 16;
export const SITE_D = 11;

/** One block on the site, in bays from the north-west corner. */
export type Block = {
  /** The piece's slug, or a role id on the phasing model. */
  id: string;
  cols: number;
  rows: number;
  storeys: number;
  material: Material;
  i: number;
  j: number;
  /** Storeys of other blocks under this one (a stacked tower), 0 on the site. */
  base?: number;
};

/** The site card's size, in bays. */
export type Site = { w: number; d: number };

export const DEFAULT_SITE: Site = { w: SITE_W, d: SITE_D };

/**
 * What a page puts on the plinth, the one piece lifted off it, if any, and
 * the site's size when it is not the full 16 by 11 (a piece on its own).
 */
export type Board = { blocks: Block[]; focus: string | null; site?: Site };

export const siteOf = (board: Pick<Board, "site">): Site =>
  board.site ?? DEFAULT_SITE;

type Want = Omit<Block, "i" | "j"> & { tx: number; ty: number };

/** Where the featured pieces want to stand, as fractions of the site (from the study model). */
const FEATURED_AT: readonly (readonly [number, number])[] = [
  [0.34, 0.36],
  [0.86, 0.6],
  [0.53, 0.72],
  [0.58, 0.18],
  [0.2, 0.74],
  [0.78, 0.25],
];

const fits = (placed: readonly Block[], b: Omit<Block, "id">) =>
  placed.every(
    (p) =>
      b.i + b.cols + 1 <= p.i ||
      p.i + p.cols + 1 <= b.i ||
      b.j + b.rows + 1 <= p.j ||
      p.j + p.rows + 1 <= b.j
  );

/** Puts each block at the free spot nearest its target, one bay apart; drops one that finds none. */
function place(wants: readonly Want[]): Block[] {
  const placed: Block[] = [];
  for (const { tx, ty, ...want } of wants) {
    let best: Block | null = null;
    let bestD = Infinity;
    for (let j = 0; j + want.rows <= SITE_D; j++) {
      for (let i = 0; i + want.cols <= SITE_W; i++) {
        const block = { ...want, i, j };
        if (!fits(placed, block)) continue;
        const d = Math.hypot(
          i + want.cols / 2 - tx * SITE_W,
          j + want.rows / 2 - ty * SITE_D
        );
        if (d < bestD) {
          bestD = d;
          best = block;
        }
      }
    }
    if (best) placed.push(best);
  }
  return placed;
}

/**
 * The site model. Featured pieces stand in their own material near the
 * middle; the rest of the catalogue rings them as one-storey foam context
 * blocks with their real footprints. With `allFinished`, every piece stands
 * in its own material at full height (the catalogue page).
 */
export function sitePlan(
  all: readonly Piece[],
  {
    allFinished = false,
    focus = null,
  }: { allFinished?: boolean; focus?: string | null } = {}
): Board {
  const inMaterial = all.filter((p) => allFinished || p.featured);
  const context = all.filter((p) => !(allFinished || p.featured));
  const wants: Want[] = [
    ...inMaterial.map((p, k): Want => {
      const [tx, ty] = FEATURED_AT[k % FEATURED_AT.length] ?? [0.5, 0.5];
      return {
        id: p.project.slug,
        cols: p.cols,
        rows: p.rows,
        storeys: p.storeys,
        material: p.finish.material,
        tx: allFinished ? 0.5 : tx,
        ty: allFinished ? 0.5 : ty,
      };
    }),
    ...context.map((p, k): Want => {
      // Round the edge of the site, evenly by angle.
      const a = (k / Math.max(1, context.length)) * Math.PI * 2 - Math.PI / 2;
      return {
        id: p.project.slug,
        cols: p.cols,
        rows: p.rows,
        storeys: 1,
        material: "foam",
        tx: 0.5 + Math.cos(a) * 0.5,
        ty: 0.5 + Math.sin(a) * 0.5,
      };
    }),
  ];
  // Bigger pieces first, so the small ones fill the gaps.
  const order = allFinished
    ? [...wants].sort((a, b) => b.cols * b.rows - a.cols * a.rows)
    : wants;
  return { blocks: place(order), focus };
}

export type Phase = {
  role: Experience;
  /** Phase number, counted from the first role. */
  n: number;
  current: boolean;
  tenure: string;
  months: number;
  /** Start and length along the plan's axis, 0..1. */
  start: number;
  span: number;
};

export type PhasingPlan = {
  /** Newest first, as the data comes. */
  phases: Phase[];
  /** The axis: its first month and the year marks along it (0..1). */
  from: string;
  /**
   * `phone` is false for a year mark that would print over the first or
   * last label on a phone's narrow axis (about 140px wide).
   */
  ticks: { label: string; at: number; phone: boolean }[];
  /** Months on the axis, for the plan's grid (one line per month). */
  months: number;
};

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/*
 * On a phone the axis takes the row's full width (about 350px): "Jun 2024"
 * takes its first 15 percent and "Now" its last 7, and a centred year mark
 * is about 28px (8 percent), so marks closer than these to either end would
 * print over the end labels.
 */
const PHONE_START = 0.2;
const PHONE_END = 0.88;

/**
 * The phasing plan: each role as a dated phase on one axis from the first
 * start to now. The current phase is basswood.
 */
export function phasingPlan(
  roles: readonly Experience[],
  today: Date
): PhasingPlan {
  const now = monthIndex(today);
  const first = Math.min(now, ...roles.map((r) => monthIndex(r.startDate)));
  const months = Math.max(1, now - first + 1);
  const order = [...roles].sort(
    (a, b) =>
      monthIndex(a.startDate) - monthIndex(b.startDate) ||
      a.company.localeCompare(b.company)
  );
  const phases = roles.map((role) => {
    const start = monthIndex(role.startDate);
    const end = role.endDate ? monthIndex(role.endDate) : now;
    const length = Math.max(1, end - start + 1);
    return {
      role,
      n: order.indexOf(role) + 1,
      current: !role.endDate,
      tenure: formatTenure(role.startDate, role.endDate ?? today),
      months: length,
      start: (start - first) / months,
      span: length / months,
    };
  });
  const firstYear = Math.floor(first / 12);
  const firstMonth = first % 12;
  const ticks: PhasingPlan["ticks"] = [
    { label: `${MONTHS[firstMonth] ?? ""} ${firstYear}`, at: 0, phone: true },
  ];
  for (let y = firstYear + 1; y * 12 <= now; y++) {
    const at = (y * 12 - first) / months;
    if (at > 0.12 && at < 0.88) {
      ticks.push({
        label: String(y),
        at,
        phone: at > PHONE_START && at < PHONE_END,
      });
    }
  }
  ticks.push({ label: "Now", at: 1, phone: true });
  return {
    phases,
    from: `${MONTHS[firstMonth] ?? ""} ${firstYear}`,
    ticks,
    months,
  };
}

/** `2026-01 to now`. */
export const phaseDates = (role: Experience) => {
  const fmt = (iso: string) => {
    const { year, month } = parseIsoDate(iso);
    return `${year}-${pad2(month)}`;
  };
  return `${fmt(role.startDate)} to ${role.endDate ? fmt(role.endDate) : "now"}`;
};

const MATERIAL_CODE: Record<Material, string> = {
  card: "c",
  wood: "w",
  grey: "g",
  foam: "f",
};

const CODE_MATERIAL: Record<string, Material> = {
  c: "card",
  w: "wood",
  g: "grey",
  f: "foam",
};

/**
 * The board as `data-scene-board`: `focus|id,cols,rows,storeys,m,i,j[,base];…`
 * and, for a site other than the full one, `|WxD`.
 */
export function encodeBoard(board: Board): string {
  const blocks = board.blocks
    .map((b) =>
      [
        b.id.replace(/[,;|]/g, ""),
        b.cols,
        b.rows,
        b.storeys,
        MATERIAL_CODE[b.material],
        b.i,
        b.j,
        ...(b.base ? [b.base] : []),
      ].join(",")
    )
    .join(";");
  const site = board.site ? `|${board.site.w}x${board.site.d}` : "";
  return `${board.focus ?? ""}|${blocks}${site}`;
}

const int = (v: string | undefined, min: number, max: number) => {
  const n = Number.parseInt(v ?? "", 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
};

/** Reads a board back; anything malformed is dropped rather than drawn. */
export function parseBoard(value: string | null): Board {
  if (!value) return { blocks: [], focus: null };
  const [focus = "", list = "", size = ""] = value.split("|");
  const [sw, sd] = size.split("x");
  const site =
    sw && sd ? { w: int(sw, 2, SITE_W), d: int(sd, 2, SITE_D) } : null;
  const { w, d } = site ?? DEFAULT_SITE;
  const blocks: Block[] = [];
  for (const entry of list.split(";")) {
    const [id, c, r, n, m, i, j, base] = entry.split(",");
    const material = CODE_MATERIAL[m ?? ""];
    if (!id || !material) continue;
    blocks.push({
      id,
      cols: int(c, 1, w),
      rows: int(r, 1, d),
      storeys: int(n, 1, 12),
      material,
      i: int(i, 0, w - 1),
      j: int(j, 0, d - 1),
      ...(base ? { base: int(base, 0, 24) } : {}),
    });
  }
  return { blocks, focus: focus || null, ...(site ? { site } : {}) };
}

/** The same board without its focus: whether two boards stand the same blocks. */
export const boardShape = (value: string | null) =>
  value ? value.slice(value.indexOf("|")) : "";

/**
 * One piece alone on its own small site, a bay clear all round: the
 * project page's turntable, where the section plane cuts it.
 */
export function soloBoard(piece: Piece): Board {
  return {
    focus: piece.project.slug,
    site: { w: piece.cols + 2, d: piece.rows + 2 },
    blocks: [
      {
        id: piece.project.slug,
        cols: piece.cols,
        rows: piece.rows,
        storeys: piece.storeys,
        material: piece.finish.material,
        i: 1,
        j: 1,
      },
    ],
  };
}

/**
 * The career as one building, built in sequence: each role a storey on the
 * one below, oldest at the foot, its width the months it lasted (two bays
 * at least, eight at most), each set a little off the storey under it so the
 * stack reads as phases. The current role is the open basswood frame on top.
 */
export function towerBoard(plan: PhasingPlan): Board {
  const rows = [...plan.phases].sort((a, b) => a.n - b.n);
  const site = { w: 12, d: 7 };
  const blocks = rows.map((phase, k): Block => {
    const cols = Math.min(8, Math.max(2, Math.round(phase.months / 3)));
    const shift = k % 2 === 0 ? 0 : 1;
    const i = Math.max(
      1,
      Math.min(site.w - 1 - cols, Math.round((site.w - cols) / 2) - 1 + shift)
    );
    return {
      id: phase.role.id,
      cols,
      rows: 3,
      storeys: 1,
      material: phase.current ? "wood" : "card",
      i,
      j: 2,
      base: k,
    };
  });
  return { blocks, focus: null, site };
}

/** A foam block a visitor set down on the 404's site; `n` counts every drop, so a block keeps its id. */
export type Drop = { i: number; j: number; n: number };

/**
 * The 404's cleared site with the foam blocks set down on it, two bays
 * square, one or two storeys by where they stand.
 */
export function dropBoard(drops: readonly Drop[]): Board {
  return {
    focus: null,
    blocks: drops.map((d): Block => ({
      id: `drop:${d.n}`,
      cols: 2,
      rows: 2,
      storeys: 1 + ((d.i + d.j) % 2),
      material: "foam",
      i: d.i,
      j: d.j,
    })),
  };
}

/** One thing set out on a review table: a comment card, a test block. */
export type TableItem = {
  id: string;
  storeys: number;
  material: Material;
};

/** The most a review table holds: five across, five deep for a card. */
const TABLE_ACROSS = 5;

/**
 * A review table: things of one size set out in rows on a site cut to fit
 * them, a bay of card between each, first at the north-west corner, as
 * cards are pinned to a model at a crit. The site is only as big as its
 * rows and a bay round them, so a table of one is a small base; an empty
 * table is a bare base the size of one item. Items past what the full 16
 * by 11 site takes are left off.
 */
export function tableBoard(
  items: readonly TableItem[],
  size: { cols: number; rows: number }
): Board {
  const { cols, rows } = size;
  const across = Math.max(
    1,
    Math.min(TABLE_ACROSS, Math.floor((SITE_W - 1) / (cols + 1)))
  );
  const deep = Math.max(1, Math.floor((SITE_D - 1) / (rows + 1)));
  const shown = items.slice(0, across * deep);
  const perRow = Math.max(1, Math.min(across, shown.length));
  const lines = Math.max(1, Math.ceil(shown.length / perRow));
  // A bay of card round the row at least, never more: one test block (or
  // the one blank card) stands on a small base, not alone on a wide one.
  const site = {
    w: Math.max(cols + 2, perRow * (cols + 1) + 1),
    d: Math.max(rows + 2, lines * (rows + 1) + 1),
  };
  // Centred across a site wider than the row (an empty or near-empty table).
  const left = Math.floor((site.w - (perRow * (cols + 1) + 1)) / 2);
  const blocks = shown.map((item, k): Block => ({
    id: item.id,
    cols,
    rows,
    storeys: Math.max(1, item.storeys),
    material: item.material,
    i: left + 1 + (k % perRow) * (cols + 1),
    j: 1 + Math.floor(k / perRow) * (rows + 1),
  }));
  return { blocks, focus: null, site };
}

/** The block standing on bay (`i`, `j`), if any. */
export const blockAt = (board: Pick<Board, "blocks">, i: number, j: number) =>
  board.blocks.find(
    (b) => i >= b.i && i < b.i + b.cols && j >= b.j && j < b.j + b.rows
  ) ?? null;
