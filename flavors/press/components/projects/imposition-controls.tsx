"use client";

import * as React from "react";
import { VIEW_EVENT } from "@/flavors/press/lib/scene/views";

const KEY = "hr.pp.folded";

function read(): boolean {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

function write(folded: boolean) {
  try {
    sessionStorage.setItem(KEY, folded ? "1" : "0");
  } catch {
    // Private mode: the sheet just opens imposed next time.
  }
}

const motionOn = () => document.documentElement.dataset.motion === "on";

/**
 * Fold: folds the imposed sheet into its signature (pages in reading order)
 * and back. With motion on each page travels from its place on the sheet to
 * its place in the signature through a view transition; with motion off the
 * sheet just changes. Also marks each page as a scene item, so the press in
 * the rail prints the page you point at.
 */
export function ImpositionControls({ target }: { target: string }) {
  const [folded, setFolded] = React.useState(false);

  const apply = React.useCallback(
    (next: boolean, animate: boolean) => {
      const root = document
        .getElementById(target)
        ?.closest("[data-imposition]");
      if (!root) return;
      const swap = () => {
        root.toggleAttribute("data-folded", next);
        setFolded(next);
      };
      if (animate && motionOn() && document.startViewTransition) {
        const html = document.documentElement;
        html.setAttribute("data-vt-fold", "");
        const t = document.startViewTransition(swap);
        void t.finished.finally(() => html.removeAttribute("data-vt-fold"));
      } else {
        swap();
      }
      window.dispatchEvent(new CustomEvent(VIEW_EVENT.fold, { detail: next }));
    },
    [target]
  );

  React.useLayoutEffect(() => {
    for (const li of document.querySelectorAll<HTMLElement>(
      `#${target} > li[data-slug]`
    )) {
      li.dataset.sceneItem = `project:${li.dataset.slug ?? ""}`;
      const name = li.querySelector("[data-project-name]")?.textContent;
      if (name) li.dataset.sceneLabel = name;
    }
    if (read()) apply(true, false);
  }, [target, apply]);

  return (
    <button
      type="button"
      aria-pressed={folded}
      aria-controls={target}
      data-voice="stamp"
      onClick={() => {
        write(!folded);
        apply(!folded, true);
      }}
      className="press inline-flex min-h-11 items-center gap-3 border-[1.5px] border-ink bg-sheet px-4 text-sm font-bold aria-pressed:bg-ink aria-pressed:text-paper"
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="size-5 fill-none stroke-current stroke-[1.5]"
      >
        <path d="M3 5h18v14H3z" />
        <path d="M12 5v14M3 12h18" strokeDasharray="2 2" />
      </svg>
      Fold the sheet
    </button>
  );
}
