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

/**
 * The bench tray: every skill as a tool laid in a fitted compartment, one
 * compartment per group, seen from above. Point at a tool, focus it or press
 * it and the strip under the tray reads where it is used: a chip per jewel
 * whose stack includes it. Tools that sit in no jewel yet are drawn lighter.
 * The tools are toggle buttons; the chips are plain links.
 */
export function BenchTray({
  compartments,
}: {
  compartments: readonly TrayCompartment[];
}) {
  const [picked, setPicked] = React.useState<string | null>(null);
  const [pointed, setPointed] = React.useState<string | null>(null);
  const [focused, setFocused] = React.useState<string | null>(null);
  const shown = pointed ?? focused ?? picked;
  const tool = compartments
    .flatMap((c) => c.tools)
    .find((t) => t.name === shown);

  return (
    <div>
      <div className="bench-tray grid gap-3 rounded-[1.25rem] p-3 sm:grid-cols-2 lg:grid-cols-3">
        {compartments.map((compartment) => (
          <fieldset
            key={compartment.id}
            className="bench-well min-w-0 rounded-[0.875rem] px-4 pt-3 pb-4"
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
      </div>

      <div
        aria-live="polite"
        className="mt-4 flex min-h-[4.5rem] flex-wrap items-center gap-x-4 gap-y-2 border-y border-line py-3"
      >
        {tool ? (
          <>
            <p className="spec">
              <b className="font-medium text-ink">{tool.name}</b>{" "}
              {tool.jewels.length > 0
                ? `is set in ${tool.jewels.length} ${tool.jewels.length === 1 ? "jewel" : "jewels"}`
                : "is on the bench, in no jewel yet"}
            </p>
            {tool.jewels.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {tool.jewels.map((jewel) => (
                  <li key={jewel.slug}>
                    <Link
                      href={`/projects/${jewel.slug}`}
                      transitionTypes={forwardTypes()}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 text-sm font-medium shadow-[inset_0_0_0_1px_var(--color-line-strong)] transition-[box-shadow,color] duration-(--duration-ui) fine:hover:text-steel fine:hover:shadow-[inset_0_0_0_1px_var(--color-steel)]"
                    >
                      <span aria-hidden className="register-gem size-2.5" />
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
            Point at a tool, or press it, to see the jewels it is set in
          </p>
        )}
      </div>
    </div>
  );
}
