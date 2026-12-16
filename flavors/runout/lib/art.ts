import {
  graphemes,
  RECORD,
  seeded,
  sideName,
  yearLabel,
  type Band,
  type Release,
  type Side,
} from "./release";

/**
 * The sleeve and label generator. It returns plain drawing primitives in a
 * 1000-unit square, so the same composition is rendered as SVG on the
 * server (posters, catalogue, print, the picker) and onto a canvas texture
 * for the live record. Colours are literal: a sleeve is a printed object and
 * looks the same in either theme.
 */

export type Font = "sans" | "mono";

export type Shape =
  | {
      kind: "rect";
      x: number;
      y: number;
      w: number;
      h: number;
      fill: string;
      opacity?: number;
    }
  | {
      /** A vertical gradient from `from` at the top to `to` at the bottom. */
      kind: "fade";
      x: number;
      y: number;
      w: number;
      h: number;
      from: string;
      to: string;
    }
  | {
      kind: "line";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      stroke: string;
      width: number;
      opacity?: number;
    }
  | {
      kind: "circle";
      cx: number;
      cy: number;
      r: number;
      fill?: string;
      stroke?: string;
      width?: number;
      opacity?: number;
    }
  | {
      kind: "text";
      x: number;
      y: number;
      text: string;
      size: number;
      weight: 300 | 400 | 500;
      font: Font;
      fill: string;
      anchor: "start" | "middle" | "end";
      /** Letter spacing in em. */
      tracking: number;
      opacity?: number;
    }
  | {
      /** One grapheme per glyph round a circle; angles in radians, clockwise from 12 o'clock. */
      kind: "arc";
      cx: number;
      cy: number;
      r: number;
      glyphs: { char: string; angle: number }[];
      size: number;
      font: Font;
      fill: string;
      opacity?: number;
    };

/** The single accent, shared by sleeves and labels. */
export const ACCENT = "#0e6b58";

type Tone = { ground: string; ink: string; soft: string; shade: string };

/**
 * Quiet board and paper tones, in catalogue order: every third sleeve is
 * dark, so the catalogue has a rhythm and no two neighbours share a ground.
 */
const TONES: readonly Tone[] = [
  { ground: "#e9e7e2", ink: "#161616", soft: "#64625e", shade: "#d6d3cc" },
  { ground: "#c4c3bf", ink: "#121212", soft: "#4f4e4b", shade: "#aeada8" },
  { ground: "#2a2b2b", ink: "#ebe9e4", soft: "#a3a19c", shade: "#3a3b3b" },
  { ground: "#f1efea", ink: "#181818", soft: "#6c6a65", shade: "#e0ddd6" },
  { ground: "#d3d1cb", ink: "#141414", soft: "#55534f", shade: "#bcb9b2" },
  { ground: "#141414", ink: "#e6e4df", soft: "#94928d", shade: "#262626" },
];

export type ArtSpec = Pick<
  Release,
  "n" | "title" | "catalogue" | "year" | "seed" | "tracks" | "matrix"
> & {
  /** The artist line: the owner's name. */
  artist: string;
  /** The imprint, printed on the label: the owner's initials. */
  imprint: string;
  /** Still in print: the one sleeve detail set in the accent. */
  live: boolean;
};

/** Average advance per em, used to wrap and to space arc glyphs the same everywhere. */
const ADVANCE: Record<Font, number> = { sans: 0.53, mono: 0.6 };

/** Words into lines no wider than `max` units; past `lines`, the last ends in an ellipsis. */
export function wrap(
  text: string,
  size: number,
  max: number,
  lines: number,
  font: Font = "sans"
): string[] {
  const perLine = Math.max(4, Math.floor(max / (size * ADVANCE[font])));
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let line: string[] = [];
  const width = (parts: readonly string[]) => graphemes(parts.join(" ")).length;
  for (const word of words) {
    // A word longer than a line is cut at the line's length.
    let rest = graphemes(word);
    while (rest.length > perLine) {
      if (line.length) {
        out.push(line.join(" "));
        line = [];
      }
      out.push(rest.slice(0, perLine).join(""));
      rest = rest.slice(perLine);
    }
    const piece = rest.join("");
    if (!piece) continue;
    if (line.length && width([...line, piece]) > perLine) {
      out.push(line.join(" "));
      line = [];
    }
    line.push(piece);
  }
  if (line.length) out.push(line.join(" "));
  if (out.length <= lines) return out;
  const kept = out.slice(0, lines);
  const last = graphemes(kept[lines - 1] ?? "");
  kept[lines - 1] = `${last.slice(0, Math.max(1, perLine - 1)).join("")}…`;
  return kept;
}

