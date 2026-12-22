/**
 * The observer's station log (About): the skills as a register of what is
 * observed, each group's count read as oktas (eighths of the sky covered,
 * as an observer records cloud), and each entry traced to the plates it
 * was seen on. Pure.
 */

/** A name as the register files it: case and punctuation ignored. */
export const fileAs = (name: string) =>
  name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** Oktas for a count: one an entry, eight at most (a sky full). */
export const oktasOf = (count: number) =>
  Math.max(0, Math.min(8, Math.round(count)));

/**
 * The plates an entry was observed on: the projects whose tools name it,
 * in the order given.
 */
export function platesFor<T extends { stack: readonly string[] }>(
  entry: string,
  projects: readonly T[]
): T[] {
  const key = fileAs(entry);
  if (!key) return [];
  return projects.filter((p) => p.stack.some((tool) => fileAs(tool) === key));
}

/**
 * The SVG path for an okta symbol's filled part, on a circle of radius `r`
 * centred at the origin: none for 0, a full disc for 8, otherwise a sector
 * clockwise from the top, as the station model draws cloud cover.
 */
export function oktaPath(oktas: number, r = 10): string {
  const n = oktasOf(oktas);
  if (n === 0) return "";
  if (n === 8)
    return `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const a = (n / 8) * Math.PI * 2;
  const x = Math.sin(a) * r;
  const y = -Math.cos(a) * r;
  const large = n > 4 ? 1 : 0;
  return `M0 0V${-r}A${r} ${r} 0 ${large} 1 ${x.toFixed(2)} ${y.toFixed(2)}Z`;
}
