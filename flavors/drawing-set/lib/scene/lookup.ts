/**
 * Allocation-free lookups for the scene's frame loop, which runs every
 * frame while anything moves: plain loops instead of `findIndex` and
 * `some` callbacks, and a one-entry memo for lists derived from the store.
 */

/** Where `id` sits in `list`, or -1 (also for a null id). */
export function indexOfId(
  list: readonly { readonly id: string | null }[],
  id: string | null | undefined
): number {
  if (!id) return -1;
  for (let i = 0; i < list.length; i++) {
    if (list[i]?.id === id) return i;
  }
  return -1;
}

/**
 * `fn`, remembering its result for the last input: the store and page
 * state publish new arrays only when they change, so a derived list is
 * built once per change instead of once per frame.
 */
export function memoLast<A, R>(fn: (a: A) => R): (a: A) => R {
  let last: { a: A; r: R } | null = null;
  return (a) => {
    if (last && last.a === a) return last.r;
    const r = fn(a);
    last = { a, r };
    return r;
  };
}
