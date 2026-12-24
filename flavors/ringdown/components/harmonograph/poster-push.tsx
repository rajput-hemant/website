"use client";

import * as React from "react";
import { decodeBoard } from "@/flavors/ringdown/lib/harmonograph/board";
import {
  dialFigureNow,
  onDialFigure,
} from "@/flavors/ringdown/lib/harmonograph/dial";
import {
  figureFor,
  latestYear,
  nudged,
  trace,
  type Figure,
} from "@/flavors/ringdown/lib/harmonograph/figure";
import {
  onPageHover,
  pageHover,
} from "@/flavors/ringdown/lib/harmonograph/hover";
import { onNudge, takeNudge } from "@/flavors/ringdown/lib/harmonograph/nudge";
import {
  arcAt,
  arcProfile,
  figurePath,
} from "@/flavors/ringdown/lib/harmonograph/path";
import {
  drawnAfter,
  drawSeconds,
  penDone,
} from "@/flavors/ringdown/lib/harmonograph/pen-clock";
import { pushFrom } from "@/flavors/ringdown/lib/harmonograph/push";

import { sceneStore } from "@/lib/scene/store";
import { useMotionOn } from "@/components/semantic/use-root-data";

const STEPS = 48;

/**
 * A push on the poster: when the live instrument is not on the stage (it
 * has not arrived, it stepped down on a slow device, or there is no
 * WebGL), a click, a drag across the stage or the "Set the pendulums
 * swinging" button still pushes the pen's pendulums. The figure that
 * follows is worked out by the same model as the scene's (figure.ts
 * `nudged`) and inked in violet over the old one on the pen's clock, as
 * the scene draws it. Only with motion on: the push is motion. The ink is
 * a WAAPI dash animation, so nothing runs on the main thread between
 * frames and a still poster costs nothing.
 */
export function PosterPush() {
  const ref = React.useRef<HTMLSpanElement>(null);
  const motion = useMotionOn();

  React.useEffect(() => {
    const found = ref.current?.closest<HTMLElement>("[data-scene-slot]");
    if (!found || !motion) return;
    const slot: HTMLElement = found;
    const live = () => sceneStore.getState().live;
    const inks = () => slot.querySelectorAll<SVGPathElement>(".rd-push-ink");

    let base: Figure | null = null;
    let pushed: Figure | null = null;
    let since = 0;
    let anims: Animation[] = [];

    const clear = () => {
      for (const a of anims) a.cancel();
      anims = [];
      pushed = null;
      slot.removeAttribute("data-pushed");
    };

    /** The figure on the card: as the scene chooses it (harmonograph-world). */
    const onCard = (): Figure | null => {
      const board = decodeBoard(slot.dataset.sceneBoard ?? null);
      const latest = latestYear(board.sources);
      const at = (i: number) => {
        const s = board.sources[i];
        return s ? figureFor(s, i, latest) : null;
      };
      const hover = pageHover();
      if (hover >= 0 && hover < board.sources.length) return at(hover);
      const dial = dialFigureNow();
      if (dial) return dial;
      if (board.focus >= 0) return at(board.focus);
      return board.sources.length > 0 ? at(0) : null;
    };

    const push = (by: readonly [number, number]) => {
      const figure = onCard();
      if (!figure) return;
      const key = slot.dataset.sceneBoard ?? "";
      penDone(key);
      // A push on a push takes the pen where the last one has it now.
      const chained = pushed && base === figure;
      const from = chained && pushed ? pushed : figure;
      const t = chained
        ? drawnAfter((performance.now() - since) / 1000, from.swings)
        : figure.swings;
      const next = nudged(from, t, by, chained ? 1 : 0.35);
      for (const a of anims) a.cancel();
      anims = [];
      base = figure;
      pushed = next;
      since = performance.now();
      const line = trace(next);
      const d = figurePath(line);
      const arc = arcProfile(line);
      const total = drawSeconds(next.swings);
      const frames: Keyframe[] = [];
      for (let k = 0; k <= STEPS; k++) {
        const share = Math.min(
          1,
          drawnAfter((total * k) / STEPS, next.swings) / next.swings
        );
        frames.push({
          offset: k / STEPS,
          strokeDashoffset: String(1 - arcAt(arc, share)),
        });
      }
      for (const ink of inks()) {
        ink.setAttribute("d", d);
        if (typeof ink.animate !== "function") continue;
        anims.push(
          ink.animate(frames, {
            duration: total * 1000,
            fill: "forwards",
            easing: "linear",
          })
        );
      }
      slot.setAttribute("data-pushed", "");
    };

    // The keyboard's push, when no live scene is there to take it.
    const offNudge = onNudge(() => {
      if (live()) return;
      const by = takeNudge();
      if (by) push(by);
    });
    // Another figure on the card ends the push, as the scene's begin() does.
    const offHover = onPageHover(clear);
    const offDial = onDialFigure(clear);
    const offStore = sceneStore.subscribe((s, prev) => {
      if (s.live && !prev.live) clear();
    });

    let start: { x: number; y: number; id: number } | null = null;
    const end = () => {
      start = null;
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("pointermove", move);
    };
    function move(e: PointerEvent) {
      // The release was lost (outside the window): end the gesture.
      if (start && e.pointerId === start.id && e.buttons === 0) end();
    }
    function up(e: PointerEvent) {
      if (!start || e.pointerId !== start.id) return;
      const from = start;
      end();
      if (live()) return;
      const by = pushFrom(
        slot.getBoundingClientRect(),
        from,
        e.clientX,
        e.clientY,
        e.pointerType
      );
      if (by) push(by);
    }
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || live()) return;
      end();
      start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      window.addEventListener("pointerup", up, { passive: true });
      window.addEventListener("pointercancel", end, { passive: true });
      window.addEventListener("pointermove", move, { passive: true });
    };
    const noDrag = (e: DragEvent) => e.preventDefault();
    slot.addEventListener("pointerdown", down, { passive: true });
    slot.addEventListener("dragstart", noDrag);
    return () => {
      slot.removeEventListener("pointerdown", down);
      slot.removeEventListener("dragstart", noDrag);
      end();
      offNudge();
      offHover();
      offDial();
      offStore();
      clear();
    };
  }, [motion]);

  return <span ref={ref} hidden />;
}
