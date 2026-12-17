import type { Project } from "@/lib/data/types";

/**
 * A generated elevation for a project without a screenshot: linework derived
 * only from the project's own data (slug, stack, status), so the same project
 * always draws the same sheet and nothing about it is invented. The stack
 * sets the number of ruled bands, each marked with its schedule mark (S-01..),
 * and the archetype comes from the stack: a phone for mobile toolkits, a
 * terminal for command-line tools, a route ladder for APIs, a viewport for 3D
 * work, and a browser window for everything else.
 */
export type Archetype = "browser" | "phone" | "terminal" | "api" | "viewport";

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

export type Elevation = {
  archetype: Archetype;
  /** Plain words for the caption, e.g. "Browser elevation". */
  label: string;
  shapes: Shape[];
};

export const VIEW_W = 320;
export const VIEW_H = 200;

const MOBILE =
  /^(flutter|dart|react native|swift|swiftui|kotlin|android|ios|expo)$/i;
const CLI = /^(cli|bash|shell|zsh|tui)$/i;
const API =
  /^(hono|axum|express|fastapi|fastify|koa|actix|gin|flask|django|nestjs|graphql|rest)$/i;
const THREE = /^(three\.js|react three fiber|webgl|webgpu|glsl|babylon\.js)$/i;

export function archetypeOf(
  project: Pick<Project, "stack" | "name" | "tagline">
): Archetype {
  const stack = project.stack;
  if (stack.some((item) => MOBILE.test(item))) return "phone";
  if (stack.some((item) => CLI.test(item))) return "terminal";
  if (stack.some((item) => THREE.test(item))) return "viewport";
  if (stack.some((item) => API.test(item)) || /\bAPI\b/.test(project.name))
    return "api";
  return "browser";
}

const LABELS: Record<Archetype, string> = {
  browser: "Browser elevation",
  phone: "Device, front and side elevations",
  terminal: "Terminal elevation",
  api: "Route ladder, schematic",
  viewport: "Viewport elevation",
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
  const w = 220;
  const h = 134;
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

const DRAW: Record<
  Archetype,
  (project: Pick<Project, "stack">, rand: () => number) => Shape[]
> = {
  browser,
  phone,
  terminal,
  api,
  viewport,
};

export function elevationOf(
  project: Pick<Project, "slug" | "stack" | "name" | "tagline">
): Elevation {
  const archetype = archetypeOf(project);
  const rand = seeded(hashSlug(project.slug));
  return {
    archetype,
    label: LABELS[archetype],
    shapes: DRAW[archetype](project, rand),
  };
}
