"use client";

import "lenis/dist/lenis.css";

import * as React from "react";
import Lenis from "lenis";

import { gsap } from "@/lib/motion/gsap";
import {
  notifyScrollRefresh,
  notifySmoothScrollStep,
  preventSmoothScroll,
  scroll,
  setLenis,
} from "@/lib/motion/scroll";
import { usePublicPathname } from "@/lib/public-pathname";
import { useMotionOn } from "@/components/semantic/use-root-data";

/** Longest step fed to a sleeping Lenis, so the first frame after a rest never jumps. */
const MAX_STEP_MS = 50;
/** Frames without a smooth scroll in flight before a sleeping Lenis lets go. */
const IDLE_FRAMES = 10;

type Loop = { wake: () => void; stop: () => void };

/** Lenis on the GSAP ticker for as long as it runs. */
function steadyLoop(lenis: Lenis): Loop {
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  return { wake: () => {}, stop: () => gsap.ticker.remove(tick) };
}

/**
 * Lenis on the GSAP ticker only while a smooth scroll is in flight: wheel
 * input, an anchor click or `scrollToTarget` put it back, and ten still
 * frames take it off, so an idle page runs no frame callback for it and
 * GSAP's own loop can sleep. Its clock is clamped, so a wake never jumps.
 */
function sleepingLoop(lenis: Lenis): Loop {
  let ticking = false;
  let queued = 0;
  let idle = 0;
  let clock = 0;
  let last = 0;

  const sleep = () => {
    if (!ticking) return;
    ticking = false;
    last = 0;
    gsap.ticker.remove(tick);
  };
  function tick() {
    const now = performance.now();
    clock += last ? Math.min(now - last, MAX_STEP_MS) : 0;
    last = now;
    lenis.raf(clock);
    idle = lenis.isScrolling === "smooth" ? 0 : idle + 1;
    if (idle > IDLE_FRAMES) sleep();
  }
  const start = () => {
    queued = 0;
    idle = 0;
    if (ticking) return;
    ticking = true;
    gsap.ticker.add(tick);
  };
  // Added from a frame callback: adding to a sleeping ticker runs a tick at
  // once, which would step Lenis inside the wheel handler.
  const wake = () => {
    idle = 0;
    if (!ticking && !queued) queued = requestAnimationFrame(start);
  };

  const offVirtualScroll = lenis.on("virtual-scroll", wake);
  // Anchor links (Lenis `anchors`) start from clicks, not wheel input.
  window.addEventListener("click", wake, { capture: true });
  return {
    wake,
    stop: () => {
      cancelAnimationFrame(queued);
      sleep();
      offVirtualScroll();
      window.removeEventListener("click", wake, { capture: true });
    },
  };
}

/**
 * Lenis on the single GSAP clock. Off when motion is off, where native
 * scroll updates the shared `scroll` values. Touch keeps native scrolling
 * (`syncTouch` stays off). With `sleepWhenIdle`, Lenis leaves the ticker
 * while no smooth scroll is in flight (see `sleepingLoop`); without it,
 * Lenis steps every frame. ScrollTrigger is opt-in
 * (`lib/motion/scroll-trigger.ts`) and follows each step.
 */
export function SmoothScroll({
  sleepWhenIdle = false,
}: {
  sleepWhenIdle?: boolean;
}) {
  const motion = useMotionOn();
  const pathname = usePublicPathname();
  const lenisRef = React.useRef<Lenis | null>(null);

  React.useEffect(() => {
    if (!motion) return;
    const lenis = new Lenis({
      autoRaf: false,
      anchors: true,
      prevent: preventSmoothScroll,
    });
    lenis.on("scroll", (instance) => {
      scroll.y = instance.scroll;
      scroll.velocity = instance.velocity;
      scroll.progress = instance.progress;
      notifySmoothScrollStep();
    });
    const loop = sleepWhenIdle ? sleepingLoop(lenis) : steadyLoop(lenis);
    gsap.ticker.lagSmoothing(0);
    lenisRef.current = lenis;
    setLenis(lenis, loop.wake);

    return () => {
      loop.stop();
      lenis.destroy();
      lenisRef.current = null;
      setLenis(null);
    };
  }, [motion, sleepWhenIdle]);

  React.useEffect(() => {
    if (motion) return;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scroll.velocity = window.scrollY - scroll.y;
      scroll.y = window.scrollY;
      scroll.progress = max > 0 ? scroll.y / max : 0;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [motion]);

  React.useEffect(() => {
    lenisRef.current?.resize();
    notifyScrollRefresh();
  }, [pathname]);

  return null;
}
