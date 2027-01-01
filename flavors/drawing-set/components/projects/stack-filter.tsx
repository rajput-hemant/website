"use client";

import * as React from "react";

import type { StackCount } from "./stack-count";

/**
 * Filter the drawings by stack: native radio buttons set as chips. Picking a
 * stack marks every drawing that does not use it (`data-dim` on its list item
 * and its chest sheet), so the list and the chest both answer, and a live
 * line says how many drawings remain. Nothing is removed: every link stays.
 */
export function StackFilter({
  stacks,
  stackBySlug,
}: {
  stacks: StackCount[];
  stackBySlug: Readonly<Record<string, readonly string[]>>;
}) {
  const [active, setActive] = React.useState("");
  const name = React.useId();

  React.useEffect(() => {
    const marked: Element[] = [];
    for (const [slug, stack] of Object.entries(stackBySlug)) {
      if (!active || stack.includes(active)) continue;
      const escaped = CSS.escape(slug);
      document
        .querySelectorAll(
          `[data-project][data-slug="${escaped}"], .chest-sheet[data-sheet="${escaped}"]`
        )
        .forEach((el) => {
          el.setAttribute("data-dim", "");
          marked.push(el);
        });
    }
    return () => marked.forEach((el) => el.removeAttribute("data-dim"));
  }, [active, stackBySlug]);

  if (stacks.length === 0) return null;
  const matching = active
    ? Object.values(stackBySlug).filter((stack) => stack.includes(active))
        .length
    : Object.keys(stackBySlug).length;

  return (
    <fieldset className="mt-5 min-w-0 print:hidden">
      <legend className="font-mono text-[0.625rem] tracking-[0.1em] text-ink-faint uppercase">
        Filter by stack
      </legend>
      <div className="-mx-4 mt-2 flex [scrollbar-width:none] gap-1.5 overflow-x-auto px-4 pb-1 max-sm:mask-r-from-[calc(100%-2.5rem)] max-sm:mask-r-to-100% sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {[{ name: "", count: 0 }, ...stacks].map((stack) => (
          <label key={stack.name || "all"} className="stack-chip">
            <input
              type="radio"
              name={name}
              value={stack.name}
              checked={active === stack.name}
              onChange={() => setActive(stack.name)}
              className="sr-only"
            />
            {stack.name || "All"}
            {stack.count ? (
              <span className="text-ink-faint tabular-nums">{stack.count}</span>
            ) : null}
          </label>
        ))}
      </div>
      <p
        aria-live="polite"
        className="mt-2 font-mono text-[0.625rem] tracking-[0.1em] text-ink-faint uppercase"
      >
        {active
          ? `${matching} ${matching === 1 ? "drawing uses" : "drawings use"} ${active}`
          : `${matching} drawings`}
      </p>
    </fieldset>
  );
}
