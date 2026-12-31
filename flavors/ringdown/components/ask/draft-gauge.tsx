"use client";

import * as React from "react";
import {
  balanceAngle,
  DIVISIONS,
  STOP_DEG,
  wordsIn,
  wordsText,
} from "@/flavors/ringdown/lib/harmonograph/balance";
import { cn } from "@/flavors/ringdown/lib/utils";

import { onSceneEvent } from "@/lib/scene/store";

// The strip, in its own units: the quadrant's band laid straight.
const W = 320;
const H = 50;
const X0 = 12;
const X1 = 300;
const BAND = 16;
const f = (n: number) => n.toFixed(1);
/** Where an angle on the quadrant falls on the straightened band. */
const at = (deg: number) => X0 + (deg / STOP_DEG) * (X1 - X0);

/**
 * Fig. 8a, the balance's needle enlarged: on a sheet too narrow to set the
 * balance beside the blank card, the card carries the quadrant's band laid
 * straight, with the same divisions and the needle's point riding on it, so
 * the letter's weight can be read where it is written. It follows the
 * composer's field as the balance does (the same scale, from
 * `balanceAngle`); a short ease with motion on, none with it off. Only a
 * reading of the balance, so it is hidden from assistive tech (the
 * balance's own caption speaks the weight), and the wide sheet, where the
 * balance stands beside the card, does not show it.
 */
export function DraftGauge({ className }: { className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [words, setWords] = React.useState(0);

  React.useEffect(() => {
    const card = ref.current?.closest("#start");
    if (!card) return;
    const read = () => {
      const el = card.querySelector("textarea");
      setWords(el instanceof HTMLTextAreaElement ? wordsIn(el.value) : 0);
    };
    read();
    // Input as typed; once a letter is sent the card is cleared without an
    // input event, so read it again after the composer has emptied it.
    card.addEventListener("input", read);
    let timer = 0;
    const off = onSceneEvent((event) => {
      if (event.type !== "ask:sent") return;
      window.clearTimeout(timer);
      timer = window.setTimeout(read, 0);
    });
    return () => {
      card.removeEventListener("input", read);
      off();
      window.clearTimeout(timer);
    };
  }, []);

  const x = at(balanceAngle(words));

  return (
    <div ref={ref} aria-hidden className={cn("rd-gauge", className)}>
      <p className="rd-gauge-head">
        <span className="label">Fig. 8a. The needle</span>
        <span className="rd-gauge-read figures">{wordsText(words)}</span>
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} focusable="false" className="rd-gauge-svg">
        <rect
          className="rd-bal-quadrant"
          x={X0}
          y={14}
          width={X1 - X0}
          height={BAND}
        />
        {Array.from({ length: 21 }, (_, i) => {
          const tx = at(balanceAngle(i * 25));
          return (
            <line
              key={i}
              className="rd-bal-tick"
              x1={f(tx)}
              y1={14 + BAND}
              x2={f(tx)}
              y2={14 + BAND - (i % 2 === 0 ? 6 : 4)}
            />
          );
        })}
        {DIVISIONS.map((w) => {
          const tx = at(balanceAngle(w));
          return (
            <g key={w}>
              <line
                className="rd-bal-division"
                x1={f(tx)}
                y1={14}
                x2={f(tx)}
                y2={14 + BAND}
              />
              <text
                className="rd-gauge-numeral"
                x={f(tx)}
                y={H - 3}
                textAnchor="middle"
              >
                {w}
              </text>
            </g>
          );
        })}
        {/* The needle's point, coming down onto the band from the pivot. */}
        <g
          className="rd-gauge-tip"
          style={{ transform: `translateX(${f(x - X0)}px)` }}
        >
          <line className="rd-bal-pointer" x1={X0} y1={0} x2={X0} y2={14} />
          <path
            className="rd-bal-arrow"
            d={`M${X0 - 4} 8L${X0} ${14 + BAND - 2}L${X0 + 4} 8z`}
          />
        </g>
      </svg>
    </div>
  );
}