/** Position in the catalogue, from 0, for any `n` (a bad one counts as the first). */
const slot = (n: number) => (Number.isInteger(n) && n > 0 ? n - 1 : 0);

/** The sleeve's tone, by catalogue position: neighbours never share one. */
export const toneOf = (n: number): Tone =>
  TONES[slot(n) % TONES.length] ??
  TONES[0] ?? {
    ground: "#e9e7e2",
    ink: "#161616",
    soft: "#64625e",
    shade: "#d6d3cc",
  };

export type Motif = "horizon" | "field" | "aperture" | "plane" | "rule";
const MOTIFS: readonly Motif[] = [
  "horizon",
  "field",
  "aperture",
  "plane",
  "rule",
];

/**
 * The sleeve's motif, by catalogue position: five motifs against six
 * tones, so a pairing repeats only after thirty releases. The release's
 * own data then sets the motif's measures.
 */
export const motifOf = (n: number): Motif =>
  MOTIFS[slot(n) % MOTIFS.length] ?? "rule";

const text = (
  x: number,
  y: number,
  value: string,
  fill: string,
  options: Partial<
    Pick<
      Extract<Shape, { kind: "text" }>,
      "size" | "weight" | "font" | "anchor" | "tracking" | "opacity"
    >
  > = {}
): Shape => ({
  kind: "text",
  x,
  y,
  text: value,
  fill,
  size: options.size ?? 30,
  weight: options.weight ?? 400,
  font: options.font ?? "sans",
  anchor: options.anchor ?? "start",
  tracking: options.tracking ?? 0,
  ...(options.opacity !== undefined && { opacity: options.opacity }),
});

/**
 * A sleeve: a quiet ground, one motif drawn from the data, and small type.
 * The motif's measure comes from the release (the horizon's height from the
 * year, the field's lines from the stack, the aperture from the title), so
 * no two sleeves are alike and none is random.
 */
