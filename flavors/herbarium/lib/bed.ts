import { createStore } from "zustand/vanilla";

/**
 * Which specimens the key has kept, shared by the key, the bed of plates
 * and the live bed. `null` is the whole collection, before any choice.
 */
export const bedStore = createStore<{ alive: readonly string[] | null }>()(
  () => ({ alive: null })
);

/** Marks each bed item the key has excluded, in the DOM, so the plates wilt. */
export function markBed(list: Element | null, alive: readonly string[] | null) {
  if (!list) return;
  list.toggleAttribute("data-keyed", alive !== null);
  for (const item of list.querySelectorAll<HTMLElement>("[data-slug]")) {
    const slug = item.dataset.slug ?? "";
    item.toggleAttribute(
      "data-wilted",
      alive !== null && !alive.includes(slug)
    );
  }
}
