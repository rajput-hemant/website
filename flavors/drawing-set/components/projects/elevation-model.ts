import type { Project } from "@/lib/data/types";

/**
 * A generated elevation for a project without a screenshot: linework derived
 * only from the project's own data (slug, stack, status), so the same project
 * always draws the same sheet and nothing about it is invented. The stack
 * sets the number of ruled bands, each marked with its schedule mark (S-01..),
 * and the archetype comes from the stack (and, for the two app types, the
 * tagline's own words): a phone for mobile toolkits, a terminal for
 * command-line tools, a route ladder for APIs, a viewport for 3D work, a
 * docs plan (sidebar and page) for static docs generators, a split plan with
 * presence marks for real-time workspaces, a player elevation for music and
 * media apps, a long section for landing pages, and a browser window for
 * everything else. Frame proportions vary per slug, so two drawings of one
 * archetype never read as one sheet copied.
 */
export type Archetype =
  | "browser"
  | "phone"
  | "terminal"
  | "api"
  | "viewport"
  | "docs"
  | "workspace"
  | "player"
  | "landing";

export type Stroke = "strong" | "soft" | "faint" | "accent";

export type Shape =
  | { kind: "path"; d: string; stroke: Stroke; dash?: boolean }
  | {
      kind: "rect";
      x: number;
      y: number;
      w: number;
      h: number;
      r?: number;
      stroke: Stroke;
      fill?: boolean;
    }
  | {
      kind: "circle";
      cx: number;
      cy: number;
      r: number;
      stroke: Stroke;
      fill?: boolean;
    }
  | {
      kind: "text";
      x: number;
      y: number;
      text: string;
      anchor?: "start" | "middle" | "end";
    };

/** Where band S-nn meets the drawing, in view units: redlines point here. */
export type Anchor = { mark: string; x: number; y: number };

export type Elevation = {
  archetype: Archetype;
  /** Plain words for the caption, e.g. "Browser elevation". */
  label: string;
  shapes: Shape[];
  /** One per band, S-01 first. */
  anchors: Anchor[];
};

export const VIEW_W = 320;
export const VIEW_H = 200;

const MOBILE =
  /^(flutter|dart|react native|swift|swiftui|kotlin|android|ios|expo)$/i;
const CLI = /^(cli|bash|shell|zsh|tui)$/i;
const API =
  /^(hono|axum|express|fastapi|fastify|koa|actix|gin|flask|django|nestjs|graphql|rest)$/i;
const THREE = /^(three\.js|react three fiber|webgl|webgpu|glsl|babylon\.js)$/i;
const DOCS = /^(vitepress|docusaurus|starlight|mkdocs|nextra|hugo|jekyll)$/i;
const LANDING = /^(qwik|qwikcity|astro|eleventy|11ty)$/i;
const REALTIME_STORE = /^(supabase|liveblocks|yjs|partykit|convex|firebase)$/i;
const REALTIME_WORDS = /\b(real-?time|collaborat\w*|multiplayer)\b/i;
const MEDIA_WORDS = /\b(music|player|audio|podcast|video|stream\w*)\b/i;

export function archetypeOf(
  project: Pick<Project, "stack" | "name" | "tagline">
): Archetype {
  const stack = project.stack;
  if (stack.some((item) => MOBILE.test(item))) return "phone";
  if (stack.some((item) => CLI.test(item))) return "terminal";
  if (stack.some((item) => THREE.test(item))) return "viewport";
  if (stack.some((item) => API.test(item)) || /\bAPI\b/.test(project.name))
    return "api";
  if (stack.some((item) => DOCS.test(item))) return "docs";
  if (
    stack.some((item) => REALTIME_STORE.test(item)) &&
    REALTIME_WORDS.test(project.tagline)
  )
    return "workspace";
  if (MEDIA_WORDS.test(project.tagline)) return "player";
  if (stack.some((item) => LANDING.test(item))) return "landing";
  return "browser";
}

/**
 * Why a project draws as its archetype, from its own data: the stack item or
 * the tagline words that chose it. Null for the browser default.
 */
