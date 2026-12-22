"use client";

import * as React from "react";
import type { BenchOptions } from "@/flavors/surface/components/scene/bench";
import { usePrefs } from "@/flavors/surface/lib/prefs-store";

import { detectTier } from "@/lib/scene/tier";
import { useIdleReady } from "@/components/semantic/use-idle-ready";

import { queueMount } from "./mount-queue";

export type Handle = { detach: () => void; ready: Promise<void> };

/**
 * Put a 3D instrument on the bench once the browser is idle, on capable
 * devices only. `open` loads the part's chunk and mounts it in the host;
 * it reads the latest props, so it never re-runs for a prop change (push
 * those to the handle instead). Mounts go through `queueMount`, one part at
 * a time in their own idle tasks, after the knob, and only once the part
 * is within 200px of the viewport. The root gets
 * `data-bench-live` once the instrument has drawn, which hides its printed
 * poster (`data-bench-poster`); at T0, over the page's budget, on a failed
 * chunk or on context loss the poster stays.
 */
export function useInstrument<H extends Handle>(
  open: (host: HTMLElement, options: BenchOptions) => Promise<H>,
  enabled = true
) {
  const rootRef = React.useRef<HTMLSpanElement>(null);
  const hostRef = React.useRef<HTMLSpanElement>(null);
  const handle = React.useRef<H | null>(null);
  const ready = useIdleReady(2500);
  const scene = usePrefs().scene;
  const load = React.useEffectEvent(open);

  React.useEffect(() => {
    const root = rootRef.current;
    const host = hostRef.current;
    if (!ready || !enabled || !root || !host) return;
    const tier = detectTier();
    if (tier === 0) return;
    let cancelled = false;
    let lost = false;
    const poster = () => {
      lost = true;
      delete root.dataset.benchLive;
    };
    const live = () => {
      lost = false;
      root.dataset.benchLive = "";
    };
    const mountPart = async () => {
      if (cancelled) return;
      const mounted = await load(host, {
        tier,
        onLost: poster,
        onRestored: live,
      });
      if (cancelled) {
        mounted.detach();
        return;
      }
      handle.current = mounted;
      await mounted.ready;
      if (!cancelled && !lost) live();
    };
    // Parts below the fold wait until the reader nears them, so a page's
    // first idle tasks only build what is on screen.
    let seen: IntersectionObserver | null = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seen?.disconnect();
        seen = null;
        if (!cancelled) queueMount(mountPart);
      },
      { rootMargin: "200px 0px" }
    );
    seen.observe(host);
    return () => {
      cancelled = true;
      seen?.disconnect();
      handle.current?.detach();
      handle.current = null;
      delete root.dataset.benchLive;
    };
  }, [ready, enabled, scene]);

  return { rootRef, hostRef, handle };
}
