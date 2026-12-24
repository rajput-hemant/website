/**
 * The case on the projects index: the sorts (the stack the projects are
 * set in) that two or more lines share, each with the lines set in it.
 * Picking a sort resets the sheet so its lines stand wide and the rest
 * close up. Read only from each project's own stack.
 */

export type Sort = {
  /** A CSS-safe key, unique in the case. */
  key: string;
  name: string;
  /** The lines set in this sort, in catalogue order. */
  slugs: string[];
  names: string[];
};

/** A lower-case key of letters, digits and hyphens for a sort's name. */
export function sortKey(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "sort"
  );
}

/**
 * The sorts at least `min` lines share, most used first (ties in the order
 * they first appear in the catalogue), at most `most` of them. A sort set
 * in exactly the same lines as one before it is left out.
 */
export function caseSorts(
  projects: readonly { slug: string; name: string; stack: readonly string[] }[],
  min = 2,
  most = 6
): Sort[] {
  const found = new Map<
    string,
    { name: string; slugs: string[]; names: string[]; order: number }
  >();
  for (const project of projects) {
    for (const name of new Set(project.stack.map((s) => s.trim()))) {
      if (!name) continue;
      const entry = found.get(name.toLowerCase());
      if (entry) {
        entry.slugs.push(project.slug);
        entry.names.push(project.name);
      } else {
        found.set(name.toLowerCase(), {
          name,
          slugs: [project.slug],
          names: [project.name],
          order: found.size,
        });
      }
    }
  }
  const used = new Set<string>();
  // A sort that sets exactly the lines an earlier one does picks nothing new.
  const sets = new Set<string>();
  return [...found.values()]
    .filter((entry) => entry.slugs.length >= min)
    .sort((a, b) => b.slugs.length - a.slugs.length || a.order - b.order)
    .filter((entry) => {
      const set = entry.slugs.join(" ");
      if (sets.has(set)) return false;
      sets.add(set);
      return true;
    })
    .slice(0, Math.max(0, most))
    .map((entry) => {
      const base = sortKey(entry.name);
      let key = base;
      for (let n = 2; used.has(key); n++) key = `${base}-${n}`;
      used.add(key);
      return { key, name: entry.name, slugs: entry.slugs, names: entry.names };
    });
}

/** Slugs safe to name in a CSS selector without escaping. */
const SAFE_SLUG = /^[a-z0-9-]{1,120}$/i;

/** The rules that stand a picked sort's lines wide: one per sort, keyed on its radio. */
export function caseCss(sorts: readonly Sort[]): string {
  return sorts
    .map((sort) => {
      const lines = sort.slugs
        .filter((slug) => SAFE_SLUG.test(slug))
        .map((slug) => `[data-slug="${slug}"]`)
        .join(",");
      if (!lines) return "";
      const at = `.type-sheet:has(#bs-sort-${sort.key}:checked) .type-list>:is(${lines})`;
      return `${at} .type-name{font-stretch:118%;color:var(--color-ink)}${at} .type-n{color:var(--color-signal-ink)}`;
    })
    .join("");
}
