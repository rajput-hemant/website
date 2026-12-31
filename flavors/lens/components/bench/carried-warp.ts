import { CARRIED_FROM, profileImage } from "./loupe-warp";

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
    if (!href || document.getElementById(id)) continue;
    const carried = rest.cloneNode(true);
    if (!(carried instanceof Element)) continue;
    carried.id = id;
    carried.removeAttribute("data-warp");
    carried
      .querySelector("[data-profile]")
      ?.setAttribute("href", profileImage(outlineOf(href), CARRIED_FROM));
    rest.after(carried);
  }
}
