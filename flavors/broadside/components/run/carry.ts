/**
 * The lifted plate carried into its sheet: a shared-element page change.
 *
 * Just before the run opens a plate's sheet, `carryPlate` lays a copy of
 * that plate (and only it) over the page, fixed where it is drawn, under
 * the view transition name `plate-carry`, and marks the root
 * `data-carry="out"`. When the sheet commits, `landCarry` (the sheet's
 * `CarryLanding`, in a layout effect, so before the new page is captured)
 * takes the copy away and hands the name to the sheet's title panel
 * (`data-carry="in"`), so the browser flies the plate from the fan to the
 * panel and crossfades one into the other. With motion off, without view
 * transitions, or if the sheet never lands, nothing is carried and the
 * copy and the mark are cleared within moments. Nothing runs at rest.
 * Every plate link carries its plate the same way: the index's lines lay
 * a copy of the line's own plate where the visitor sees it (`carryPoster`).
 */

const NAME = "plate-carry";
/** How long a carry may wait for its sheet before it is called off. */
const WAIT_MS = 4000;
/** How long the landing keeps the name, past the page change's own run. */
const LAND_MS = 1400;

let cleared: ReturnType<typeof setTimeout> | null = null;

const overlays = () => document.querySelectorAll("[data-carry-copy]");

function clearCarry() {
  if (cleared) clearTimeout(cleared);
  cleared = null;
  for (const el of overlays()) el.remove();
  document.documentElement.removeAttribute("data-carry");
}

/** Lays a copy of the drawn plate `g` over the page, named for the carry. */
export function carryPlate(g: SVGGElement | undefined) {
  const root = document.documentElement;
  if (!g || root.dataset.motion !== "on") return;
  if (!("startViewTransition" in document)) return;
  // The poster's frame: a sized container holding the fan's svg.
  const frame = g.ownerSVGElement?.parentElement?.parentElement;
  if (!frame) return;
  const plate = g.getBoundingClientRect();
  const box = frame.getBoundingClientRect();
  if (plate.width === 0 || box.width === 0) return;
  clearCarry();

  const copy = frame.cloneNode(true);
  if (!(copy instanceof HTMLElement)) return;
  for (const other of copy.querySelectorAll("[data-fan-i]"))
    if (other.getAttribute("data-fan-i") !== g.dataset.fanI) other.remove();
  for (const el of copy.querySelectorAll("[id]")) el.removeAttribute("id");
  copy.style.width = `${box.width}px`;
  copy.style.height = `${box.height}px`;
  copy.style.inset = "auto";
  copy.style.left = `${box.left - plate.left}px`;
  copy.style.top = `${box.top - plate.top}px`;

  const holder = document.createElement("div");
  holder.setAttribute("data-carry-copy", "");
  holder.setAttribute("aria-hidden", "true");
  holder.className = "carry-copy";
  holder.style.left = `${plate.left}px`;
  holder.style.top = `${plate.top}px`;
  holder.style.width = `${plate.width}px`;
  holder.style.height = `${plate.height}px`;
  holder.style.viewTransitionName = NAME;
  holder.append(copy);
  document.body.append(holder);
  root.setAttribute("data-carry", "out");
  cleared = setTimeout(clearCarry, WAIT_MS);
}

/**
 * Lays a copy of a drawn plate (`poster`, a line's own plate as printed)
 * over the page at `at`, where the visitor sees that plate (the index's
 * travelling plate, or the line's own on a phone), named for the carry.
 * The same landing then flies it into the sheet, as from the cover's fan.
 */
export function carryPoster(poster: Element | null, at: DOMRect | null) {
  const root = document.documentElement;
  if (!poster || !at || root.dataset.motion !== "on") return;
  if (!("startViewTransition" in document)) return;
  if (at.width === 0 || at.height === 0) return;
  clearCarry();
  const copy = poster.cloneNode(true);
  if (!(copy instanceof Element)) return;
  for (const el of copy.querySelectorAll("[id]")) el.removeAttribute("id");
  const holder = document.createElement("div");
  holder.setAttribute("data-carry-copy", "");
  holder.setAttribute("aria-hidden", "true");
  holder.className = "carry-copy carry-poster";
  holder.style.left = `${at.left}px`;
  holder.style.top = `${at.top}px`;
  holder.style.width = `${at.width}px`;
  holder.style.height = `${at.height}px`;
  holder.style.viewTransitionName = NAME;
  holder.append(copy);
  document.body.append(holder);
  root.setAttribute("data-carry", "out");
  cleared = setTimeout(clearCarry, WAIT_MS);
}

/** On the sheet's commit: the copy goes and the title panel takes the name. */
export function landCarry() {
  const root = document.documentElement;
  if (root.dataset.carry !== "out") return;
  for (const el of overlays()) el.remove();
  root.setAttribute("data-carry", "in");
  if (cleared) clearTimeout(cleared);
  cleared = setTimeout(clearCarry, LAND_MS);
}
