"use client";

import * as React from "react";
import { carry, onCarry } from "@/flavors/nephele/lib/atlas/carry";

/** The carry is written in steps of this many stage widths (under a pixel). */
const STEP = 0.0004;
/** The farthest the wind can carry or lean a cloud, in steps, with room. */
const MOST = 200;

/** Every value a step can write, made once, so a frame never formats a number. */
let table: string[] | null = null;
function values(): string[] {
  if (!table) {
    table = [];
    for (let i = -MOST; i <= MOST; i++) table.push((i * STEP).toFixed(4));
  }
  return table;
}

const stepOf = (v: number) =>
  Math.max(-MOST, Math.min(MOST, Math.round(v / STEP))) + MOST;

/**
 * Lets the stage's lettered parts ride with the cloud while the wind
 * carries it: the sky's carry goes onto the stage as three custom
 * properties, which the letters and leaders read in a CSS translate
 * weighted by the height of their own anchor. Written only when a value
 * moves by a step, from a table of strings made once, and back to 0 when
 * the cloud rests or the sky goes.
 */
export function CarriedParts() {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const stage = ref.current?.parentElement;
    if (!stage) return;
    const text = values();
    let drift = MOST;
    let shear = MOST;
    let lift = MOST;
    const write = () => {
      const d = stepOf(carry.drift);
      const s = stepOf(carry.shear);
      const l = stepOf(carry.lift);
      if (d !== drift) stage.style.setProperty("--nf-drift", text[d] ?? "0");
      if (s !== shear) stage.style.setProperty("--nf-shear", text[s] ?? "0");
      if (l !== lift) stage.style.setProperty("--nf-lift", text[l] ?? "0");
      drift = d;
      shear = s;
      lift = l;
    };
    write();
    const off = onCarry(write);
    return () => {
      off();
      stage.style.removeProperty("--nf-drift");
      stage.style.removeProperty("--nf-shear");
      stage.style.removeProperty("--nf-lift");
    };
  }, []);
  return <span ref={ref} hidden />;
}
