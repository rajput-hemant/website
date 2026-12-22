/** A count with its noun, singular for one: `1 trial`, `3 trials`. */
export function count(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** A note after a link, as its own sentence: " Moved with my manager." */
export function sentence(note: string | undefined): string {
  const text = note?.trim();
  if (!text) return "";
  return ` ${text}${/[.!?]$/.test(text) ? "" : "."}`;
}
