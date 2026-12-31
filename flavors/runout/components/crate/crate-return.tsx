"use client";

import * as React from "react";
import { RETURN_KEY, slugOfHref } from "@/flavors/runout/lib/carry";

/**
 * A sleeve coming home. A release's own back link leaves its slug in the
 * session (`carry-back.tsx`); as the crate mounts, inside the page change,
 * this brings that release to the front of the crate and names its sleeve
 * `ro-stage`, so the sleeve leaving the release flies back into its place.
 * The name is dropped once the page change is over. Loaded with the page,
 * not after idle: the name must be there before the page change looks.
 */
export function CrateReturn({ id }: { id: string }) {
  React.useLayoutEffect(() => {
    let slug: string | null = null;
    try {
      slug = sessionStorage.getItem(RETURN_KEY);
      sessionStorage.removeItem(RETURN_KEY);
    } catch {
      return;
    }
    const root = document.getElementById(id);
    if (!slug || !root) return;
    const items = Array.from(
      root.querySelectorAll<HTMLElement>("li[data-project]")
    );
    const i = items.findIndex(
      (li) =>
        slugOfHref(
          li.querySelector("a[data-project-link]")?.getAttribute("href") ?? null
        ) === slug
    );
    const face = items[i]?.querySelector<HTMLElement>(".crate-face");
    if (!face) return;
    root.style.setProperty("--current", String(i));
    items.forEach((li, k) => li.toggleAttribute("data-front", k === i));
    root
      .querySelectorAll<HTMLElement>("[data-card]")
      .forEach((card, k) => card.toggleAttribute("data-front", k === i));
    const range = root.querySelector<HTMLInputElement>(".crate-dig input");
    const name = items[i]?.querySelector("[data-project-name]")?.textContent;
    if (range) {
      range.value = String(i + 1);
      range.setAttribute(
        "aria-valuetext",
        `${i + 1} of ${items.length}, ${name?.trim() ?? ""}`
      );
    }
    face.style.viewTransitionName = "ro-stage";
    // Drop the name after the page change, so no later one carries it.
    const clear = () => {
      if (face.style.viewTransitionName === "ro-stage") {
        face.style.viewTransitionName = "";
      }
    };
    const timer = window.setTimeout(clear, 1500);
    return () => {
      window.clearTimeout(timer);
      clear();
    };
  }, [id]);
  return null;
}
