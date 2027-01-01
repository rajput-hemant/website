/**
 * Hides lettering a frame's edge would cut (`text[data-cut]`, styles.css), so
 * no fragment of a name reads as a word. Where nothing can be cut and nothing
 * was, it reads no layout; otherwise every box is read before any is written.
 */
export function clipLettering(
  frame: Element,
  root: Element,
  folded: boolean
): void {
  if (!folded && !root.querySelector("text[data-cut]")) return;
  const texts = [...root.querySelectorAll<SVGTextElement>("text")];
  const box = frame.getBoundingClientRect();
  const straddles = (from: number, to: number, a: number, b: number) =>
    (a < from && b > from) || (a < to && b > to);
  const cuts = texts.map((text) => {
    if (!folded) return false;
    const r = text.getBoundingClientRect();
    return r.width > 0 && straddles(box.left, box.right, r.left, r.right);
  });
  for (const [i, text] of texts.entries()) {
    if (cuts[i]) text.dataset.cut = "";
    else delete text.dataset.cut;
  }
}
