"use client";

import * as React from "react";
import {
  chimeState,
  crossed,
  LONGEST,
  PITCH,
  rest,
  stepChime,
  strike,
  TUBE,
  tubes,
  type Ring,
} from "@/flavors/equipoise/lib/chime";
import { pad2 } from "@/flavors/equipoise/lib/collection";
import { cssVars } from "@/flavors/equipoise/lib/utils";

import { attachGrab } from "./grab";
import { motionOn, soundOn, useSettle } from "./settle";

/** The engine and the chime's voice, fetched the first time a tube rings with sound on. */
const sound = async () => {
  const [{ playVoice }, { voices }] = await Promise.all([
    import("@/lib/sound"),
    import("@/flavors/equipoise/lib/sound/voices"),
  ]);
  return { playVoice, tube: voices.tube };
};

/** Room either side of the outer tubes, and above them for the bar and strings, in px. */
const SIDE = 22;
const TOP = 26;
/** How long a rung tube shows its glint, ms. */
const GLINT = 520;

/**
 * The wind chime on Now (`lib/chime.ts`): one tube per thing in hand, cut
 * to the length of its line and to a note of one pentatonic scale. Run the
 * pointer or a finger across the tubes and each one crossed is struck the
 * way you moved; tap one, or press it from the keyboard, to strike it. A
 * struck tube swings into its neighbours, and every tube that rings
 * glints and sets its sheet on the drying line swinging. It is heard (if
 * sound is on) only for a deliberate strike: a press, a tap, a finger or
 * a held button drawn across, a key, and the knocks that strike sets off.
 * A mouse merely passing over the tubes, or pointing at a sheet on the
 * line, swings them in silence. With motion off the tubes hang still and
 * a strike only rings.
 */
export function Chime({ lines }: { lines: readonly string[] }) {
  const list = React.useMemo(() => tubes(lines), [lines]);
  const stateRef = React.useRef(chimeState(list));
  const host = React.useRef<HTMLDivElement>(null);
  const turn = React.useRef(1);
  // Heard: the last strike on the row was deliberate, until the row rests.
  const heard = React.useRef(false);

  const width = (list.length - 1) * PITCH + 2 * SIDE;
  const height = TOP + LONGEST + 18;

  const ring = React.useCallback(
    ({ index, strength }: Ring) => {
      const tube = list[index];
      const el =
        host.current?.querySelectorAll<HTMLElement>("[data-tube]")[index];
      if (!tube || !el) return;
      if (heard.current && soundOn()) {
        // The engine takes a frequency ratio, not cents.
        void sound().then(({ playVoice, tube: voice }) =>
          playVoice(voice, {
            detune: tube.ratio,
            gain: 0.4 + 0.6 * strength,
          })
        );
      }
      el.setAttribute("data-rung", "");
      window.setTimeout(() => el.removeAttribute("data-rung"), GLINT);
      if (!motionOn()) return;
      const sheet = document
        .querySelectorAll(".eq-line-item")
        [index]?.querySelector(".eq-line-sheet");
      if (sheet && !sheet.hasAttribute("data-sway"))
        sheet.setAttribute("data-sway", "");
    },
    [list]
  );

  const draw = React.useCallback(() => {
    const els = host.current?.querySelectorAll<HTMLElement>("[data-tube]");
    if (!els) return;
    stateRef.current.swings.forEach((swing, i) => {
      const el = els[i];
      if (el)
        el.style.transform =
          swing.angle === 0 ? "" : `rotate(${(-swing.angle).toFixed(4)}rad)`;
    });
  }, []);

  const wake = useSettle((steps) => {
    const state = stateRef.current;
    let moving = false;
    for (let i = 0; i < steps; i += 1) {
      const step = stepChime(state);
      step.rings.forEach(ring);
      moving = step.moving;
    }
    if (steps === 0) moving = true;
    draw();
    if (!moving) heard.current = false;
    return moving;
  });

  const hit = React.useCallback(
    (index: number, dir: number, strength: number, deliberate: boolean) => {
      const state = stateRef.current;
      // The latest strike says whether the row is heard: a passing mouse
      // silences it, its own strike and every knock after.
      heard.current = deliberate;
      const rang = strike(state, index, dir, strength);
      if (rang) ring(rang);
      if (motionOn()) wake();
      else {
        rest(state);
        heard.current = false;
      }
    },
    [ring, wake]
  );

  // Across the tubes: each one the pointer or a finger crosses is struck.
  React.useEffect(() => {
    const el = host.current;
    if (!el) return;
    const state = stateRef.current;
    let last: { x: number; t: number } | null = null;
    const local = (event: PointerEvent) => {
      const box = el.getBoundingClientRect();
      const scale = box.width / width || 1;
      return {
        x: (event.clientX - box.left) / scale - SIDE,
        y: (event.clientY - box.top) / scale - TOP,
      };
    };
    const move = (event: PointerEvent) => {
      const p = local(event);
      if (last) {
        const hitAt = crossed(state, last.x, p.x, p.y);
        if (hitAt) {
          const dt = Math.max(1, event.timeStamp - last.t) / 1000;
          const speed = Math.abs(p.x - last.x) / dt;
          // Heard only with a button or a finger down: a hover is silent.
          hit(hitAt.index, hitAt.dir, speed / 900, event.buttons !== 0);
        }
      }
      last = { x: p.x, t: event.timeStamp };
    };
    const reset = () => {
      last = null;
    };
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", reset, { passive: true });
    el.addEventListener("pointercancel", reset, { passive: true });
    const release = attachGrab(el, { drag() {}, end: reset });
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", reset);
      el.removeEventListener("pointercancel", reset);
      release();
    };
  }, [hit, width]);

  // Pointing at a sheet on the drying line swings its tube, gently and
  // in silence.
  React.useEffect(() => {
    const over = (event: Event) => {
      if (!(event.target instanceof Element)) return;
      const item = event.target.closest(".eq-line-item");
      if (!item) return;
      const from =
        event instanceof PointerEvent || event instanceof FocusEvent
          ? event.relatedTarget
          : null;
      if (from instanceof Node && item.contains(from)) return;
      const index = Array.prototype.indexOf.call(
        item.parentElement?.children ?? [],
        item
      );
      if (index >= 0) hit(index, (turn.current = -turn.current), 0.45, false);
    };
    document.addEventListener("pointerover", over);
    return () => document.removeEventListener("pointerover", over);
  }, [hit]);

  return (
    <div
      ref={host}
      className="eq-chime eq-object"
      style={cssVars({
        "--chime-w": `${width}px`,
        "--chime-h": `${height}px`,
      })}
    >
      <span aria-hidden className="eq-chime-bar" />
      <ol className="eq-chime-tubes">
        {list.map((tube, i) => (
          <li
            key={`${i}:${tube.text}`}
            className="eq-chime-hook"
            style={cssVars({
              "--x": `${SIDE + tube.x}px`,
              "--len": `${tube.length.toFixed(1)}px`,
              "--tube": `${TUBE}px`,
            })}
          >
            <button
              type="button"
              data-tube
              data-voice="none"
              className="eq-chime-tube"
              aria-label={`Ring ${pad2(i + 1)}: ${tube.text}`}
              onClick={(event) => {
                if (event.detail === 0) turn.current = -turn.current;
                const box = event.currentTarget.getBoundingClientRect();
                const dir =
                  event.detail === 0
                    ? turn.current
                    : event.clientX < box.left + box.width / 2
                      ? 1
                      : -1;
                hit(i, dir, 0.8, true);
              }}
            >
              <span aria-hidden className="eq-chime-mark figures">
                {pad2(i + 1)}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
