/**
 * One observation hour for the whole station. The plates are lit from
 * the visitor's own clock; the instruments read the same hour, so every
 * page is one station at one time of day: the lower the sun, the warmer
 * the chamber's lamp, the glass's beam and the plotting board's paper,
 * and each instrument notes when it was read. Pure; the hour binder
 * writes it to the page.
 */
import { lightAt } from "./atlas/light";

export type Hour = {
  /** 0 with the sun high (or at night) to 1 with it on the horizon. */
  warm: number;
  /** Degrees above the horizon, rounded. */
  height: number;
  /** "Read at 16:40 local time, the sun 18° up", or what lights it. */
  line: string;
  /**
   * The bearing the light comes from, degrees clockwise from north, on a
   * board seen from above: the sun rises in the east, stands south at noon
   * and sets in the west, held inside 07:00 to 17:00 as the plates hold it;
   * the moon keeps the same path half a day apart.
   */
  bearing: number;
  /** How much of the day's light has gone by, 0 at 07:00 to 1 at 17:00. */
  day: number;
  /**
   * What lights the station: a sun the clock can have, the day lamp (the
   * day theme outside those hours), or the night sky. The drawings follow
   * it, so none shows a sun the note denies.
   */
  sky: "day" | "lamp" | "night";
};

/** The clock an instrument shows before the visitor's is read: an unread dial. */
export const UNREAD_CLOCK = "--:--";

/**
 * What every note says before the visitor's clock is known (the server's
 * render, and the page without script): the dial is unread, so it names
 * no hour and no light rather than a standard one.
 */
export const unreadLine = `Read at ${UNREAD_CLOCK} local time, the clock not yet taken`;

/**
 * Every shape a note can take, so its box is set to the longest before
 * the clock arrives and nothing below it moves when it does.
 */
export const hourLines = [
  unreadLine,
  "Read at 00:00 local time, under the night sky",
  "Read at 00:00 local time, by the day lamp",
  "Read at 00:00 local time, the sun 58° up",
];

/**
 * Whether the clock can have a sun to measure in the day theme. `lightAt`
 * holds it low outside 07:00 to 17:00 so a plate is never lit from below:
 * right for the picture, but no height to print.
 */
export const sunUp = (hour: number) => hour >= 7 && hour <= 17;

export function hourOf(clock: string, night: boolean): Hour {
  const [hh = "10", mm = "30"] = clock.split(":");
  const hour = Number(hh) + Number(mm) / 60;
  const { elevation } = lightAt(hour, night);
  const height = Math.round(elevation);
  const sky = night ? "night" : sunUp(hour) ? "day" : "lamp";
  // The moon keeps no clock, so the night never states a height.
  const where = {
    night: "under the night sky",
    day: `the sun ${height}° up`,
    lamp: "by the day lamp",
  }[sky];
  const warm = night ? 0 : Math.min(1, Math.max(0, (50 - elevation) / 36));
  const local = night ? (hour + 12) % 24 : hour;
  const day = (Math.min(17, Math.max(7, local)) - 7) / 10;
  return {
    warm: Math.round(warm * 100) / 100,
    height,
    line: `Read at ${clock} local time, ${where}`,
    bearing: Math.round(105 + day * 150),
    day: Math.round(day * 1000) / 1000,
    sky,
  };
}
