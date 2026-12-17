"use client";

import * as React from "react";

/**
 * Turns the redline layer on and off for the sheet set around it: the
 * remarks overlay the views like a checker's markup. A pressed button, so
 * the state is announced; the remarks stay in the reading order either way.
 */
export function RedlineToggle() {
  const ref = React.useRef<HTMLButtonElement>(null);
  const [on, setOn] = React.useState(false);

  React.useEffect(() => {
    const set = ref.current?.closest(".sheet-set");
    if (!set) return;
    if (on) set.setAttribute("data-redline-on", "");
    else set.removeAttribute("data-redline-on");
  }, [on]);

  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={on}
      onClick={() => setOn(!on)}
      className="mb-2 inline-flex min-h-11 items-center gap-2 border border-line-strong px-3 font-mono text-mono-xs tracking-[0.1em] text-ink-soft uppercase transition-colors duration-(--duration-ui) aria-pressed:border-accent aria-pressed:text-accent fine:hover:text-ink"
    >
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        className="size-3.5 fill-none stroke-current [stroke-width:1.4]"
      >
        <path d="M2 14l2.5-.6L13 4.9 11.1 3 2.6 11.5z" />
        <path d="M2 14h12" className="stroke-accent" />
      </svg>
      Redline
    </button>
  );
}
