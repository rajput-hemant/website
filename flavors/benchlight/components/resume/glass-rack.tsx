"use client";

import * as React from "react";
import Link from "next/link";
import {
  rackHalves,
  stickLength,
  stockLine,
  type Rack,
} from "@/flavors/benchlight/lib/rack";
import { playStrike } from "@/flavors/benchlight/lib/sound/voices";
import { cssVars } from "@/flavors/benchlight/lib/utils";

/** The light of a stick no sign has used. */
const BARE = "#9b968d";

/**
 * The glass rack: a stick of stock per skill, racked by group, each as long
 * as the number of signs it went into. Pull one (a native radio: one tab
 * stop, arrows between sticks, a tap on a finger) and it slides out of the
 * rack and strikes, lit in the colour of each sign it was bent into; the
 * tag beside it names those signs. The rack takes no drag, so a swipe over
 * it scrolls. The strike is the shop's CSS stutter, once; at rest nothing
 * runs, and with motion off the stick is simply out and lit.
 */
export function GlassRack({ rack, total }: { rack: Rack; total: number }) {
  const name = React.useId();
  const sticks = rack.rows.flatMap((row) => row.sticks);
  const [pulled, setPulled] = React.useState(rack.first);
  const stick = sticks.find((s) => s.id === pulled) ?? sticks[0];
  if (!stick) return null;

  return (
    <section
      data-print="hide"
      data-glass-rack
      aria-labelledby={`${name}-title`}
      className="mx-auto mt-section w-full max-w-[96rem] px-gutter"
    >
      <div className="bn-rack-head">
        <h2 id={`${name}-title`}>
          <span className="bn-rack-line">The glass rack</span>
          <span className="bn-rack-title">Stock on hand</span>
        </h2>
        <p>
          A stick of glass for each skill on the ticket, as long as the signs it
          went into. Pull one to light it in their colours.
        </p>
      </div>
      <div className="bn-rack-grid">
        <fieldset className="bn-stock">
          <legend className="sr-only">Sticks of stock, one per skill</legend>
          <div className="bn-rack-cols">
            {rackHalves(rack.rows).map((half, h) => (
              <div key={h} className="bn-rack-col">
                {half.map((row) => (
                  <div key={row.id} className="bn-rack-row">
                    <p aria-hidden className="bn-rack-group">
                      {row.title}
                    </p>
                    {row.sticks.map((s) => {
                      const on = s.id === stick.id;
                      return (
                        <label
                          key={s.id}
                          className="bn-stick"
                          data-on={on ? "" : undefined}
                        >
                          <input
                            type="radio"
                            name={name}
                            value={s.id}
                            checked={on}
                            onChange={() => {
                              setPulled(s.id);
                              playStrike();
                            }}
                            className="sr-only"
                          />
                          <span className="bn-stick-name">
                            <span className="sr-only">{row.title}: </span>
                            {s.name}
                          </span>
                          <span aria-hidden className="bn-stick-bay">
                            <span
                              className="bn-stick-glass"
                              style={cssVars({
                                "--bn-len": String(
                                  stickLength(s.signs.length, rack.most)
                                ),
                                "--bn-halo": s.signs[0]?.colour ?? BARE,
                              })}
                            >
                              {s.signs.length > 0 ? (
                                s.signs.map((sign) => (
                                  <span
                                    key={sign.slug}
                                    className="bn-stick-gas"
                                    style={cssVars({ "--bn-gas": sign.colour })}
                                  />
                                ))
                              ) : (
                                <span className="bn-stick-gas bn-stick-bare" />
                              )}
                            </span>
                          </span>
                          <span className="bn-stick-count">
                            {s.signs.length}
                            <span className="sr-only"> signs</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </fieldset>
        <div aria-live="polite" className="bn-rack-tag">
          <p className="bn-rack-tag-no">Stock</p>
          <p className="bn-rack-tag-name">{stick.name}</p>
          <p className="bn-rack-tag-line">
            {stick.group}. {stockLine(stick, total)}.
          </p>
          {/* Always there, so a phone's tag keeps one height over the rack. */}
          <ul className="mt-3">
            {stick.signs.map((sign) => (
              <li key={sign.slug}>
                <Link
                  href={`/projects/${encodeURIComponent(sign.slug)}`}
                  className="bn-rack-sign"
                >
                  <span
                    aria-hidden
                    className="bn-rack-dot"
                    style={cssVars({ "--bn-gas": sign.colour })}
                  />
                  <span className="bn-rack-sign-no">{sign.no}</span>
                  <span>
                    {sign.name}
                    <span className="bn-rack-sign-light">, {sign.light}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
