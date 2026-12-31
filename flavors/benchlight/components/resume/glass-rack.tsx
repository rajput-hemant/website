"use client";

import * as React from "react";
import Link from "next/link";
import {
  circuitLine,
  rackHalves,
  stickLength,
  stockLine,
  type Circuit,
  type Rack,
  type Stick,
} from "@/flavors/benchlight/lib/rack";
import {
  lightingVoice,
  playLighting,
} from "@/flavors/benchlight/lib/sound/voices";
import { cssVars } from "@/flavors/benchlight/lib/utils";

/** Clear glass, for the cold envelope of a stick bent into several gases. */
const CLEAR = "#d9e1df";

const pct = (n: number) => `${(n * 100).toFixed(3)}%`;

/**
 * One stick drawn as the wall draws its tubes: cold, a glass wall round a
 * clear or tinted envelope with its far side in shade and a lit edge, an
 * electrode in a rubber boot at each end with its lead, and the glass
 * painted out between one sign's length and the next. Lit, one length of
 * column per sign it went into, each in its own gas: a bloom on the board,
 * the envelope, the column, its hot core, and a glint on the near wall. Which lengths show
 * is the CSS's: the pulled stick lights all of them, a thrown circuit the
 * ones of its gas. Decorative: the stick's label and its tag say it all.
 */
function StickTube({ stick, bloom }: { stick: Stick; bloom: string }) {
  const n = stick.signs.length;
  const cold = n === 1 ? (stick.signs[0]?.cold ?? CLEAR) : CLEAR;
  return (
    <svg aria-hidden focusable="false" className="bn-tube">
      <g className="bn-tube-cold" fill="none" strokeLinecap="butt">
        <line x1="0" x2="100%" y1="50%" y2="50%" className="bn-tube-wall" />
        <line
          x1="0"
          x2="100%"
          y1="50%"
          y2="50%"
          stroke={cold}
          strokeWidth={9.5}
        />
        <line
          x1="0"
          x2="100%"
          y1="50%"
          y2="50%"
          stroke="#000000"
          strokeOpacity={0.28}
          strokeWidth={3}
          transform="translate(0 2.6)"
        />
      </g>
      {stick.signs.map((sign, k) => (
        <g
          key={sign.slug}
          className="bn-tube-seg"
          data-gas={sign.gas}
          fill="none"
          strokeLinecap="butt"
        >
          <line
            x1={pct(k / n)}
            x2={pct((k + 1) / n)}
            y1="50%"
            y2="50%"
            stroke={sign.colour}
            strokeOpacity={0.7}
            strokeWidth={28}
            filter={`url(#${bloom})`}
            className="bn-tube-bloom"
          />
          <line
            x1={pct(k / n)}
            x2={pct((k + 1) / n)}
            y1="50%"
            y2="50%"
            stroke={sign.colour}
            strokeWidth={10.5}
          />
          <line
            x1={pct(k / n)}
            x2={pct((k + 1) / n)}
            y1="50%"
            y2="50%"
            stroke="#000000"
            strokeOpacity={0.16}
            strokeWidth={2.6}
            transform="translate(0 2.6)"
          />
          <line
            x1={pct(k / n)}
            x2={pct((k + 1) / n)}
            y1="50%"
            y2="50%"
            stroke={sign.core}
            strokeWidth={4.2}
          />
        </g>
      ))}
      <line
        x1="0"
        x2="100%"
        y1="50%"
        y2="50%"
        stroke="#ffffff"
        strokeOpacity={0.8}
        strokeWidth={1.6}
        strokeLinecap="butt"
        transform="translate(0 -3)"
        className="bn-tube-edge"
      />
      {/* Where one sign's length ends and the next begins, the glass is
          painted out, as the wall paints out a tube's returns: one tube,
          dark between its lit lengths. */}
      {stick.signs.slice(1).map((sign, k) => (
        <svg
          key={sign.slug}
          x={pct((k + 1) / n)}
          y="50%"
          overflow="visible"
          className="bn-tube-paint"
        >
          <rect x={-2.5} y={-7} width={5} height={14} rx={1} />
        </svg>
      ))}
      {/* Its ends: an electrode in a rubber boot a little wider than the
          glass, and its lead, as the wall's tubes end. */}
      <svg x="0" y="50%" overflow="visible" className="bn-tube-cap">
        <path d="M-6 1 q-3 0 -3.5 6" className="bn-tube-lead" />
        <rect x={-6} y={-7.5} width={11} height={15} rx={3} />
        <line x1={-4.5} x2={3.5} y1={-4.6} y2={-4.6} />
      </svg>
      <svg x="100%" y="50%" overflow="visible" className="bn-tube-cap">
        <path d="M6 1 q3 0 3.5 6" className="bn-tube-lead" />
        <rect x={-5} y={-7.5} width={11} height={15} rx={3} />
        <line x1={-3.5} x2={4.5} y1={-4.6} y2={-4.6} />
      </svg>
    </svg>
  );
}

