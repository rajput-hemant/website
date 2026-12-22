import { heightAt, SHEET, type Relief, type Site } from "./relief";

/** Bearing in whole degrees clockwise from north, from one ground point to another as the sheet draws them. */
export function bearing(
  from: { x: number; p: number },
  to: { x: number; p: number }
) {
  const deg = (Math.atan2(to.x - from.x, from.p - to.p) * 180) / Math.PI;
  return Math.round((deg + 360) % 360);
}

/**
 * "2 years east", from the years two sites were made. Sites carry a year
 * only, so the distance is told in whole years; within a year they are
 * spaced for legibility, not dated.
 */
export function yearsApart(from: Pick<Site, "year">, to: Pick<Site, "year">) {
  const years = Math.abs(to.year - from.year);
  if (years === 0) return "the same year";
  return `${years} year${years === 1 ? "" : "s"} ${to.year > from.year ? "east" : "west"}`;
}

/**
 * The ground along a traverse that walks north from a site, up its year's
 * column to the north neat line: level on the own-work lowland, rising
 * where roles were running that year. Heights in months, at `samples`
 * points from the site (0) to the neat line (1).
 */
export function traverseProfile(relief: Relief, site: Site, samples = 64) {
  return Array.from({ length: samples + 1 }, (_, i) => {
    const t = i / samples;
    const p = site.p * (1 - t);
    return { t, h: heightAt(relief.summits, site.x, p) };
  });
}

/** Roles whose hills the traverse north from `site` crosses (above a contour's height). */
export function rolesCrossed(relief: Relief, site: Site) {
  return relief.summits.filter(
    (s) => heightAt([s], site.x, s.p) >= SHEET.INTERVAL
  );
}
