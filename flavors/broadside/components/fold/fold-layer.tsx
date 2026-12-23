"use client";

import * as React from "react";

import { usePublicPathname } from "@/lib/public-pathname";
import { useSectionProgress } from "@/components/semantic/showcase/use-section-progress";

/** The room kept above and below the sheet when it is zoomed to fit, px. */
const ROOM = 120;

/**
 * Wires a folded case study after idle: the fold map marks the panel being
 * read (`aria-current="location"`, from the shared section progress), and
 * "See the whole sheet" zooms the sheet out until every panel lies flat in
 * the window. In that view, picking a panel (or Escape, or the button
 * again) zooms back in to it. Without this layer the map is plain anchors
 * and the button, its room kept in the server HTML so nothing moves when
 * it is wired, stays disabled and unseen.
 */
export function FoldLayer() {
  const pathname = usePublicPathname();
  const [ids, setIds] = React.useState<readonly string[]>([]);

  // The page's panels, read once its DOM is committed.
  React.useEffect(() => {
    const frame = requestAnimationFrame(() => setIds(readIds()));
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  const { current } = useSectionProgress(ids);

  React.useEffect(() => {
    for (const link of document.querySelectorAll<HTMLElement>(
      "[data-fold-link]"
    )) {
      if (current && link.dataset.foldLink === current) {
        link.setAttribute("aria-current", "location");
      } else link.removeAttribute("aria-current");
    }
  }, [current, ids]);

  React.useEffect(() => {
    const sheet = document.querySelector<HTMLElement>("[data-fold-sheet]");
    const wrap = sheet?.parentElement;
    const button =
      document.querySelector<HTMLButtonElement>("[data-fold-whole]");
    if (!sheet || !wrap || !button) return;
    button.disabled = false;

    const isWhole = () => wrap.hasAttribute("data-whole");
    const setWhole = (on: boolean, to?: HTMLElement) => {
      if (on) {
        // Measured as laid out zoomed out (rows as tall as their print), at full size.
        wrap.style.setProperty("--fit", "1");
        wrap.setAttribute("data-whole", "");
        const box = sheet.getBoundingClientRect();
        const fit = Math.min(
          1,
          (window.innerHeight - ROOM) / Math.max(1, box.height)
        );
        wrap.style.setProperty("--fit", fit.toFixed(3));
        sheet.scrollIntoView({ block: "center" });
      } else {
        wrap.removeAttribute("data-whole");
        wrap.style.removeProperty("--fit");
        (to ?? sheet).scrollIntoView({ block: "start" });
      }
      button.setAttribute("aria-pressed", String(on));
    };

    const toggle = () => setWhole(!isWhole());
    const pick = (event: MouseEvent) => {
      if (!isWhole() || !(event.target instanceof Element)) return;
      if (event.target.closest("a, button")) return;
      const panel = event.target.closest<HTMLElement>("[data-panel]");
      if (!panel) return;
      setWhole(false, panel);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isWhole()) setWhole(false);
    };
    const follow = (event: MouseEvent) => {
      // A map link while zoomed out: zoom back in to that panel.
      if (!isWhole() || !(event.target instanceof Element)) return;
      const id =
        event.target.closest<HTMLElement>("[data-fold-link]")?.dataset.foldLink;
      const panel = id ? document.getElementById(id) : null;
      if (!panel) return;
      event.preventDefault();
      setWhole(false, panel);
      history.replaceState(null, "", `#${panel.id}`);
    };
    const map = document.querySelector<HTMLElement>("[data-fold-map]");

    button.addEventListener("click", toggle);
    sheet.addEventListener("click", pick);
    map?.addEventListener("click", follow);
    document.addEventListener("keydown", key);
    return () => {
      button.removeEventListener("click", toggle);
      sheet.removeEventListener("click", pick);
      map?.removeEventListener("click", follow);
      document.removeEventListener("keydown", key);
      button.disabled = true;
      if (isWhole()) {
        wrap.removeAttribute("data-whole");
        wrap.style.removeProperty("--fit");
      }
    };
  }, [pathname]);

  return null;
}

/** The panel ids on the fold map, in reading order. */
function readIds(): string[] {
  return [...document.querySelectorAll<HTMLElement>("[data-fold-link]")].map(
    (link) => link.dataset.foldLink ?? ""
  );
}
