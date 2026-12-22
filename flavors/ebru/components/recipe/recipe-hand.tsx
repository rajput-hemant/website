"use client";

import * as React from "react";
import { BathControls } from "@/flavors/ebru/components/book/bath-controls";
import {
  initialRecipe,
  onRecipe,
  recipeState,
  resetRecipe,
  setRecipe,
} from "@/flavors/ebru/lib/marbling/recipe-store";

import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

/**
 * Reads the recipe as the page scrolls: the step at the reading line
 * sets how far the bath may make the sheet (the intro shows it whole),
 * and carries `aria-current="step"`. Under the bath it names the step,
 * and gives the reader the tools; once they use one, the bath is theirs
 * and the recipe waits until they hand it back with "Pull again".
 */
export function RecipeHand({
  ids,
  limits,
  titles,
}: {
  ids: readonly string[];
  limits: readonly number[];
  titles: readonly string[];
}) {
  const { index } = useSectionProgress(ids, { line: 0.5 });
  const state = React.useSyncExternalStore(
    onRecipe,
    recipeState,
    initialRecipe
  );

  React.useEffect(() => {
    resetRecipe();
    return resetRecipe;
  }, []);

  React.useEffect(() => {
    setRecipe({ limit: index >= 0 ? (limits[index] ?? -1) : -1 });
    ids.forEach((id, i) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (i === index && i > 0) el.setAttribute("aria-current", "step");
      else el.removeAttribute("aria-current");
    });
  }, [index, ids, limits]);

  const steps = ids.length - 1;
  return (
    <div className="eb-recipe-hand grid gap-1">
      <p className="label">
        {index > 0
          ? `Step ${index} of ${steps}: ${titles[index] ?? ""}`
          : "The sheet as it was pulled"}
      </p>
      <BathControls className="eb-live-hint" />
      <p className="min-h-[1.6em] text-sm text-soft">
        {state.empty
          ? "The sheet is lifted and the size is clean. Pull again to throw it anew."
          : state.taken
            ? "The bath is yours now: the recipe waits. Pull again to hand it back."
            : null}
      </p>
    </div>
  );
}
