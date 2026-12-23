"use client";

import * as React from "react";

import { useMotionOn } from "@/components/semantic/use-root-data";

/** Spring and damping of a paper tag on its string, per second squared and per second. */
const SPRING = 60;
const DAMPING = 4.2;
/** How much a pass of the hand pushes a tag, degrees a second per px a ms. */
const PUSH = 70;
const MAX = 14;

/**
 * The tags tied beneath the test pieces swing as a hand brushes past:
 * a mouse or pen moving across a piece pushes its tag by the speed of
 * the pass; a tap or the keyboard's focus gives it a nudge. Each tag is
 * a damped spring about its knot (`--bn-swing` on the label); the frame
 * runs only while a tag still moves, and stops when every one is still.
 */
export function PegSwing() {
  const motion = useMotionOn();
  React.useEffect(() => {
    if (!motion) return;
    const board = document.querySelector<HTMLElement>(".bn-pegboard");
    if (!board) return;
    const pieces = [...board.querySelectorAll<HTMLElement>(".bn-piece")];
    const tags = pieces.map((p) =>
      p.querySelector<HTMLElement>(".bn-piece-label")
    );
    const angle = new Float32Array(pieces.length);
    const speed = new Float32Array(pieces.length);
    let frame = 0;
    let last = 0;
    let px = 0;
    let pt = 0;

    const step = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      let moving = false;
      for (let i = 0; i < pieces.length; i++) {
        let a = angle[i] ?? 0;
        let w = speed[i] ?? 0;
        w += (-SPRING * a - DAMPING * w) * dt;
        a += w * dt;
        if (Math.abs(a) < 0.03 && Math.abs(w) < 0.3) {
          a = 0;
          w = 0;
        } else moving = true;
        angle[i] = a;
        speed[i] = w;
        tags[i]?.style.setProperty("--bn-swing", `${a.toFixed(2)}deg`);
      }
      frame = moving ? requestAnimationFrame(step) : 0;
      if (!moving) last = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };
    const push = (i: number, by: number) => {
      speed[i] = Math.max(-MAX * 8, Math.min(MAX * 8, (speed[i] ?? 0) + by));
      wake();
    };
    const indexOf = (target: EventTarget | null) =>
      target instanceof Element
        ? pieces.indexOf(target.closest<HTMLElement>(".bn-piece") ?? board)
        : -1;

    const ac = new AbortController();
    const { signal } = ac;
    board.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "touch") return;
        const v = pt ? (e.clientX - px) / Math.max(1, e.timeStamp - pt) : 0;
        px = e.clientX;
        pt = e.timeStamp;
        const i = indexOf(e.target);
        if (i >= 0 && Math.abs(v) > 0.05) push(i, -v * PUSH * 0.25);
      },
      { signal, passive: true }
    );
    board.addEventListener(
      "pointerleave",
      () => {
        pt = 0;
      },
      { signal }
    );
    board.addEventListener(
      "pointerdown",
      (e) => {
        const i = indexOf(e.target);
        if (i >= 0) push(i, e.pointerType === "touch" ? 70 : 40);
      },
      { signal, passive: true }
    );
    board.addEventListener(
      "focusin",
      (e) => {
        const i = indexOf(e.target);
        if (i >= 0) push(i, 45);
      },
      { signal }
    );
    return () => {
      ac.abort();
      if (frame) cancelAnimationFrame(frame);
      for (const tag of tags) tag?.style.removeProperty("--bn-swing");
    };
  }, [motion]);
  return null;
}