/**
 * The glass rack: a stick of stock per skill that went into at least one
 * sign, racked by group, each as long as the signs it went into and drawn
 * in the wall's own glass. Pull one (a native radio: one tab stop, arrows
 * between sticks, a tap on a finger) and it slides out of the rack and
 * strikes, a length of column per sign in that sign's gas; the tag beside
 * it names those signs. Or throw a gas's circuit and every stick that went
 * into a sign of that gas lights in it, so the rack reads by light: what
 * the blue (maintained) signs are made of, what the green. Skills no sign
 * lists are not sticks of no length: they are named in the uncut-stock bin,
 * as used outside these signs. The rack takes no drag, so a swipe over it
 * scrolls. The strike is the shop's CSS stutter (mercury warms up), once;
 * at rest nothing runs, and with motion off the glass is simply lit.
 */
export function GlassRack({ rack, total }: { rack: Rack; total: number }) {
  const uid = React.useId();
  const name = uid.replace(/[^a-zA-Z0-9_-]/g, "");
  const bloom = `${name}-bloom`;
  const sticks = rack.rows.flatMap((row) => row.sticks);
  const [pulled, setPulled] = React.useState(rack.first);
  const [circuit, setCircuit] = React.useState<Circuit | null>(null);
  /* Only a pointer's pull is heard: arrows run through the sticks. */
  const byPointer = React.useRef(false);
  const stick = sticks.find((s) => s.id === pulled) ?? sticks[0];
  if (!stick) return null;

  return (
    <section
      data-print="hide"
      data-glass-rack
      aria-labelledby={`${name}-title`}
      className="mx-auto mt-section w-full max-w-[96rem] px-gutter"
    >
      <svg aria-hidden focusable="false" className="bn-rack-defs">
        <defs>
          {/* In each stick's own units, wide enough for its glow past the ends. */}
          <filter
            id={bloom}
            filterUnits="userSpaceOnUse"
            x="-50%"
            y="-36"
            width="200%"
            height="100"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur stdDeviation={6.5} />
          </filter>
        </defs>
      </svg>
      <div className="bn-rack-head">
        <h2 id={`${name}-title`}>
          <span className="bn-rack-line">The glass rack</span>
          <span className="bn-rack-title">Stock on hand</span>
        </h2>
        <p>
          A stick of glass for each skill the signs were bent from, as long as
          the signs it went into. Pull one to light it in their gases, or throw
          a circuit to light every stick in that gas.
        </p>
      </div>
      <div className="bn-rack-grid">
        <div className="bn-rack-main">
          <div
            role="group"
            aria-labelledby={`${name}-circuits`}
            className="bn-gases"
          >
            <p id={`${name}-circuits`} className="bn-rack-group">
              Circuits, one per gas
            </p>
            <div className="bn-gas-row">
              {rack.circuits.map((c) => {
                const on = circuit?.gas === c.gas;
                return (
                  <button
                    key={c.gas}
                    type="button"
                    aria-pressed={on}
                    data-gas={c.gas}
                    data-voice={on ? "lamp" : lightingVoice([c.gas])}
                    onClick={() => setCircuit(on ? null : c)}
                    className="bn-gas press"
                    style={cssVars({ "--bn-gas": c.colour })}
                  >
                    <span aria-hidden className="bn-gas-lamp" />
                    <span className="bn-gas-name">{c.light}</span>
                    <span className="bn-gas-count">
                      {c.signs}
                      <span className="sr-only">
                        {c.signs === 1 ? " sign" : " signs"}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p aria-live="polite" className="bn-gas-line">
              {circuit
                ? circuitLine(circuit)
                : "Circuits off: the pulled stick alone is lit."}
            </p>
          </div>
          <fieldset
            className="bn-stock"
            data-circuit={circuit ? circuit.gas : undefined}
          >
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
                            onPointerDown={() => {
                              byPointer.current = true;
                            }}
                          >
                            <input
                              type="radio"
                              name={name}
                              value={s.id}
                              checked={on}
                              onChange={() => {
                                setPulled(s.id);
                                if (byPointer.current) {
                                  playLighting(s.signs.map((sign) => sign.gas));
                                }
                                byPointer.current = false;
                              }}
                              onKeyDown={() => {
                                byPointer.current = false;
                              }}
                              className="sr-only"
                            />
                            <span className="bn-stick-name">
                              <span className="sr-only">{row.title}: </span>
                              {s.name}
                            </span>
                            <span
                              aria-hidden
                              className="bn-stick-bay"
                              style={cssVars({
                                "--bn-len": String(
                                  stickLength(s.signs.length, rack.most)
                                ),
                              })}
                            >
                              <StickTube stick={s} bloom={bloom} />
                            </span>
                            <span className="bn-stick-count">
                              {s.signs.length}
                              <span className="sr-only">
                                {s.signs.length === 1 ? " sign" : " signs"}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  ))}
                  {/* The bin stands on the rack's second arm, under its
                      sticks, which hold fewer: at a desktop width that
                      arm was otherwise half empty. */}
                  {h === 1 && rack.uncut.length > 0 ? (
                    <div data-uncut className="bn-uncut">
                      <p className="bn-rack-group">Uncut stock</p>
                      <p className="bn-uncut-line">
                        Also on the ticket, and used outside these signs: none
                        of the signs here lists them, so the shop has no glass
                        of theirs to light.
                      </p>
                      <dl className="bn-uncut-list">
                        {rack.uncut.map((bin) => (
                          <div key={bin.id}>
                            <dt>{bin.title}</dt>
                            <dd>{bin.names.join(", ")}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </fieldset>
        </div>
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
