"use client";

import * as React from "react";

const SOURCE = "[data-lift-row], [data-lift-end]";

/**
 * The threading draft's page script, no markup of its own: pointing at (or
 * focusing) a role lights its treadle, its ties and its pick in the
 * drawdown; pointing at a skill lights its end down the whole draft.
 */
export function DraftLift() {
  React.useEffect(() => {
    const figure = document.querySelector<HTMLElement>(".loom-draft");
    if (!figure) return;
    const lifts = [...figure.querySelectorAll<SVGElement>(".lift")];
    let key = "";
    const apply = (source: Element | null) => {
      const el = source?.closest<HTMLElement | SVGElement>(SOURCE) ?? null;
      const row = el?.dataset.liftRow;
      const end = el?.dataset.liftEnd;
      const next = row ? `r${row}` : end ? `e${end}` : "";
      if (next === key) return;
      key = next;
      figure.toggleAttribute("data-lifting", !!next);
      for (const lift of lifts) {
        lift.classList.toggle(
          "hot",
          (!!row && lift.dataset.row === row) ||
            (!!end && lift.dataset.end === end)
        );
      }
    };
    const over = (event: Event) =>
      apply(event.target instanceof Element ? event.target : null);
    const out = (event: Event) => {
      const related =
        event instanceof FocusEvent || event instanceof PointerEvent
          ? event.relatedTarget
          : null;
      apply(related instanceof Element ? related : null);
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("focusin", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("focusout", out);
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("focusin", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("focusout", out);
    };
  }, []);
  return null;
}
