/**
 * An event's tracks lifted off Home's plate as it opens: the carry flies
 * them to the reconstruction's picture (`plate-reticle.tsx`).
 */
export type Lift = {
  viewBox: string;
  paths: readonly { d: string; w: string }[];
};

/** The event's track paths in the plate's visible drawing, or null. */
export function liftOf(slot: HTMLElement, event: number): Lift | null {
  for (const svg of slot.querySelectorAll<SVGSVGElement>(
    "[data-scene-poster] svg"
  )) {
    if (!svg.getClientRects().length) continue;
    const paths = [
      ...svg.querySelectorAll<SVGPathElement>(`path[data-event="${event}"]`),
    ].map((p) => ({
      d: p.getAttribute("d") ?? "",
      w: p.getAttribute("stroke-width") ?? "1",
    }));
    const viewBox = svg.getAttribute("viewBox");
    return viewBox && paths.length ? { viewBox, paths } : null;
  }
  return null;
}
