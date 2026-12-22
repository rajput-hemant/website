"use client";

import * as React from "react";

/** The chest drawer and sheet that file a project, if the chest is on the page. */
function sheetFor(slug: string) {
  const sheet = document.querySelector<HTMLElement>(
    `.chest-sheet[data-sheet="${CSS.escape(slug)}"]`
  );
  const drawer = sheet?.closest("details") ?? null;
  return { sheet, drawer };
}

const slugOf = (target: EventTarget | null) =>
  target instanceof Element
    ? (target.closest<HTMLElement>("[data-project]")?.dataset.slug ?? null)
    : null;

/**
 * Ties the drawing list to the chest: pointing at or focusing a drawing in
 * the list lifts its sheet when its drawer is out, or marks the drawer that
 * files it when it is in, following a drawing pulls its drawer (so the sheet
 * can morph into the project page), and a `#project-<slug>` link opens that
 * drawer.
 * Listeners only; nothing runs while the page is still.
 */
export function ChestSync({ listId = "projects" }: { listId?: string }) {
  React.useEffect(() => {
    const list = document.getElementById(listId);
    if (!list) return;
    let lit: HTMLElement[] = [];
    const clear = () => {
      for (const el of lit) {
        el.removeAttribute("data-lift");
        el.removeAttribute("data-hint");
      }
      lit = [];
    };
    const light = (event: Event) => {
      clear();
      const slug = slugOf(event.target);
      if (!slug) return;
      const { sheet, drawer } = sheetFor(slug);
      if (!sheet || !drawer) return;
      if (drawer.open) sheet.setAttribute("data-lift", "");
      else drawer.setAttribute("data-hint", "");
      lit = [drawer.open ? sheet : drawer];
    };
    const openFromHash = () => {
      const match = /^#project-(.+)$/.exec(window.location.hash);
      const slug = match?.[1];
      if (!slug) return;
      const { drawer } = sheetFor(decodeURIComponent(slug));
      if (drawer) drawer.open = true;
    };
    // Following a drawing from the list pulls its drawer first, so its sheet
    // is on the page to morph into the project's viewport (sheet-morph).
    const pull = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey) return;
      if (event.shiftKey || event.altKey) return;
      const slug = slugOf(event.target);
      if (!slug) return;
      const { drawer } = sheetFor(slug);
      if (drawer && !drawer.open) drawer.open = true;
    };
    openFromHash();
    list.addEventListener("click", pull);
    list.addEventListener("pointerover", light);
    list.addEventListener("focusin", light);
    list.addEventListener("pointerleave", clear);
    list.addEventListener("focusout", clear);
    window.addEventListener("hashchange", openFromHash);
    return () => {
      clear();
      list.removeEventListener("click", pull);
      list.removeEventListener("pointerover", light);
      list.removeEventListener("focusin", light);
      list.removeEventListener("pointerleave", clear);
      list.removeEventListener("focusout", clear);
      window.removeEventListener("hashchange", openFromHash);
    };
  }, [listId]);
  return null;
}