export function sleeveArt(spec: ArtSpec): { ground: string; shapes: Shape[] } {
  const tone = toneOf(spec.n);
  const motif = motifOf(spec.n);
  const rand = seeded(spec.seed ^ 0x9e3779b9);
  const shapes: Shape[] = [];
  const count = spec.tracks.A.length + spec.tracks.B.length;
  const yearStep = spec.year === null ? 5 : spec.year % 10;
  // Type sits top-left on most sleeves, bottom-left on the rest.
  const typeLow =
    motif === "horizon" || motif === "plane" ? false : rand() < 0.4;

  switch (motif) {
    case "horizon": {
      const y = 520 + yearStep * 26;
      shapes.push(
        {
          kind: "fade",
          x: 0,
          y,
          w: 1000,
          h: 1000 - y,
          from: tone.shade,
          to: tone.ground,
        },
        {
          kind: "line",
          x1: 0,
          y1: y,
          x2: 1000,
          y2: y,
          stroke: tone.ink,
          width: 1.5,
          opacity: 0.5,
        }
      );
      break;
    }
    case "field": {
      const lines = Math.min(56, Math.max(9, count * 5));
      const top = typeLow ? 90 : 300;
      const bottom = typeLow ? 700 : 900;
      const gap = 840 / (lines - 1);
      for (let i = 0; i < lines; i++) {
        const x = 80 + i * gap;
        shapes.push({
          kind: "line",
          x1: x,
          y1: top + rand() * 60,
          x2: x,
          y2: bottom - rand() * 60,
          stroke: tone.ink,
          width: 1.4,
          opacity: 0.32 + rand() * 0.3,
        });
      }
      break;
    }
    case "aperture": {
      const r = 170 + (graphemes(spec.title).length % 12) * 14;
      const cx = 560 + rand() * 120;
      const cy = typeLow ? 380 : 590;
      shapes.push(
        { kind: "circle", cx, cy, r, fill: tone.shade },
        {
          kind: "circle",
          cx,
          cy,
          r,
          stroke: tone.ink,
          width: 1.5,
          opacity: 0.45,
        }
      );
      break;
    }
    case "plane": {
      // Clear of the catalogue number at the foot.
      const w = 540 + yearStep * 28;
      const h = 380 + (count % 6) * 36;
      shapes.push({
        kind: "fade",
        x: 1000 - w - 80,
        y: 860 - h,
        w,
        h,
        from: tone.shade,
        to: tone.soft,
      });
      break;
    }
    case "rule": {
      shapes.push({
        kind: "line",
        x1: 80,
        y1: 618,
        x2: 920,
        y2: 618,
        stroke: tone.ink,
        width: 2,
        opacity: 0.85,
      });
      break;
    }
  }

  // Type at a size that still reads on a catalogue thumbnail.
  const titleSize = 46;
  const lead = 54;
  const titleLines = wrap(spec.title, titleSize, 620, 3);
  const baseY = typeLow ? 840 - titleLines.length * lead : 118;
  shapes.push(
    text(80, baseY, spec.artist, tone.ink, {
      size: 30,
      weight: 500,
      tracking: 0,
    })
  );
  titleLines.forEach((line, i) => {
    shapes.push(
      text(80, baseY + 58 + i * lead, line, tone.ink, {
        size: titleSize,
        weight: 300,
        tracking: -0.02,
      })
    );
  });
  const numberSize = 24;
  shapes.push(
    text(920, 930, spec.catalogue, tone.soft, {
      size: numberSize,
      font: "mono",
      anchor: "end",
      tracking: 0.04,
    })
  );
  if (spec.live) {
    // The one accent: a small square beside the catalogue number.
    const w =
      graphemes(spec.catalogue).length * numberSize * (ADVANCE.mono + 0.04);
    shapes.push({
      kind: "rect",
      x: 920 - w - 32,
      y: 913,
      w: 14,
      h: 14,
      fill: ACCENT,
    });
  }
  return { ground: tone.ground, shapes };
}

/** The label's radius in the label art's 1000-unit square, which spans the run-out. */
export const LABEL_R = (RECORD.label / RECORD.runout) * 500;

/** Glyphs for an arc of text, spaced by the shared advance and centred on `centre`. */
export function arcGlyphs(
  value: string,
  size: number,
  r: number,
  centre: number,
  font: Font = "mono"
): { char: string; angle: number }[] {
  const chars = graphemes(value);
  const step = (size * (ADVANCE[font] + 0.12)) / r;
  const start = centre - (step * (chars.length - 1)) / 2;
  return chars.map((char, i) => ({ char, angle: start + i * step }));
}

/**
 * One side's label and run-out etching, centred in a 1000-unit square that
 * spans the record out to the run-out. Outside the label only the etching
 * is drawn, so the record shows through.
 */
