/**
 * What a tool carried in a project, in the project's own words: the first
 * sentence of its text that names the tool. Never paraphrased, never
 * invented; when the text does not name it, there is no line.
 */

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The text cut into sentences at `.`, `!` or `?` followed by a space. */
export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/u)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * The first sentence naming `tool`, matched whole (not inside a longer
 * word), ignoring case. A version after it ("Next.js 14") still matches.
 */
export function sentenceNaming(text: string, tool: string): string | null {
  const name = tool.trim();
  if (!name) return null;
  const pattern = new RegExp(
    `(^|[^\\p{L}\\p{N}])${escape(name)}(?=$|[^\\p{L}\\p{N}])`,
    "iu"
  );
  return sentences(text).find((s) => pattern.test(s)) ?? null;
}
