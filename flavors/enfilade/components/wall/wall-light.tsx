"use client";

import * as React from "react";

import { useMotionOn } from "@/components/semantic/use-root-data";

/**
 * A spotlight that follows a fine pointer across the wall it hangs on, as a
 * visitor's attention does, at most once a frame and only while the pointer
 * moves; nothing runs when it is still. With motion off, or on touch, the
 * light rests where it was hung (`--light-x`, `--light-y` in the CSS).
 */
export function WallLight() {
  const ref = React.useRef<HTMLSpanElement>(null);
  const motion = useMotionOn();
  React.useEffect(() => {
    const wall = ref.current?.parentElement;
    if (!wall || !motion) return;
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    if (!fine.matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const paint = () => {
      frame = 0;
      wall.style.setProperty("--light-x", `${x}px`);
      wall.style.setProperty("--light-y", `${y}px`);
    };
    const move = (e: PointerEvent) => {
      const rect = wall.getBoundingClientRect();
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    wall.addEventListener("pointermove", move, { passive: true });
    return () => {
      wall.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
      wall.style.removeProperty("--light-x");
      wall.style.removeProperty("--light-y");
    };
  }, [motion]);
  return <span ref={ref} aria-hidden className="wall-light" />;
}
