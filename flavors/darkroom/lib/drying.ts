/** Small words a print's title never ends on. */
const TRAILING = new Set([
  "a",
  "an",
  "and",
  "at",
  "for",
  "from",
  "in",
  "of",
  "on",
  "the",
  "to",
  "with",
]);

const clean = (word: string) =>
  word.replace(/[^\p{L}\p{N}.+#-]/gu, "").replace(/\.+$/, "");

/**
 * The few words printed large on a drying-line print, taken from the item's
 * own text and never made up: its names (three capitalised words after the
 * first), or else its first three words, without a small word dangling at
 * the end.
 */
export function printWords(text: string): string {
  const words = text.split(/\s+/).map(clean).filter(Boolean);
  const names = words.slice(1).filter((word) => /^\p{Lu}/u.test(word));
  if (names.length >= 3) return names.slice(0, 3).join(" ");
  const lead = words.slice(0, 3);
  while (lead.length > 1 && TRAILING.has((lead.at(-1) ?? "").toLowerCase())) {
    lead.pop();
  }
  return lead.join(" ");
}
