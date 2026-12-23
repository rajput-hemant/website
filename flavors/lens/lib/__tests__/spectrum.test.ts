import { spectrumLines, wavelengthColor } from "@/flavors/lens/lib/spectrum";
import { describe, expect, it } from "vitest";

describe("spectrumLines", () => {
  it("draws one line per tool, repeated tools once", () => {
    const lines = spectrumLines(["Next.js", "TypeScript", "next.js", " "]);
    expect(lines.map((l) => l.name).sort()).toEqual(["Next.js", "TypeScript"]);
  });

  it("puts a tool at the same wavelength on every plate", () => {
    const a = spectrumLines(["Next.js", "Hono"]).find(
      (l) => l.name === "Next.js"
    );
    const b = spectrumLines(["Bun", "Rust", "Next.js"]).find(
      (l) => l.name === "Next.js"
    );
    expect(a?.nm).toBe(b?.nm);
  });

  it("keeps lines apart and inside the band, in order", () => {
    const stack = Array.from({ length: 14 }, (_, i) => `tool-${i}`);
    const lines = spectrumLines(stack);
    expect(lines).toHaveLength(14);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      expect(line?.at).toBeGreaterThanOrEqual(0.03);
      expect(line?.at).toBeLessThanOrEqual(0.97);
      const prev = lines[i - 1];
      if (prev && line) expect(line.at - prev.at).toBeGreaterThan(0.03);
    }
  });

  it("weighs the first listed tool brightest", () => {
    const lines = spectrumLines(["A", "B", "C"]);
    const weight = (name: string) => lines.find((l) => l.name === name)?.weight;
    expect(weight("A")).toBe(1);
    expect(weight("C")).toBe(0.45);
    expect(spectrumLines([])).toEqual([]);
  });
});

describe("wavelengthColor", () => {
  it("runs violet to red", () => {
    expect(wavelengthColor(450)).toMatch(/^#00[0-9a-f]{2}ff$/);
    expect(wavelengthColor(530)).toMatch(/^#[0-9a-f]{2}ff00$/);
    expect(wavelengthColor(660)).toBe("#ff0000");
  });
});
