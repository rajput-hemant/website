import {
  COLS,
  displayText,
  marqueeAt,
  marqueeSteps,
  renderDisplay,
  ROWS,
  shortName,
  stripCells,
  textWidth,
} from "@/flavors/device/lib/display";
import { describe, expect, it } from "vitest";

const lit = (dots: Uint8Array, rows: number) =>
  Array.from(dots.slice(COLS, (rows + 1) * COLS)).filter((d) => d === 2).length;

describe("device display", () => {
  it("lights the same dots for the same program", () => {
    const a = renderDisplay({ index: 2, count: 9, name: "Lipi" });
    const b = renderDisplay({ index: 2, count: 9, name: "Lipi" });
    expect(a).toEqual(b);
    expect(a).toHaveLength(COLS * ROWS);
  });

  it("spells the name in capitals, dropping only what it has no letter for", () => {
    expect(displayText("Three.js Journey")).toBe("THREE.JS JOURNEY");
    expect(displayText("JioSaavn API (Rust)")).toBe("JIOSAAVN API (RUST)");
    expect(displayText("Café  *Noir*")).toBe("CAFE NOIR");
  });

  it("rests on a short name that fits, taken from the name itself", () => {
    for (const name of [
      "Lipi",
      "Infinitunes",
      "Three.js Journey",
      "JioSaavn API (Rust)",
      "rajputhemant.me",
    ]) {
      const short = shortName(name);
      expect(textWidth(short)).toBeLessThanOrEqual(COLS);
      expect(displayText(name).startsWith(short.replace(/\.$/, ""))).toBe(true);
    }
    expect(shortName("Lipi")).toBe("LIPI");
    expect(shortName("Three.js Journey")).toBe("THREE.JS");
    expect(shortName("Calculator")).toBe("CALCULATOR");
    expect(shortName("Infinitunes")).toBe("INFINITUNES");
  });

  it("runs the whole name across once, then comes to rest", () => {
    const name = "Three.js Journey";
    const steps = marqueeSteps(name);
    expect(marqueeAt(name, 0)).toEqual({ text: "THREE.JS JOURNEY", x: COLS });
    expect(marqueeAt(name, steps)).toEqual({ text: "THREE.JS", x: 0 });
    expect(marqueeAt(name)).toEqual(marqueeAt(name, steps + 40));
    // A name that fits only slides in.
    expect(marqueeSteps("Lipi")).toBe(COLS);
    // At rest the letters are on; mid-run they differ.
    const rest = renderDisplay({ index: 0, count: 9, name });
    const mid = renderDisplay({ index: 0, count: 9, name, step: 20 });
    expect(lit(rest, 7)).toBeGreaterThan(0);
    expect(mid).not.toEqual(rest);
  });

  it("marks only the selected program in signal", () => {
    const dots = renderDisplay({ index: 3, count: 9, name: "x" });
    expect(dots.includes(3)).toBe(true);
    const none = renderDisplay({ index: null, count: 9, name: "" });
    expect(none.includes(3)).toBe(false);
  });

  it("fits one strip cell per program inside the matrix", () => {
    const cells = stripCells(12);
    expect(cells).toHaveLength(12);
    const last = cells.at(-1);
    expect(last && last.x + last.w).toBeLessThanOrEqual(COLS);
  });
});
