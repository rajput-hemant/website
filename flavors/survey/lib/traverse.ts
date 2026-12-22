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

/**
 * The skyline beside the traverse: at each step north, the highest ground
 * within two years either side of the site's column. Where the walk itself is
 * level, this shows the hills it walks towards. Same samples as
 * `traverseProfile`.
 */
export function traverseSkyline(relief: Relief, site: Site, samples = 64) {
  const across = 24;
  return Array.from({ length: samples + 1 }, (_, i) => {
    const t = i / samples;
    const p = site.p * (1 - t);
    let h = 0;
    for (let j = 0; j <= across; j++) {
      const x = site.x + 2 * relief.yearW * ((2 * j) / across - 1);
      h = Math.max(h, heightAt(relief.summits, x, p));
    }
    return { t, h };
  });
}

export type Landmark = {
  /** 0 at the site, 1 at the north neat line. */
  t: number;
  label: string;
  kind: "site" | "boundary" | "summit";
};

/**
 * What the walk north from `site` passes, where it passes it: the other
 * sites of the same year (their northings on the column), the boundary with
 * employment, and the crest of any role it climbs. All read off the sheet.
 */
export function traverseLandmarks(relief: Relief, site: Site): Landmark[] {
  const at = (p: number) => 1 - p / site.p;
  const marks: Landmark[] = [
    ...relief.sites
      .filter((s) => s.year === site.year && s !== site && s.p < site.p)
      .map((s): Landmark => ({ t: at(s.p), label: s.name, kind: "site" })),
    { t: at(SHEET.BOUNDARY), label: "Boundary", kind: "boundary" },
    ...rolesCrossed(relief, site).map((s): Landmark => ({
      t: at(s.p),
      label: s.company,
      kind: "summit",
    })),
  ];
  return marks.filter((m) => m.t > 0 && m.t <= 1).sort((a, b) => a.t - b.t);
}
