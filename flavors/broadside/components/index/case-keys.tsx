"use client";

import * as React from "react";

/**
 * Home and End for the case's radios (the arrows are the browser's own):
 * pick and focus the first or last sort. Nothing else; the case works in
 * CSS alone without it.
 */
export function CaseKeys({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Home" && e.key !== "End") return;
      if (!(e.target instanceof HTMLInputElement) || e.target.type !== "radio")
        return;
      const radios = [
        ...root.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
      ];
      const radio = e.key === "Home" ? radios[0] : radios.at(-1);
      if (!radio) return;
      e.preventDefault();
      radio.checked = true;
      radio.focus();
    };
    root.addEventListener("keydown", key);
    root.setAttribute("data-bound", "");
    return () => {
      root.removeEventListener("keydown", key);
      root.removeAttribute("data-bound");
    };
  }, []);
  return (
    <div ref={ref} className="type-case-wrap">
      {children}
    </div>
  );
}
