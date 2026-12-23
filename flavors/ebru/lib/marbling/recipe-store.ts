/**
 * The recipe the page is reading, shared by the page and the live bath
 * (like `hover.ts`, it lives on the page, so it is right with the scene
 * asleep or absent):
 *
 * - `limit`: how many of the page's own sheet's operations the bath may
 *   make (-1: all of them, as on every page without a recipe);
 * - `taken`: the reader has worked the bath with a tool, so the recipe no
 *   longer remakes it (written by the bath);
 * - `pulled`: the reader's own pull, as an image URL, and its width over
 *   its height (written by the bath);
 * - `empty`: the sheet was pulled and the size is clean (written by the bath);
 * - `waiting`: a pull was asked while the sheet was still being made; the
 *   bath finishes the making and then pulls (written by the bath).
 */
export type RecipeState = {
  limit: number;
  taken: boolean;
  pulled: string | null;
  aspect: number;
  empty: boolean;
  waiting: boolean;
};

const INITIAL: RecipeState = {
  limit: -1,
  taken: false,
  pulled: null,
  aspect: 1,
  empty: false,
  waiting: false,
};

let state: RecipeState = INITIAL;
const listeners = new Set<() => void>();

export const recipeState = (): RecipeState => state;

/** The state before any page set it, for the server snapshot. */
export const initialRecipe = (): RecipeState => INITIAL;

export function setRecipe(patch: Partial<RecipeState>) {
  const next = { ...state, ...patch };
  if (
    next.limit === state.limit &&
    next.taken === state.taken &&
    next.pulled === state.pulled &&
    next.aspect === state.aspect &&
    next.empty === state.empty &&
    next.waiting === state.waiting
  )
    return;
  state = next;
  for (const listener of listeners) listener();
}

/** Back to no recipe (a page with one goes). Frees the reader's pull. */
export function resetRecipe() {
  if (state.pulled) URL.revokeObjectURL(state.pulled);
  setRecipe(INITIAL);
}

export function onRecipe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
