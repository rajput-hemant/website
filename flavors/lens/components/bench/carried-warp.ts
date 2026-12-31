import { CARRIED_FROM, profileImage } from "./loupe-warp";

/**
 * The glass's outline from its loupe's clip path, as the server hands it to
 * `profileImage`: every other point, in shares of the loupe's box.
 */
export function outlineOfClip(clip: string): [number, number][] {
  return [...clip.matchAll(/(-?[\d.]+)% (-?[\d.]+)%/g)]
    .filter((_, i) => i % 2 === 0)
    .map((m): [number, number] => [Number(m[1]) / 100, Number(m[2]) / 100]);
}

/**
 * Draws the profile of any warp the server left without one (the 404's,
 * which every page carries in its data), from its loupe's own outline.
 */
export function addDeferredProfiles(bench: HTMLElement) {
  for (const image of bench.querySelectorAll(
    "filter[data-warp] [data-profile]:not([href])"
  )) {
    const loupe = image
      .closest(".poster-glass")
      ?.querySelector<HTMLElement>(".loupe-warp");
    const outline = outlineOfClip(loupe?.style.clipPath ?? "");
    if (outline.length < 3) continue;
    image.setAttribute("href", profileImage(outline));
  }
}

/** The outline drawn into a profile image, as `profileImage` wrote it. */
export function outlineOf(profile: string): [number, number][] {
  const d = /<path id="o" d="M([^"]*)Z"\/>/.exec(
    decodeURIComponent(profile.slice(profile.indexOf(",") + 1))
  )?.[1];
  return (d?.split("L") ?? []).map((point): [number, number] => {
    const [x, y] = point.split(" ");
    return [Number(x), Number(y)];
  });
}

/**
 * Gives each of the bench's warps its carried twin, `${id}-carried`: the same
 * filter with the rim's profile starting further in. Safe to call again; a
 * plate swapped in later gets its twin on the next call.
 */
export function addCarriedWarps(bench: HTMLElement) {
  for (const rest of bench.querySelectorAll("filter[data-warp]")) {
    const id = `${rest.id}-carried`;
    const href = rest.querySelector("[data-profile]")?.getAttribute("href");
    // A deferred profile not drawn yet gets its twin on the next call.
    if (!href || document.getElementById(id)) continue;
    const carried = rest.cloneNode(true);
    if (!(carried instanceof Element)) continue;
    carried.id = id;
    carried.removeAttribute("data-warp");
    carried
      .querySelector("[data-profile]")
      ?.setAttribute("href", profileImage(outlineOf(href), CARRIED_FROM));
    // Its slope is gentler, so the plate is pressed less and wants half the
    // softening, or a word crossing the rim reads as out of focus.
    const soft = carried.querySelector("[data-soft]");
    const deviation = Number(soft?.getAttribute("stdDeviation"));
    if (soft && deviation > 0) {
      soft.setAttribute("stdDeviation", String(deviation / 2));
    }
    rest.after(carried);
  }
}
