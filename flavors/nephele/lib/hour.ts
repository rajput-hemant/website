/**
 * One observation hour for the whole station. The plates are lit from
 * the visitor's own clock; the instruments read the same hour, so every
 * page is one station at one time of day: the lower the sun, the warmer
 * the chamber's lamp, the glass's beam and the plotting board's paper,
 * and each instrument notes when it was read. Pure; the hour binder
 * writes it to the page.
 */
import { lightAt } from "./atlas/light";

/** The station's hour before the visitor's clock is known (as the plates' poster). */
export const STANDARD = { clock: "10:30", night: false };

export type Hour = {
  /** 0 with the sun high (or at night) to 1 with it on the horizon. */
  warm: number;
  /** Degrees above the horizon, rounded. */
  height: number;
  /** "Read at 16:40 local time, the sun 18° up". */
  line: string;
};

export function hourOf(clock: string, night: boolean): Hour {
  const [hh = "10", mm = "30"] = clock.split(":");
  const hour = Number(hh) + Number(mm) / 60;
  const { elevation } = lightAt(hour, night);
  const height = Math.round(elevation);
  const warm = night ? 0 : Math.min(1, Math.max(0, (50 - elevation) / 36));
  return {
    warm: Math.round(warm * 100) / 100,
    height,
    line: `Read at ${clock} local time, the ${night ? "moon" : "sun"} ${height}° up`,
  };
}

/** The standard morning's line, as the server sets it. */
export const standardLine = hourOf(STANDARD.clock, STANDARD.night).line;
