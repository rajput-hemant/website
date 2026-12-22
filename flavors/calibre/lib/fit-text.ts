/** How much of a ring an engraved line may take, leaving a gap where it starts. */
export const RING_ROOM = 0.96;

const cut = (words: readonly string[], n: number) =>
  `${words
    .slice(0, n)
    .join(" ")
    .replace(/[\s.,;:!?-]+$/, "")}…`;

/**
 * The longest run of whole words from `text` that `fits`, with an ellipsis
 * when cut. `fits` measures; this only searches, so it is testable without
 * a layout engine.
 */
export function fitWords(
  text: string,
  fits: (candidate: string) => boolean
): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (fits(flat)) return flat;
  const words = flat.split(" ");
  let lo = 1;
  let hi = words.length - 1;
  let best = "";
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const candidate = cut(words, mid);
    if (fits(candidate)) {
      best = candidate;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best || "…";
}

/**
 * Fits each engraved line in `root` (`text[data-fit]` holding the full
 * line, a `textPath` on a ring) to its ring, by measuring the rendered
 * text against the path's length.
 */
export function fitTextPaths(root: ParentNode) {
  for (const text of root.querySelectorAll<SVGTextElement>("text[data-fit]")) {
    const full = text.dataset.fit;
    const line = text.querySelector("textPath");
    const id = line?.getAttribute("href")?.slice(1);
    const path = id ? document.getElementById(id) : null;
    if (!full || !line || !(path instanceof SVGGeometryElement)) continue;
    const room = path.getTotalLength() * RING_ROOM;
    line.textContent = fitWords(full, (candidate) => {
      line.textContent = candidate;
      return text.getComputedTextLength() <= room;
    });
  }
}
