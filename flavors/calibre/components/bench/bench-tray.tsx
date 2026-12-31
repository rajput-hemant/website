"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/flavors/calibre/lib/utils";

import { pad2 } from "@/lib/pad2";
import { forwardTypes } from "@/lib/showcase/view-transition";

/** A jewel a tool is set in: what its chip links to. */
export type TrayJewel = { n: number; slug: string; name: string };

/** One fitted compartment of the tray: a skill group and its tools. */
export type TrayCompartment = {
  id: string;
  title: string;
  tools: readonly { name: string; jewels: readonly TrayJewel[] }[];
};

/** The readout fills what the last row leaves, or a row of its own. */
const LG_SPAN = ["lg:col-span-3", "lg:col-span-2", "lg:col-span-1"];
const SM_SPAN = ["sm:col-span-2", "sm:col-span-1"];

/**
 * How the tray is cut: a group with far more tools than the rest gets a
 * double well (two columns and two rows wide), the next two stack beside
 * it, and the rest run in threes, so no well is mostly empty tray. Returns
 * the big group's index (or -1) and the readout's spans.
 */
export function trayCut(sizes: readonly number[]) {
  const n = sizes.length;
  const sorted = [...sizes].sort((a, b) => a - b);
  const median = sorted[Math.floor((n - 1) / 2)] ?? 0;
  let big = -1;
  sizes.forEach((size, i) => {
    if (size > Math.max(8, median * 2) && (big < 0 || size > (sizes[big] ?? 0)))
      big = i;
  });
  if (big < 0 || n < 3)
    return { big: -1, lg: LG_SPAN[n % 3], sm: SM_SPAN[n % 2] };
  // On a wide tray the big well and the two beside it fill two rows; the
  // rest run in threes. On a two-column tray the big well takes a row.
  const rest = n - 3;
  return { big, lg: LG_SPAN[rest % 3], sm: SM_SPAN[(n - 1) % 2] };
}

/**
 * The bench tray: every skill as a tool laid in a fitted compartment, one
 * compartment per group, seen from above. Point at a tool, focus it or press
 * it and the readout in the tray's last well answers in place: a small
 * movement whose jewels light where the tool is set, and a chip per jewel
 * whose stack includes it. A pressed tool rises out of its recess. Tools
 * that sit in no jewel yet are drawn lighter. The tools are toggle buttons;
 * the chips are plain links.
 */
export function BenchTray({
  compartments,
  jewels,
}: {
  compartments: readonly TrayCompartment[];
  /** Every jewel in the movement, for the readout's small movement. */
  jewels: number;
}) {
  const [picked, setPicked] = React.useState<string | null>(null);
  const [pointed, setPointed] = React.useState<string | null>(null);
  const [focused, setFocused] = React.useState<string | null>(null);
  const shown = pointed ?? focused ?? picked;
  const tool = compartments
    .flatMap((c) => c.tools)
    .find((t) => t.name === shown);
  const cut = trayCut(compartments.map((c) => c.tools.length));
  // The double well is laid first, so reading and tab order match the tray.
  const laid =
    cut.big < 0
      ? compartments
      : [
          ...compartments.slice(cut.big, cut.big + 1),
          ...compartments.filter((_, i) => i !== cut.big),
        ];
  const lit = new Set(tool?.jewels.map((jewel) => jewel.n));

  return (
    <div className="bench-tray grid grid-flow-row-dense gap-3 rounded-[1.25rem] p-3 sm:grid-cols-2 lg:grid-cols-3">
      {laid.map((compartment, i) => (
        <fieldset
          key={compartment.id}
          className={cn(
            "bench-well min-w-0 rounded-[0.875rem] px-4 pt-3 pb-4",
            cut.big >= 0 && i === 0 && "sm:col-span-2 lg:row-span-2"
          )}
        >
          <legend className="float-left w-full spec">
            {compartment.title}{" "}
            <span className="text-faint tabular-nums">
              · {pad2(compartment.tools.length)}
            </span>
          </legend>
          <ul className="clear-both flex flex-wrap gap-2 pt-3">
            {compartment.tools.map((t) => (
              <li key={t.name}>
                <button
                  type="button"
                  aria-pressed={picked === t.name}
                  data-set={t.jewels.length > 0 ? "" : undefined}
                  onClick={() =>
                    setPicked((p) => (p === t.name ? null : t.name))
                  }
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") setPointed(t.name);
                  }}
                  onPointerLeave={() => setPointed(null)}
                  onFocus={() => setFocused(t.name)}
                  onBlur={() => setFocused(null)}
                  className={cn(
                    "bench-tool min-h-11 rounded-full px-3.5 text-[0.9375rem] font-medium",
                    shown === t.name && "is-shown"
                  )}
                >
                  {t.name}
                </button>
              </li>
            ))}
          </ul>
        </fieldset>
      ))}

      <div
        data-bench-readout
        data-print="hide"
        className={cn(
          "bench-well bench-readout grid min-w-0 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-4 rounded-[0.875rem] px-4 py-3",
          cut.sm,
          cut.lg
        )}
      >
        <MiniMovement count={jewels} lit={lit} />
        <div aria-live="polite" className="grid min-w-0 gap-2">
          {tool ? (
            <>
              <p className="spec">
                <b className="font-medium text-ink">{tool.name}</b>{" "}
                {tool.jewels.length > 0
                  ? `is set in ${tool.jewels.length} ${tool.jewels.length === 1 ? "jewel" : "jewels"}`
                  : "is on the bench, in no jewel yet"}
              </p>
              {tool.jewels.length > 0 ? (
                <ul className="flex flex-wrap gap-1.5">
                  {tool.jewels.map((jewel) => (
                    <li key={jewel.slug}>
                      <Link
                        href={`/projects/${jewel.slug}`}
                        transitionTypes={forwardTypes()}
                        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-raise px-3 text-sm font-medium shadow-[inset_0_0_0_1px_var(--color-line-strong)] transition-[box-shadow,color] duration-(--duration-ui) fine:hover:text-steel fine:hover:shadow-[inset_0_0_0_1px_var(--color-steel)]"
                      >
                        <span className="spec text-faint">{pad2(jewel.n)}</span>
                        {jewel.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : (
            <p className="spec">
              Point at a tool, or press it, to light the jewels it is set in
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * The movement in small: one stone per jewel round a plate, the ones the
 * tool is set in lit. Drawn, not 3D, so the tray costs nothing to show.
 */
function MiniMovement({
  count,
  lit,
}: {
  count: number;
  lit: ReadonlySet<number>;
}) {
  return (
    <svg
      viewBox="0 0 72 72"
      aria-hidden
      focusable="false"
      className="bench-mini block size-18"
    >
      <circle cx="36" cy="36" r="34" className="bench-mini-plate" />
      <circle cx="36" cy="36" r="13" className="bench-mini-wheel" />
      <circle cx="49" cy="26" r="8" className="bench-mini-wheel" />
      <circle cx="26" cy="49" r="7" className="bench-mini-wheel" />
      {Array.from({ length: count }, (_, i) => {
        const a = (i / Math.max(1, count)) * Math.PI * 2 - Math.PI / 2;
        const on = lit.has(i + 1);
        return (
          <circle
            key={i}
            cx={36 + Math.cos(a) * 26}
            cy={36 + Math.sin(a) * 26}
            r={on ? 4.2 : 3}
            data-on={on ? "" : undefined}
            className="bench-mini-stone"
          />
        );
      })}
    </svg>
  );
}
