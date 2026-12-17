import type { Pt } from "./path";
import { endsOf, fillName, signNo, X_HEIGHT_MM, type Sign } from "./sign";

/** The job's lettering on the pattern, in x-heights. */
export const JOB_SIZE = 0.18;

/** The paper under a sign, in x-heights: the sign's box and a margin. */
export type Sheet = { x0: number; y0: number; x1: number; y1: number };

/**
 * The pattern's paper under a sign, in x-heights: the sign's box and a
 * margin, widened (or lengthened) to the frame's `aspect` when one is
 * given, so the paper fills the frame whatever its shape.
 */
export function sheetOf(sign: Sign, aspect = 0): Sheet {
  const { box } = sign;
  let x0 = box.x0 - 1.4;
  let x1 = box.x1 + 1.4;
  let y0 = box.y0 - 1.3;
  let y1 = box.y1 + 1.1;
  if (aspect > 0) {
    const w = x1 - x0;
    const h = y1 - y0;
    if (w / h < aspect) {
      const grow = (h * aspect - w) / 2;
      x0 -= grow;
      x1 += grow;
    } else {
      const grow = (w / aspect - h) / 2;
      y0 -= grow * 1.1;
      y1 += grow * 0.9;
    }
  }
  return { x0, y0, x1, y1 };
}

type Ctx = Pick<
  CanvasRenderingContext2D,
  | "beginPath"
  | "moveTo"
  | "lineTo"
  | "stroke"
  | "fill"
  | "arc"
  | "fillRect"
  | "fillText"
  | "setLineDash"
  | "save"
  | "restore"
  | "lineWidth"
  | "strokeStyle"
  | "fillStyle"
  | "lineCap"
  | "lineJoin"
  | "font"
  | "globalAlpha"
  | "globalCompositeOperation"
  | "textBaseline"
>;

/** Canvas pixels for a point on the sheet (canvas y runs down). */
function mapper(sheet: Sheet, w: number, h: number) {
  const sx = w / (sheet.x1 - sheet.x0);
  const sy = h / (sheet.y1 - sheet.y0);
  return {
    x: (p: Pt) => (p.x - sheet.x0) * sx,
    y: (p: Pt) => (sheet.y1 - p.y) * sy,
    scale: sx,
  };
}

function trace(ctx: Ctx, points: readonly Pt[], m: ReturnType<typeof mapper>) {
  points.forEach((p, i) => {
    if (i === 0) ctx.moveTo(m.x(p), m.y(p));
    else ctx.lineTo(m.x(p), m.y(p));
  });
}

/**
 * The bender's pattern, full size on paper: the guide lines the letters
 * stand on, the tube's centre line drawn in charcoal (a back-bend dashed,
 * where it runs behind), a ring at each electrode, and the ticket of the
 * job in the corner. The paper is drawn as an albedo: the bench lights it.
 */
export function drawPattern(
  ctx: Ctx,
  sign: Sign,
  sheet: Sheet,
  w: number,
  h: number,
  colours: { paper: string; line: string; guide: string; mono?: string },
  /** Write the job on it: only where the frame is large enough to read it. */
  writeJob = true
) {
  const m = mapper(sheet, w, h);
  ctx.save();
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.fillStyle = colours.paper;
  ctx.fillRect(0, 0, w, h);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Guides: the baseline and x-height of every line of the legend.
  ctx.strokeStyle = colours.guide;
  ctx.lineWidth = Math.max(1, m.scale * 0.012);
  const scale = sign.monogram ? 1.5 : 1;
  sign.legend.forEach((_, i) => {
    for (const y of [0, 1]) {
      const yy = (-i * 2.5 + y) * scale;
      ctx.beginPath();
      ctx.moveTo(
        m.x({ x: sign.box.x0 - 0.9, y: yy, z: 0 }),
        m.y({ x: 0, y: yy, z: 0 })
      );
      ctx.lineTo(
        m.x({ x: sign.box.x1 + 0.9, y: yy, z: 0 }),
        m.y({ x: 0, y: yy, z: 0 })
      );
      ctx.stroke();
    }
  });
  // The centre line.
  ctx.strokeStyle = colours.line;
  ctx.lineWidth = Math.max(1.2, m.scale * 0.022);
  for (const unit of sign.units) {
    for (const run of unit.runs) {
      ctx.setLineDash(run.lit ? [] : [m.scale * 0.08, m.scale * 0.07]);
      ctx.beginPath();
      trace(ctx, run.points, m);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    const ends = endsOf(unit);
    if (ends) {
      for (const e of [ends.start, ends.end]) {
        ctx.beginPath();
        ctx.arc(m.x(e), m.y(e), m.scale * sign.radius * 1.9, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  // The job's ticket, as the bender writes it on the pattern.
  if (!writeJob) {
    ctx.restore();
    return;
  }
  ctx.fillStyle = colours.line;
  ctx.textBaseline = "alphabetic";
  const size = Math.max(9, m.scale * JOB_SIZE);
  ctx.font = `500 ${size}px ${colours.mono ?? "ui-monospace, Menlo, monospace"}`;
  // Anchored to the sign, not the paper's edge, so it stays by its job.
  const left = m.x({ x: sign.box.x0 - 0.9, y: 0, z: 0 });
  const bottom = m.y({ x: 0, y: sign.box.y0 - 0.85, z: 0 });
  ctx.fillText(
    `No. ${signNo(sign.index)}   ${sign.diameter} MM   ${fillName(sign.fill).toUpperCase()}`,
    left,
    bottom
  );
  ctx.fillText(
    `X-HT ${X_HEIGHT_MM} MM   ${sign.stats.electrodes} ELECTRODES   SEEN FROM THE FACE`,
    left,
    bottom - size * 1.5
  );
  ctx.restore();
}

/**
 * The light map, three soft masks of the lit tube: the glow the sign's own
 * gas throws on the paper (red), a swash's (green), both wide and soft;
 * and a tight one of every lit run (blue), for the halo seen around the
 * glass. Unlit, the red and green are the soft shadow the tube casts.
 * Softened with the canvas's blur where it has one, or else by strokes
 * laid wider and fainter.
 */
export function drawGlow(
  ctx: Ctx & { filter?: string },
  sign: Sign,
  sheet: Sheet,
  w: number,
  h: number
) {
  const m = mapper(sheet, w, h);
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash([]);
  const blur = typeof ctx.filter === "string";
  const stroke = (
    colour: string,
    lit: (role: string) => boolean,
    width: number,
    spread: number
  ) => {
    ctx.strokeStyle = colour;
    const draw = (lw: number, alpha: number) => {
      ctx.lineWidth = Math.max(1, lw * m.scale);
      ctx.globalAlpha = alpha;
      for (const unit of sign.units) {
        if (!lit(unit.role)) continue;
        ctx.beginPath();
        for (const run of unit.runs) if (run.lit) trace(ctx, run.points, m);
        ctx.stroke();
      }
    };
    if (blur) {
      ctx.filter = `blur(${Math.max(0.5, spread * m.scale)}px)`;
      draw(width, 1);
      ctx.filter = "none";
    } else {
      for (let k = 1; k <= 6; k++) draw(width + (spread * 2.4 * k) / 6, 0.22);
    }
  };
  stroke("#f00", (r) => r === "legend", 0.12, 0.34);
  stroke("#0f0", (r) => r === "swash", 0.12, 0.34);
  stroke("#00f", () => true, sign.radius * 2, 0.09);
  ctx.restore();
}
