"use client";

import * as React from "react";
import { pad2 } from "@/flavors/lens/lib/optics";
import { rowSize, type TrialLens } from "@/flavors/lens/lib/trial";
import { cn, cssVars } from "@/flavors/lens/lib/utils";

/**
 * The trial frame: the case of trial lenses (native radios, so the arrows
 * walk the case as one stop and a tap on a lens takes it), the frame with
 * the chosen lens in its cell, and the test chart that lens brings into
 * focus, the group's skills set top to bottom in falling sizes. With
 * motion on the chart opens out of focus and sharpens (a CSS starting
 * style, so nothing runs at rest); with it off it is sharp at once.
 */
export function TrialFrame({ lenses }: { lenses: TrialLens[] }) {
  const [picked, setPicked] = React.useState(lenses[0]?.id ?? "");
  const id = React.useId();
  const lens = lenses.find((l) => l.id === picked) ?? lenses[0];
  if (!lens) return null;

  return (
    <div className="trial grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
      <fieldset className="trial-case">
        <legend className="micro">
          <span className="text-ink">Trial case</span> · {lenses.length}{" "}
          {lenses.length === 1 ? "lens" : "lenses"}
        </legend>
        <div className="mt-3 grid gap-1.5">
          {lenses.map((l, i) => (
            <label key={l.id} className="trial-lens">
              <input
                type="radio"
                name={`${id}-lens`}
                value={l.id}
                checked={l.id === lens.id}
                onChange={() => setPicked(l.id)}
                className="sr-only"
              />
              <span aria-hidden className="trial-glass figure">
                +{l.power}
              </span>
              <span className="min-w-0">
                <span className="block">{l.title}</span>
                <span className="micro">
                  {pad2(i + 1)} · {l.power} {l.power === 1 ? "skill" : "skills"}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="trial-view">
        <div aria-hidden className="trial-frame">
          <span className="trial-rim">
            <span className="trial-cell figure">+{lens.power}</span>
          </span>
          <span className="trial-bridge" />
          <span className="trial-rim is-occluded" />
        </div>
        <div className="trial-stack">
          {lenses.map((l) => (
            <div key={l.id} aria-hidden className="trial-sizer">
              <Chart lens={l} />
            </div>
          ))}
          <div aria-live="polite">
            <div key={lens.id} className="trial-chart">
              <Chart lens={lens} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** One lens's chart: its group's skills set top to bottom in falling sizes. */
function Chart({ lens }: { lens: TrialLens }) {
  return (
    <>
      <p className="micro">
        <span className="text-ink">{lens.title}</span> · in focus through the +
        {lens.power}
      </p>
      <ol className="mt-5 grid gap-3">
        {lens.rows.map((row, r) => (
          <li
            key={row.join("|")}
            className={cn("trial-row", r === 0 && "is-top")}
            style={cssVars({ "--size": `${rowSize(r)}rem` })}
          >
            <span aria-hidden className="trial-row-n micro">
              {r + 1}
            </span>
            <span className="trial-names">
              {row.map((name) => (
                <span key={name}>{name}</span>
              ))}
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}
