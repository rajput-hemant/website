/**
 * Experience's sympathetic pendulums: every role a pendulum hung from one
 * slack cord, as tall as the role was long. Set one swinging and the cord
 * carries its swing to the others, each taking up as much of it as its own
 * time ran beside the driver's: a role that ran wholly within the driver's
 * months swings as wide, one that never met it hangs still. Pure and
 * deterministic; the page and the tests read it.
 */

export type SympathyRole = {
  id: string;
  company: string;
  /** Month index the role began (`monthIndex`). */
  start: number;
  /** Month index it ended, or today's for a running role. */
  end: number;
  running: boolean;
};

export type Bob = {
  id: string;
  company: string;
  months: number;
  /** The rod's length, 0.42 to 1 of the longest. */
  length: number;
  /** The swing's period in seconds, for a rod of 0.3 to 1 m. */
  period: number;
  running: boolean;
};

/** The driver's swing, degrees from the vertical, when it is let go. */
export const DRIVE_DEG = 12;
/** The widest pull a hand can give, degrees. */
export const PULL_MAX_DEG = 18;
/** How long a swing rings, seconds. */
export const SWING_SECONDS = 6.4;

const G = 9.81;

/** Months a role ran, at least one. */
export const monthsOf = (r: SympathyRole) => Math.max(1, r.end - r.start);

/** Months two roles ran at once. */
export function overlap(a: SympathyRole, b: SympathyRole): number {
  return Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));
}

/** The roles oldest first, as the pendulums hang from left to right. */
export function byStart<T extends SympathyRole>(roles: readonly T[]): T[] {
  return [...roles].sort(
    (a, b) => a.start - b.start || a.end - b.end || a.id.localeCompare(b.id)
  );
}

/**
 * The pendulums, in the roles' order: a rod as long as the square root of
 * the role's share of the longest role (so a short role still hangs
 * clear), and a period from that length as a real rod of 0.3 to 1 m.
 */
export function bobsFor(roles: readonly SympathyRole[]): Bob[] {
  const longest = Math.max(1, ...roles.map(monthsOf));
  return roles.map((r) => {
    const months = monthsOf(r);
    const length = 0.42 + 0.58 * Math.sqrt(months / longest);
    const metres = 0.3 + 0.7 * ((length - 0.42) / 0.58);
    return {
      id: r.id,
      company: r.company,
      months,
      length,
      period: 2 * Math.PI * Math.sqrt(metres / G),
      running: r.running,
    };
  });
}

export type Response = {
  /** Months this role ran beside the driver. */
  shared: number;
  /** Its own months. */
  months: number;
  /** Its swing as a share of the driver's, 0 to 1 (1 for the driver). */
  share: number;
};

/**
 * Each pendulum's response to `driver`: the share of its own months that
 * ran beside the driver's. The driver itself answers 1.
 */
export function responses(
  roles: readonly SympathyRole[],
  driver: number
): Response[] {
  const d = roles[driver];
  return roles.map((r, i) => {
    const months = monthsOf(r);
    if (!d) return { shared: 0, months, share: 0 };
    if (i === driver) return { shared: months, months, share: 1 };
    const shared = overlap(d, r);
    return { shared, months, share: Math.min(1, shared / months) };
  });
}

/** The pendulum that answers most (ties to the first), or -1 if none moves. */
export function loudest(rs: readonly Response[], driver: number): number {
  let best = -1;
  let most = 0;
  rs.forEach((r, i) => {
    if (i !== driver && r.share > most) {
      most = r.share;
      best = i;
    }
  });
  return best;
}

export type SwingKey = { offset: number; deg: number };

/**
 * A swing as keyframes, `fps` a second for `seconds`: the driver let go at
 * `amp` degrees rings down from there; a sympathetic pendulum starts at rest
 * and builds up through the cord before it rings down too. The last key is
 * exactly at rest, so the animation ends where the drawing stands.
 */
export function swingKeys(
  amp: number,
  period: number,
  driver: boolean,
  seconds = SWING_SECONDS,
  fps = 30
): SwingKey[] {
  const n = Math.max(2, Math.round(seconds * fps));
  const w = (2 * Math.PI) / Math.max(0.2, period);
  const decay = seconds / 4.6;
  const keys: SwingKey[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * seconds;
    const fade = Math.exp(-t / decay);
    const deg = driver
      ? amp * fade * Math.cos(w * t)
      : amp * (1 - Math.exp(-t / 0.7)) * fade * Math.sin(w * t);
    keys.push({
      offset: i / n,
      deg: i === n ? 0 : Math.round(deg * 100) / 100,
    });
  }
  return keys;
}

/** "12 of its 15 months". */
export function sharedText(r: Response): string {
  const unit = r.months === 1 ? "month" : "months";
  if (r.shared >= r.months) return `all ${r.months} of its ${unit}`;
  if (r.shared === 0) return `none of its ${r.months} ${unit}`;
  return `${r.shared} of its ${r.months} ${unit}`;
}

/** The pull a horizontal drag of `dx` px gives a rod `rod` px long, in degrees. */
export function pullDeg(dx: number, rod: number): number {
  const deg = (Math.atan2(dx, Math.max(1, rod)) * 180) / Math.PI;
  return Math.max(-PULL_MAX_DEG, Math.min(PULL_MAX_DEG, deg));
}

/**
 * The role that shared the most months with the others (ties to the
 * latest), so the page opens on a swing that reaches the most rods.
 */
export function mostShared(roles: readonly SympathyRole[]): number {
  let best = 0;
  let most = -1;
  roles.forEach((r, i) => {
    let sum = 0;
    roles.forEach((o, j) => {
      if (j !== i) sum += overlap(r, o);
    });
    if (sum >= most) {
      most = sum;
      best = i;
    }
  });
  return best;
}