export function archetypeReason(
  project: Pick<Project, "stack" | "name" | "tagline">
): string | null {
  const find = (re: RegExp) => project.stack.find((item) => re.test(item));
  const words = (re: RegExp) => re.exec(project.tagline)?.[0];
  switch (archetypeOf(project)) {
    case "phone":
      return `the stack lists ${find(MOBILE)}`;
    case "terminal":
      return `the stack lists ${find(CLI)}`;
    case "viewport":
      return `the stack lists ${find(THREE)}`;
    case "api": {
      const item = find(API);
      return item ? `the stack lists ${item}` : "the name says API";
    }
    case "docs":
      return `the stack lists ${find(DOCS)}`;
    case "workspace":
      return `the stack lists ${find(REALTIME_STORE)} and the brief says "${words(REALTIME_WORDS)}"`;
    case "player":
      return `the brief says "${words(MEDIA_WORDS)}"`;
    case "landing":
      return `the stack lists ${find(LANDING)}`;
    default:
      return null;
  }
}

const LABELS: Record<Archetype, string> = {
  browser: "Browser elevation",
  phone: "Device, front and side elevations",
  terminal: "Terminal elevation",
  api: "Route ladder, schematic",
  viewport: "Viewport elevation",
  docs: "Docs plan, sidebar and page",
  workspace: "Split plan with presence marks",
  player: "Player elevation",
  landing: "Long section through the page",
};

