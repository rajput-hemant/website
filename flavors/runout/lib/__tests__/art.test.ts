import {
  labelArt,
  motifOf,
  recordArt,
  sleeveArt,
  toneOf,
  wrap,
  type ArtSpec,
} from "@/flavors/runout/lib/art";
import { bandsFor, tracksOf } from "@/flavors/runout/lib/release";
import { describe, expect, it } from "vitest";

const spec = (patch: Partial<ArtSpec> = {}): ArtSpec => ({
  n: 1,
  title: "Infinitunes",
  catalogue: "HR 1001",
  year: 2023,
  seed: 12345,
  tracks: tracksOf(["Next.js", "TypeScript", "Tailwind"]),
  matrix: { A: "HR 1001 A 1Z", B: "HR 1001 B 1Z" },
  artist: "Ada Lovelace",
  imprint: "AL",
  live: true,
  ...patch,
});

const texts = (shapes: ReturnType<typeof labelArt>) =>
  shapes.flatMap((s) => (s.kind === "text" ? [s.text] : []));

describe("sleeve and label art", () => {
  it("is deterministic for the same release", () => {
    expect(sleeveArt(spec())).toEqual(sleeveArt(spec()));
    expect(labelArt(spec(), "A")).toEqual(labelArt(spec(), "A"));
  });

  it("varies with the seed", () => {
    expect(sleeveArt(spec({ n: 2, seed: 1 }))).not.toEqual(
      sleeveArt(spec({ n: 2, seed: 2 }))
    );
  });

  it("never gives catalogue neighbours the same ground or motif", () => {
    for (let n = 1; n < 40; n++) {
      expect(toneOf(n)).not.toEqual(toneOf(n + 1));
      expect(motifOf(n)).not.toBe(motifOf(n + 1));
    }
    // A bad position falls back to the first, never to nothing.
    expect(toneOf(0)).toEqual(toneOf(1));
    expect(motifOf(Number.NaN)).toBe(motifOf(1));
  });

  it("sets the catalogue number and title on the sleeve", () => {
    const words = sleeveArt(spec()).shapes.flatMap((s) =>
      s.kind === "text" ? [s.text] : []
    );
    expect(words).toContain("HR 1001");
    expect(words.join(" ")).toContain("Infinitunes");
  });

  it("labels each side with its tracks, and a blank side as blank", () => {
    expect(texts(labelArt(spec(), "A"))).toContain("Side A");
    const blank = spec({ tracks: { A: [], B: [] }, year: null });
    expect(texts(labelArt(blank, "B")).join(" ")).toMatch(/blank/i);
  });

  it("keeps a long or unicode title inside the sleeve", () => {
    const long = sleeveArt(
      spec({ title: "Ünïcødé 🎛️ ".repeat(12), artist: "" })
    );
    for (const shape of long.shapes) {
      if (shape.kind !== "text") continue;
      expect(shape.x).toBeGreaterThanOrEqual(0);
      expect(shape.x).toBeLessThanOrEqual(1000);
      expect(shape.y).toBeLessThanOrEqual(1000);
    }
  });

  it("wraps to a line budget with an ellipsis", () => {
    const lines = wrap("one two three four five six seven", 40, 200, 2, "sans");
    expect(lines.length).toBeLessThanOrEqual(2);
    expect(lines.at(-1)).toMatch(/…$/);
  });

  it("cuts a record with one ring per band", () => {
    const bands = bandsFor(tracksOf(["a", "b"]).A, 4);
    const rings = recordArt(bands).filter(
      (s) => s.kind === "circle" && s.width !== undefined && s.width > 1
    );
    expect(rings.length).toBeGreaterThanOrEqual(bands.length);
  });
});