export function labelArt(spec: ArtSpec, side: Side): Shape[] {
  const tone = toneOf(spec.n);
  const c = 500;
  const R = LABEL_R;
  const tracks = spec.tracks[side];
  const shapes: Shape[] = [
    { kind: "circle", cx: c, cy: c, r: R, fill: tone.ground },
    {
      kind: "circle",
      cx: c,
      cy: c,
      r: R - 26,
      stroke: tone.ink,
      width: 1.2,
      opacity: 0.35,
    },
    text(c, c - 250, spec.imprint, tone.ink, {
      size: 30,
      weight: 500,
      anchor: "middle",
      tracking: 0.12,
    }),
    text(c, c - 212, spec.catalogue, tone.soft, {
      size: 20,
      font: "mono",
      anchor: "middle",
      tracking: 0.06,
    }),
  ];
  const titleLines = wrap(spec.title, 40, 470, 2);
  titleLines.forEach((line, i) => {
    shapes.push(
      text(c, c - 140 + i * 46 - (titleLines.length - 1) * 23, line, tone.ink, {
        size: 40,
        weight: 300,
        anchor: "middle",
        tracking: -0.01,
      })
    );
  });
  shapes.push(
    text(c - 110, c + 10, sideName(side), tone.ink, {
      size: 24,
      weight: 500,
      anchor: "end",
    }),
    text(c + 110, c + 10, "33⅓", tone.ink, { size: 24, weight: 500 })
  );
  const listed = tracks.slice(0, 4);
  listed.forEach((track, i) => {
    const name = wrap(track.name, 22, 400, 1, "mono")[0] ?? "";
    shapes.push(
      text(c, c + 92 + i * 32, `${track.code}  ${name}`, tone.ink, {
        size: 22,
        font: "mono",
        anchor: "middle",
        opacity: 0.85,
      })
    );
  });
  if (tracks.length > listed.length) {
    shapes.push(
      text(
        c,
        c + 92 + listed.length * 32,
        `+${tracks.length - listed.length}`,
        tone.soft,
        {
          size: 20,
          font: "mono",
          anchor: "middle",
        }
      )
    );
  }
  if (tracks.length === 0) {
    shapes.push(
      text(c, c + 92, "Blank side", tone.soft, {
        size: 22,
        font: "mono",
        anchor: "middle",
      })
    );
  }
  shapes.push(
    text(c, c + 290, yearLabel(spec.year), tone.soft, {
      size: 20,
      font: "mono",
      anchor: "middle",
      tracking: 0.06,
    }),
    { kind: "circle", cx: c, cy: c, r: 15, fill: "#0b0b0b" }
  );
  // The matrix number, scratched into the run-out at the top.
  const etchR = ((RECORD.label + RECORD.runout) / 2 / RECORD.runout) * 500;
  shapes.push({
    kind: "arc",
    cx: c,
    cy: c,
    r: etchR,
    glyphs: arcGlyphs(spec.matrix[side], 16, etchR, 0),
    size: 16,
    font: "mono",
    fill: "#ffffff",
    opacity: 0.42,
  });
  return shapes;
}

/** Vinyl: the base, a lifted band tone per level, and the rim light. */
export const VINYL = {
  base: "#0b0b0b",
  land: "#080808",
  band: (level: number) => {
    const v = Math.round(18 + level * 12);
    return `rgb(${v} ${v} ${v})`;
  },
  rim: "#ffffff",
};

/**
 * A record face in a 1000-unit square (radius 500): the disc, one ring per
 * band in its level's tone, faint grooves inside each band, the run-out and
 * the lead-in. The light's sheen is the stage's, drawn over it.
 */
export function recordArt(bands: readonly Band[]): Shape[] {
  const c = 500;
  const shapes: Shape[] = [
    { kind: "circle", cx: c, cy: c, r: 500, fill: VINYL.base },
  ];
  for (const band of bands) {
    const mid = ((band.inner + band.outer) / 2) * 500;
    const width = (band.outer - band.inner) * 500;
    shapes.push({
      kind: "circle",
      cx: c,
      cy: c,
      r: mid,
      stroke: VINYL.band(band.level),
      width,
    });
    const grooves = Math.max(2, Math.round(width / 7));
    for (let g = 1; g < grooves; g++) {
      shapes.push({
        kind: "circle",
        cx: c,
        cy: c,
        r: band.inner * 500 + (g * width) / grooves,
        stroke: "#ffffff",
        width: 0.6,
        opacity: 0.025 + band.level * 0.03,
      });
    }
  }
  // The run-out's wide spiral, read as rings, and the locked groove.
  for (let i = 0; i < 6; i++) {
    shapes.push({
      kind: "circle",
      cx: c,
      cy: c,
      r: (RECORD.label + 0.012 + i * 0.013) * 500,
      stroke: "#ffffff",
      width: 0.7,
      opacity: 0.05,
    });
  }
  shapes.push({
    kind: "circle",
    cx: c,
    cy: c,
    r: 497,
    stroke: VINYL.rim,
    width: 3,
    opacity: 0.1,
  });
  return shapes;
}