/** FNV-1a: a stable 32-bit hash of the slug. */
export function hashSlug(slug: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: a small seeded generator, so a slug always draws the same sheet. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const line = (x1: number, y1: number, x2: number, y2: number) =>
  `M${r1(x1)} ${r1(y1)}H${r1(x2)}${y2 === y1 ? "" : `V${r1(y2)}`}`;
const seg = (x1: number, y1: number, x2: number, y2: number) =>
  `M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}`;

const mark = (i: number) => `S-${String(i + 1).padStart(2, "0")}`;

/** A horizontal dimension: extension lines, the line, architectural ticks and a label. */
function hDim(
  x1: number,
  x2: number,
  y: number,
  from: number,
  label: string
): Shape[] {
  return [
    {
      kind: "path",
      d: `${seg(x1, from, x1, y + 4)}${seg(x2, from, x2, y + 4)}`,
      stroke: "faint",
    },
    { kind: "path", d: seg(x1 - 4, y, x2 + 4, y), stroke: "soft" },
    {
      kind: "path",
      d: `${seg(x1 - 3, y + 3, x1 + 3, y - 3)}${seg(x2 - 3, y + 3, x2 + 3, y - 3)}`,
      stroke: "strong",
    },
    { kind: "text", x: (x1 + x2) / 2, y: y - 3, text: label, anchor: "middle" },
  ];
}

/** A vertical dimension on the left. */
function vDim(
  y1: number,
  y2: number,
  x: number,
  from: number,
  label: string
): Shape[] {
  return [
    {
      kind: "path",
      d: `${seg(from, y1, x - 4, y1)}${seg(from, y2, x - 4, y2)}`,
      stroke: "faint",
    },
    { kind: "path", d: seg(x, y1 - 4, x, y2 + 4), stroke: "soft" },
    {
      kind: "path",
      d: `${seg(x - 3, y1 + 3, x + 3, y1 - 3)}${seg(x - 3, y2 + 3, x + 3, y2 - 3)}`,
      stroke: "strong",
    },
    {
      kind: "text",
      x: x - 4,
      y: (y1 + y2) / 2 + 2,
      text: label,
      anchor: "end",
    },
  ];
}

/** A box with crossed diagonals: the drafting sign for "image here". */
function imageBox(x: number, y: number, w: number, h: number): Shape[] {
  return [
    { kind: "rect", x, y, w, h, stroke: "soft" },
    {
      kind: "path",
      d: `${seg(x, y, x + w, y + h)}${seg(x + w, y, x, y + h)}`,
      stroke: "faint",
    },
  ];
}

/** Text as short ruled lines. */
function textLines(
  x: number,
  y: number,
  w: number,
  rows: number,
  rand: () => number
): Shape {
  let d = "";
  for (let i = 0; i < rows; i++) {
    const len = w * (0.55 + rand() * 0.45);
    d += line(x, y + i * 4, x + len, y + i * 4);
  }
  return { kind: "path", d, stroke: "faint" };
}

/** Each stack item's band gets its mark in the right margin, with a leader. */
function bandMarks(ys: number[], fromX: number, toX: number): Shape[] {
  return ys.flatMap((y, i) => [
    {
      kind: "path",
      d: seg(fromX, y, toX - 12, y),
      stroke: "faint",
      dash: true,
    } satisfies Shape,
    {
      kind: "circle",
      cx: fromX,
      cy: y,
      r: 1.2,
      stroke: "soft",
      fill: true,
    } satisfies Shape,
    {
      kind: "text",
      x: toX,
      y: y + 2,
      text: mark(i),
      anchor: "end",
    } satisfies Shape,
  ]);
}

function bandCount(project: Pick<Project, "stack">) {
  return Math.max(2, Math.min(6, project.stack.length));
}

function browser(project: Pick<Project, "stack">, rand: () => number): Shape[] {
  const x = 40;
  const y = 26;
  const w = Math.round(200 + rand() * 28);
  const h = Math.round(118 + rand() * 22);
  const shapes: Shape[] = [
    { kind: "rect", x, y, w, h, stroke: "strong" },
    { kind: "path", d: line(x, y + 12, x + w, y + 12), stroke: "strong" },
    { kind: "circle", cx: x + 7, cy: y + 6, r: 1.8, stroke: "soft" },
    { kind: "circle", cx: x + 13, cy: y + 6, r: 1.8, stroke: "soft" },
    { kind: "circle", cx: x + 19, cy: y + 6, r: 1.8, stroke: "soft" },
    { kind: "rect", x: x + 34, y: y + 3, w: 110, h: 6, r: 3, stroke: "faint" },
    {
      kind: "path",
      d: line(x + 8, y + 22, x + w - 8, y + 22),
      stroke: "faint",
    },
  ];
  const n = bandCount(project);
  const top = y + 28;
  const bandH = (h - 32) / n;
  const marks: number[] = [];
  for (let i = 0; i < n; i++) {
    const by = top + i * bandH;
    const cols = 1 + Math.floor(rand() * 3);
    const gap = 6;
    const cw = (w - 16 - gap * (cols - 1)) / cols;
    for (let c = 0; c < cols; c++) {
      const bx = x + 8 + c * (cw + gap);
      const bh = bandH - 5;
      if (i === 0 || rand() < 0.4) shapes.push(...imageBox(bx, by, cw, bh));
      else
        shapes.push(
          textLines(bx, by + 2, cw, Math.max(1, Math.floor(bh / 4)), rand)
        );
    }
    marks.push(by + bandH / 2 - 2);
  }
  shapes.push(...bandMarks(marks, x + w + 2, 312));
  shapes.push(...hDim(x, x + w, 178, y + h + 2, "VIEWPORT"));
  shapes.push(...vDim(y, y + h, 26, x - 2, "FOLD"));
  return shapes;
}

function phone(project: Pick<Project, "stack">, rand: () => number): Shape[] {
  const x = 112;
  const y = 18;
  const w = 74;
  const h = 148;
  const shapes: Shape[] = [
    { kind: "rect", x, y, w, h, r: 10, stroke: "strong" },
    {
      kind: "rect",
      x: x + 5,
      y: y + 12,
      w: w - 10,
      h: h - 24,
      r: 2,
      stroke: "soft",
    },
    {
      kind: "rect",
      x: x + w / 2 - 9,
      y: y + 4,
      w: 18,
      h: 4,
      r: 2,
      stroke: "soft",
    },
    {
      kind: "path",
      d: line(x + w / 2 - 10, y + h - 6, x + w / 2 + 10, y + h - 6),
      stroke: "soft",
    },
    // Side elevation, projected across.
    { kind: "rect", x: 222, y, w: 7, h, r: 3, stroke: "strong" },
    {
      kind: "path",
      d: `${line(229, y + 30, 231, y + 30)}${line(229, y + 44, 231, y + 44)}${line(229, y + 56, 231, y + 56)}`,
      stroke: "strong",
    },
    {
      kind: "path",
      d: `${seg(x + w + 4, y, 218, y)}${seg(x + w + 4, y + h, 218, y + h)}`,
      stroke: "faint",
      dash: true,
    },
  ];
  const n = bandCount(project);
  const sx = x + 9;
  const sw = w - 18;
  const top = y + 18;
  shapes.push(textLines(sx, top, sw, 2, rand));
  shapes.push({
    kind: "rect",
    x: sx,
    y: top + 10,
    w: sw,
    h: 26,
    stroke: "soft",
  });
  const keysTop = top + 42;
  const rowH = (h - 24 - 6 - (keysTop - y - 12)) / n;
  const cols = 3 + Math.floor(rand() * 2);
  const kw = (sw - (cols - 1) * 3) / cols;
  const marks: number[] = [];
  for (let i = 0; i < n; i++) {
    const ky = keysTop + i * rowH;
    for (let c = 0; c < cols; c++) {
      const accent = i === n - 1 && c === cols - 1;
      shapes.push({
        kind: "rect",
        x: sx + c * (kw + 3),
        y: ky,
        w: kw,
        h: rowH - 3,
        r: 1.5,
        stroke: accent ? "accent" : "faint",
      });
    }
    marks.push(ky + rowH / 2 - 1);
  }
  shapes.push(
    ...bandMarks(
      marks.map((m) => m),
      244,
      312
    ).filter((s) => s.kind !== "circle")
  );
  shapes.push(...hDim(x, x + w, 184, y + h + 2, "WIDTH"));
  shapes.push(...vDim(y, y + h, 90, x - 2, "HEIGHT"));
  return shapes;
}

function terminal(
  project: Pick<Project, "stack">,
  rand: () => number
): Shape[] {
  const x = 36;
  const y = 28;
  const w = 228;
  const h = 128;
  const shapes: Shape[] = [
    { kind: "rect", x, y, w, h, r: 3, stroke: "strong" },
    { kind: "path", d: line(x, y + 11, x + w, y + 11), stroke: "strong" },
    { kind: "circle", cx: x + 7, cy: y + 5.5, r: 1.8, stroke: "soft" },
    { kind: "circle", cx: x + 13, cy: y + 5.5, r: 1.8, stroke: "soft" },
  ];
  const n = bandCount(project);
  const rowH = (h - 22) / n;
  const marks: number[] = [];
  for (let i = 0; i < n; i++) {
    const ty = y + 20 + i * rowH;
    // The prompt chevron, then the command, then indented output.
    shapes.push({
      kind: "path",
      d: `M${x + 8} ${ty - 2}L${x + 11} ${ty}L${x + 8} ${ty + 2}`,
      stroke: "soft",
    });
    shapes.push({
      kind: "path",
      d: line(x + 15, ty, x + 15 + 40 + rand() * 90, ty),
      stroke: "soft",
    });
    const out = Math.max(0, Math.floor((rowH - 8) / 4));
    if (out > 0) shapes.push(textLines(x + 15, ty + 5, w - 40, out, rand));
    marks.push(ty);
  }
  const last = y + 20 + n * rowH - 6;
  shapes.push({
    kind: "path",
    d: `M${x + 8} ${r1(last - 2)}L${x + 11} ${r1(last)}L${x + 8} ${r1(last + 2)}`,
    stroke: "soft",
  });
  shapes.push({
    kind: "rect",
    x: x + 15,
    y: last - 3,
    w: 4,
    h: 6,
    stroke: "accent",
    fill: true,
  });
  shapes.push(...bandMarks(marks, x + w + 2, 312));
  shapes.push(...hDim(x, x + w, 176, y + h + 2, "80 COL"));
  return shapes;
}

function api(project: Pick<Project, "stack">, rand: () => number): Shape[] {
  const spineX = 92;
  const top = 26;
  const bottom = 162;
  const shapes: Shape[] = [
    { kind: "rect", x: 30, y: 82, w: 40, h: 26, stroke: "strong" },
    {
      kind: "path",
      d: line(36, 91, 62, 91) + line(36, 97, 56, 97),
      stroke: "faint",
    },
    { kind: "path", d: seg(70, 95, spineX, 95), stroke: "strong" },
    { kind: "path", d: seg(spineX, top, spineX, bottom), stroke: "strong" },
  ];
  const n = bandCount(project) + 1;
  const step = (bottom - top) / (n - 1);
  const marks: number[] = [];
  for (let i = 0; i < n; i++) {
    const ry = top + i * step;
    const len = 70 + rand() * 80;
    shapes.push({
      kind: "circle",
      cx: spineX,
      cy: ry,
      r: 2,
      stroke: "strong",
      fill: true,
    });
    shapes.push({
      kind: "path",
      d: seg(spineX, ry, spineX + 16, ry),
      stroke: "soft",
    });
    shapes.push({
      kind: "rect",
      x: spineX + 16,
      y: ry - 6,
      w: 22,
      h: 12,
      stroke: i === 0 ? "accent" : "soft",
    });
    shapes.push({
      kind: "rect",
      x: spineX + 42,
      y: ry - 6,
      w: len,
      h: 12,
      stroke: "faint",
    });
    shapes.push({
      kind: "path",
      d: line(spineX + 46, ry, spineX + 42 + len * (0.4 + rand() * 0.5), ry),
      stroke: "faint",
    });
    if (i < n - 1) marks.push(ry + step / 2);
  }
  shapes.push(...bandMarks(marks.slice(0, bandCount(project)), 258, 312));
  shapes.push(...vDim(top, bottom, 18, 26, ""));
  return shapes;
}

function viewport(
  project: Pick<Project, "stack">,
  rand: () => number
): Shape[] {
  const x = 40;
  const y = 26;
  const w = 220;
  const h = 134;
  const cx = x + w / 2;
  const cy = y + h / 2 + 4;
  const s = 30 + rand() * 8;
  const k = 0.866;
  // An isometric cube in the viewport: three visible faces, hidden edges dashed.
  const p = (u: number, v: number, z: number): [number, number] => [
    cx + (u - v) * s * k,
    cy + (u + v) * s * 0.5 - z * s,
  ];
  const P = (u: number, v: number, z: number) => p(u, v, z).map(r1).join(" ");
  const shapes: Shape[] = [
    { kind: "rect", x, y, w, h, stroke: "strong" },
    { kind: "path", d: line(x, y + 12, x + w, y + 12), stroke: "strong" },
    {
      kind: "path",
      d: `M${P(-0.5, -0.5, 0.5)}L${P(0.5, -0.5, 0.5)}L${P(0.5, 0.5, 0.5)}L${P(-0.5, 0.5, 0.5)}Z`,
      stroke: "strong",
    },
    {
      kind: "path",
      d: `M${P(0.5, -0.5, 0.5)}L${P(0.5, -0.5, -0.5)}L${P(0.5, 0.5, -0.5)}L${P(-0.5, 0.5, -0.5)}L${P(-0.5, 0.5, 0.5)}M${P(0.5, 0.5, 0.5)}L${P(0.5, 0.5, -0.5)}`,
      stroke: "strong",
    },
    {
      kind: "path",
      d: `M${P(-0.5, -0.5, 0.5)}L${P(-0.5, -0.5, -0.5)}L${P(0.5, -0.5, -0.5)}M${P(-0.5, -0.5, -0.5)}L${P(-0.5, 0.5, -0.5)}`,
      stroke: "faint",
      dash: true,
    },
    // Grid floor.
    {
      kind: "path",
      d: [-1, -0.5, 0, 0.5, 1]
        .map(
          (t) =>
            `M${P(t, -1, -0.5)}L${P(t, 1, -0.5)}M${P(-1, t, -0.5)}L${P(1, t, -0.5)}`
        )
        .join(""),
      stroke: "faint",
    },
    // Axis gizmo, bottom left.
    {
      kind: "path",
      d: `${seg(x + 14, y + h - 12, x + 28, y + h - 12)}${seg(x + 14, y + h - 12, x + 14, y + h - 26)}`,
      stroke: "soft",
    },
    {
      kind: "path",
      d: seg(x + 14, y + h - 12, x + 22, y + h - 18),
      stroke: "accent",
    },
  ];
  const n = bandCount(project);
  const marks: number[] = [];
  for (let i = 0; i < n; i++) {
    const ty = y + 20 + i * 8;
    shapes.push({
      kind: "rect",
      x: x + w - 40,
      y: ty - 2.5,
      w: 32,
      h: 5,
      stroke: "faint",
    });
    marks.push(ty);
  }
  shapes.push(...bandMarks(marks, x + w + 2, 312));
  shapes.push(...hDim(x, x + w, 178, y + h + 2, "CANVAS"));
  return shapes;
}

/** Docs plan: a sidebar tree, the page with headings and code blocks, an on-page outline. */
function docs(project: Pick<Project, "stack">, rand: () => number): Shape[] {
  const x = 34;
  const y = 24;
  const w = 232;
  const h = 138;
  const side = 52 + Math.round(rand() * 10);
  const outline = 40;
  const shapes: Shape[] = [
    { kind: "rect", x, y, w, h, stroke: "strong" },
    { kind: "path", d: line(x, y + 12, x + w, y + 12), stroke: "strong" },
    { kind: "rect", x: x + 6, y: y + 3, w: 22, h: 6, stroke: "soft" },
    {
      kind: "rect",
      x: x + w - 60,
      y: y + 3,
      w: 54,
      h: 6,
      r: 3,
      stroke: "faint",
    },
    {
      kind: "path",
      d: `${seg(x + side, y + 12, x + side, y + h)}${seg(x + w - outline, y + 12, x + w - outline, y + h)}`,
      stroke: "soft",
    },
  ];
  // The sidebar: groups of entries, one of them current.
  let ty = y + 20;
  const groups = 3 + Math.floor(rand() * 2);
  for (let g = 0; g < groups && ty < y + h - 10; g++) {
    shapes.push({
      kind: "path",
      d: line(x + 6, ty, x + side - 14, ty),
      stroke: "soft",
    });
    ty += 5;
    const items = 2 + Math.floor(rand() * 3);
    for (let i = 0; i < items && ty < y + h - 6; i++) {
      const current = g === 1 && i === 0;
      shapes.push({
        kind: "path",
        d: line(x + 10, ty, x + 10 + (side - 22) * (0.5 + rand() * 0.5), ty),
        stroke: current ? "accent" : "faint",
      });
      ty += 4.5;
    }
    ty += 3;
  }
  // The page: bands are its sections, each a heading over text or a code block.
  const n = bandCount(project);
  const px = x + side + 8;
  const pw = w - side - outline - 16;
  const top = y + 20;
  const bandH = (h - 24) / n;
  const marks: number[] = [];
  for (let i = 0; i < n; i++) {
    const by = top + i * bandH;
    shapes.push({
      kind: "path",
      d: line(px, by, px + pw * (0.35 + rand() * 0.3), by),
      stroke: "strong",
    });
    if (i % 2 === 1) {
      shapes.push({
        kind: "rect",
        x: px,
        y: by + 3,
        w: pw,
        h: Math.max(4, bandH - 8),
        stroke: "soft",
      });
      shapes.push(
        textLines(
          px + 4,
          by + 6,
          pw * 0.6,
          Math.max(1, Math.floor((bandH - 10) / 4)),
          rand
        )
      );
    } else {
      shapes.push(
        textLines(
          px,
          by + 5,
          pw,
          Math.max(1, Math.floor((bandH - 7) / 4)),
          rand
        )
      );
    }
    marks.push(by + bandH / 2 - 2);
  }
  // On this page: the outline, tick per section.
  for (let i = 0; i < n; i++) {
    const oy = top + i * 6;
    shapes.push({
      kind: "path",
      d: line(x + w - outline + 6, oy, x + w - 8, oy),
      stroke: i === 0 ? "accent" : "faint",
    });
  }
  shapes.push(...bandMarks(marks, x + w + 2, 312));
  shapes.push(...hDim(x, x + side, 178, y + h + 2, "NAV"));
  shapes.push(...hDim(x + side, x + w - outline, 178, y + h + 2, "PAGE"));
  return shapes;
}

/** Split plan: a page tree beside the document, with other people's cursors on it. */
function workspace(
  project: Pick<Project, "stack">,
  rand: () => number
): Shape[] {
  const x = 38;
  const y = 22;
  const w = 224;
  const h = 142;
  const tree = 56;
  const shapes: Shape[] = [
    { kind: "rect", x, y, w, h, r: 2, stroke: "strong" },
    { kind: "path", d: seg(x + tree, y, x + tree, y + h), stroke: "strong" },
  ];
  // The page tree: nested rows with disclosure carets.
  let ty = y + 10;
  for (let i = 0; i < 9 && ty < y + h - 8; i++) {
    const depth = i === 0 ? 0 : 1 + Math.floor(rand() * 2);
    const tx = x + 6 + depth * 6;
    shapes.push({
      kind: "path",
      d: `M${r1(tx)} ${r1(ty - 1.5)}L${r1(tx + 2.5)} ${r1(ty)}L${r1(tx)} ${r1(ty + 1.5)}`,
      stroke: "faint",
    });
    shapes.push({
      kind: "path",
      d: line(
        tx + 5,
        ty,
        tx + 5 + (tree - 20 - depth * 6) * (0.5 + rand() * 0.5),
        ty
      ),
      stroke: i === 2 ? "accent" : "faint",
    });
    ty += 9;
  }
  // The document: a title, then blocks (the bands), each with a drag handle.
  const dx = x + tree + 16;
  const dw = w - tree - 28;
  shapes.push({
    kind: "path",
    d: line(dx, y + 14, dx + dw * 0.6, y + 14),
    stroke: "strong",
  });
  const n = bandCount(project);
  const top = y + 24;
  const bandH = (h - 30) / n;
  const marks: number[] = [];
  for (let i = 0; i < n; i++) {
    const by = top + i * bandH;
    shapes.push({
      kind: "path",
      d: `${line(dx - 8, by + 1, dx - 6, by + 1)}${line(dx - 8, by + 3, dx - 6, by + 3)}`,
      stroke: "faint",
    });
    if (i === Math.floor(n / 2)) {
      // A table block.
      const rows = Math.max(1, Math.floor((bandH - 4) / 4));
      shapes.push({
        kind: "rect",
        x: dx,
        y: by,
        w: dw,
        h: rows * 4,
        stroke: "soft",
      });
      let d = "";
      for (let r = 1; r < rows; r++)
        d += line(dx, by + r * 4, dx + dw, by + r * 4);
      d += seg(dx + dw / 3, by, dx + dw / 3, by + rows * 4);
      if (d) shapes.push({ kind: "path", d, stroke: "faint" });
    } else {
      shapes.push(
        textLines(
          dx,
          by + 2,
          dw,
          Math.max(1, Math.floor((bandH - 3) / 4)),
          rand
        )
      );
    }
    marks.push(by + bandH / 2 - 1);
  }
  // Presence: two collaborators' cursors with their name flags.
  for (let c = 0; c < 2; c++) {
    const cx = dx + dw * (0.3 + rand() * 0.5);
    const cy = top + bandH * (0.6 + c * 1.3 + rand() * 0.4);
    shapes.push({
      kind: "path",
      d: `M${r1(cx)} ${r1(cy - 4)}V${r1(cy + 4)}`,
      stroke: "accent",
    });
    shapes.push({
      kind: "rect",
      x: r1(cx),
      y: r1(cy - 8),
      w: 12,
      h: 4,
      stroke: "accent",
      fill: c === 0,
    });
  }
  // Avatars stacked at the top right.
  for (let a = 0; a < 3; a++) {
    shapes.push({
      kind: "circle",
      cx: x + w - 10 - a * 6,
      cy: y + 8,
      r: 3,
      stroke: a === 0 ? "accent" : "soft",
    });
  }
  shapes.push(...bandMarks(marks, x + w + 2, 312));
  shapes.push(...hDim(x, x + tree, 180, y + h + 2, "TREE"));
  shapes.push(...hDim(x + tree, x + w, 180, y + h + 2, "DOCUMENT"));
  return shapes;
}

/** Player elevation: a grid of covers over a transport bar with its progress line. */
function player(project: Pick<Project, "stack">, rand: () => number): Shape[] {
  const x = 40;
  const y = 22;
  const w = 220;
  const h = 140;
  const bar = 22;
  const shapes: Shape[] = [
    { kind: "rect", x, y, w, h, r: 3, stroke: "strong" },
    {
      kind: "path",
      d: line(x, y + h - bar, x + w, y + h - bar),
      stroke: "strong",
    },
  ];
  // Rows of covers (the bands): square sleeves with a title line under each.
  const n = bandCount(project);
  const top = y + 8;
  const rowsH = h - bar - 12;
  const bandH = rowsH / n;
  const size = Math.min(bandH - 6, 26);
  const cols = Math.max(3, Math.floor((w - 16) / (size + 8)));
  const marks: number[] = [];
  for (let i = 0; i < n; i++) {
    const by = top + i * bandH;
    const shown = cols - (i % 2);
    for (let c = 0; c < shown; c++) {
      const bx = x + 8 + c * (size + 8);
      if (bx + size > x + w - 6) break;
      shapes.push({
        kind: "rect",
        x: r1(bx),
        y: r1(by),
        w: r1(size),
        h: r1(size),
        stroke: i === 0 && c === 1 ? "accent" : "soft",
      });
      shapes.push({
        kind: "circle",
        cx: r1(bx + size / 2),
        cy: r1(by + size / 2),
        r: r1(size * 0.28),
        stroke: "faint",
      });
      if (bandH - size > 4)
        shapes.push({
          kind: "path",
          d: line(
            bx,
            by + size + 2.5,
            bx + size * (0.5 + rand() * 0.5),
            by + size + 2.5
          ),
          stroke: "faint",
        });
    }
    marks.push(by + size / 2);
  }
  // The transport: previous, play, next, and the progress line with its head.
  const ty = y + h - bar / 2;
  const mid = x + w / 2;
  shapes.push({
    kind: "path",
    d: `M${r1(mid - 3)} ${r1(ty - 4)}L${r1(mid + 4)} ${r1(ty)}L${r1(mid - 3)} ${r1(ty + 4)}Z`,
    stroke: "strong",
  });
  shapes.push({
    kind: "path",
    d: `M${r1(mid - 14)} ${r1(ty - 3)}V${r1(ty + 3)}M${r1(mid + 14)} ${r1(ty - 3)}V${r1(ty + 3)}`,
    stroke: "soft",
  });
  const p0 = x + 10;
  const p1 = x + w - 10;
  const at = p0 + (p1 - p0) * (0.25 + rand() * 0.5);
  shapes.push({
    kind: "path",
    d: line(p0, y + h - bar + 3, p1, y + h - bar + 3),
    stroke: "faint",
  });
  shapes.push({
    kind: "path",
    d: line(p0, y + h - bar + 3, at, y + h - bar + 3),
    stroke: "accent",
  });
  shapes.push({
    kind: "circle",
    cx: r1(at),
    cy: y + h - bar + 3,
    r: 1.6,
    stroke: "accent",
    fill: true,
  });
  shapes.push(...bandMarks(marks, x + w + 2, 312));
  shapes.push(...hDim(x, x + w, 180, y + h + 2, "LIBRARY"));
  shapes.push(...vDim(y + h - bar, y + h, 26, x - 2, "BAR"));
  return shapes;
}

/** Long section: a tall landing page drawn in section, cut lines where it scrolls. */
function landing(project: Pick<Project, "stack">, rand: () => number): Shape[] {
  const x = 86;
  const y = 12;
  const w = 128;
  const h = 170;
  const shapes: Shape[] = [
    { kind: "rect", x, y, w, h, stroke: "strong" },
    { kind: "path", d: line(x, y + 8, x + w, y + 8), stroke: "soft" },
    {
      kind: "path",
      d: `${line(x + w - 30, y + 4, x + w - 24, y + 4)}${line(x + w - 20, y + 4, x + w - 14, y + 4)}${line(x + w - 10, y + 4, x + w - 5, y + 4)}`,
      stroke: "faint",
    },
  ];
  // The hero: a big headline, a line of text, a button.
  shapes.push({
    kind: "path",
    d: line(x + 10, y + 20, x + w * 0.75, y + 20),
    stroke: "strong",
  });
  shapes.push({
    kind: "path",
    d: line(x + 10, y + 26, x + w * 0.55, y + 26),
    stroke: "strong",
  });
  shapes.push(textLines(x + 10, y + 33, w * 0.6, 2, rand));
  shapes.push({
    kind: "rect",
    x: x + 10,
    y: y + 42,
    w: 26,
    h: 7,
    r: 3.5,
    stroke: "accent",
  });
  // Sections below the fold: the bands.
  const n = bandCount(project);
  const top = y + 58;
  const bandH = (h - 62) / n;
  const marks: number[] = [];
  for (let i = 0; i < n; i++) {
    const by = top + i * bandH;
    const cards = 2 + ((i + Math.floor(rand() * 2)) % 2);
    const gap = 4;
    const cw = (w - 20 - gap * (cards - 1)) / cards;
    for (let c = 0; c < cards; c++) {
      shapes.push({
        kind: "rect",
        x: r1(x + 10 + c * (cw + gap)),
        y: r1(by),
        w: r1(cw),
        h: r1(bandH - 4),
        stroke: "faint",
      });
    }
    marks.push(by + bandH / 2 - 2);
  }
  // The fold, as a cut line across the section.
  shapes.push({
    kind: "path",
    d: seg(x - 14, y + 54, x + w + 14, y + 54),
    stroke: "accent",
    dash: true,
  });
  shapes.push({
    kind: "text",
    x: x - 16,
    y: y + 56,
    text: "FOLD",
    anchor: "end",
  });
  shapes.push(...bandMarks(marks, x + w + 2, 312));
  shapes.push(...vDim(y, y + h, 40, x - 2, "SCROLL"));
  return shapes;
}

const DRAW: Record<
  Archetype,
  (project: Pick<Project, "stack">, rand: () => number) => Shape[]
> = {
  browser,
  phone,
  terminal,
  api,
  viewport,
  docs,
  workspace,
  player,
  landing,
};

const BAND_PATH = /^M([\d.]+) ([\d.]+)L/;

/** The band anchors: where each mark's leader leaves the drawing. */
function anchorsOf(shapes: Shape[]): Anchor[] {
  const anchors: Anchor[] = [];
  shapes.forEach((shape, i) => {
    if (shape.kind !== "text" || !/^S-\d\d$/.test(shape.text)) return;
    const leader = [shapes[i - 1], shapes[i - 2]].find(
      (s) => s?.kind === "path" && s.dash
    );
    const match = leader?.kind === "path" ? BAND_PATH.exec(leader.d) : null;
    anchors.push({
      mark: shape.text,
      x: match ? Number(match[1]) : shape.x - 12,
      y: match ? Number(match[2]) : shape.y - 2,
    });
  });
  return anchors;
}

export function elevationOf(
  project: Pick<Project, "slug" | "stack" | "name" | "tagline">
): Elevation {
  const archetype = archetypeOf(project);
  const rand = seeded(hashSlug(project.slug));
  const shapes = DRAW[archetype](project, rand);
  return {
    archetype,
    label: LABELS[archetype],
    shapes,
    anchors: anchorsOf(shapes),
  };
}
