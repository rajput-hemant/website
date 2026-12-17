/**
 * The figure the page points at: written by the page (a plate under the
 * pointer or the keyboard), read by the instrument's caption, its poster
 * and the live scene. It lives on the page, not in the scene, so it is
 * right with the scene asleep, absent or not yet loaded, and it is cleared
 * when the page that set it goes, so a client-side navigation never
 * carries it over.
 */
let current = -1;
const listeners = new Set<() => void>();

export const pageHover = () => current;

export function setPageHover(index: number) {
  if (index === current) return;
  current = index;
  for (const listener of listeners) listener();
}

export function onPageHover(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
