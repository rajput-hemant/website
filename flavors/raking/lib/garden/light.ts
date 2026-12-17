/**
 * The light over the garden, from the visitor's own clock. The sun crosses
 * behind the garden from left to right: low and raking in the morning and
 * the evening, when every crest throws a shadow, high and flat at noon,
 * when the pattern nearly disappears. The dark theme is the same garden
 * under the moon: cool, dim and low.
 */
export type Light = {
  /** Unit vector toward the light. */
  dir: [number, number, number];
  /** Linear RGB of the direct light. */
  color: [number, number, number];
  /** Share of the light that comes from the sky, unshadowed. */
  ambient: number;
  /** Strength of the direct light. */
  intensity: number;
  /** Degrees above the gravel. */
  elevation: number;
  /** "morning", "noon", "evening" or "moon": for the caption. */
  phase: LightPhase;
};

export type LightPhase =
  "early" | "morning" | "noon" | "afternoon" | "evening" | "moon";

const DEG = Math.PI / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The sun's day runs 06:00 to 18:00; before and after it waits at the horizon. */
export function dayFraction(hour: number): number {
  return Math.min(0.985, Math.max(0.015, (hour - 6) / 12));
}

function vectorFor(
  elevation: number,
  azimuth: number
): [number, number, number] {
  const e = elevation * DEG;
  const a = azimuth * DEG;
  // Azimuth 0 is straight behind the garden (-z), positive to the right.
  return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)];
}

export function phaseOf(hour: number): LightPhase {
  if (hour < 7) return "early";
  if (hour < 11) return "morning";
  if (hour < 14) return "noon";
  if (hour < 17) return "afternoon";
  return "evening";
}

/** Daylight for a local hour (0 to 24, fractional), or moonlight when `dark`. */
export function lightAt(hour: number, dark: boolean): Light {
  if (dark) {
    const drift = ((hour % 24) / 24 - 0.5) * 30;
    return {
      dir: vectorFor(19, 38 + drift),
      color: [0.62, 0.72, 0.92],
      ambient: 0.22,
      intensity: 0.95,
      elevation: 19,
      phase: "moon",
    };
  }
  const t = dayFraction(hour);
  const arc = Math.sin(Math.PI * t);
  // Held low for longer than a true sun, so mornings and evenings rake.
  const elevation = lerp(10, 64, arc ** 1.4);
  const azimuth = lerp(-72, 72, t);
  const warm = 1 - arc;
  return {
    dir: vectorFor(elevation, azimuth),
    color: [1, lerp(0.985, 0.84, warm), lerp(0.95, 0.66, warm)],
    ambient: lerp(0.36, 0.6, arc),
    intensity: lerp(1.05, 0.85, arc),
    elevation,
    phase: phaseOf(hour),
  };
}

export const PHASE_NAME: Record<LightPhase, string> = {
  early: "first light",
  morning: "morning light",
  noon: "noon light",
  afternoon: "afternoon light",
  evening: "evening light",
  moon: "moonlight",
};
