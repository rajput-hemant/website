/**
 * The reader's own selects: frames they crossed in grease pencil on the
 * contact sheet, kept in this browser only. Storage can be missing or
 * throw (a private window, blocked site data), so every read and write is
 * guarded and the sheet works without it.
 */
export const MARKS_KEY = "hr.dr.marks";

/** The slugs in a stored value, or none when it is missing or malformed. */
export function parseMarks(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value)
      ? value.filter((slug): slug is string => typeof slug === "string")
      : [];
  } catch {
    return [];
  }
}

/** Crosses a frame, or rubs the cross out. */
export const toggleMark = (marks: readonly string[], slug: string) =>
  marks.includes(slug) ? marks.filter((m) => m !== slug) : [...marks, slug];

let cache: string[] | null = null;
const listeners = new Set<() => void>();

export function readMarks(): string[] {
  if (cache) return cache;
  try {
    cache = parseMarks(localStorage.getItem(MARKS_KEY));
  } catch {
    cache = [];
  }
  return cache;
}

export function writeMarks(marks: string[]) {
  cache = marks;
  try {
    localStorage.setItem(MARKS_KEY, JSON.stringify(marks));
  } catch {
    // Kept for this visit only.
  }
  for (const listener of listeners) listener();
}

export function subscribeMarks(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const NONE: string[] = [];
export const serverMarks = () => NONE;
