"use client";

import * as React from "react";
import { liftForScroll } from "@/flavors/ebru/lib/lift";

import { watchTheme } from "@/lib/scene/colors";
import { sceneStore } from "@/lib/scene/store";
import { detectTier } from "@/lib/scene/tier";
import { useMotionOn } from "@/components/semantic/use-root-data";

type LiftWorld = import("./lift-world").LiftWorld;

const PAINTED = 'canvas[data-pulled="gpu"], canvas[data-pulled="script"]';

/**
 * The pull's hand: once the figure comes near the view (with motion on,
 * on a device that starts at the full tier), it waits for the plate below
 * it to be painted, loads the tray and lays that painting on the sheet.
 * Then the sheet lifts as the figure climbs the view, eased toward where
 * the scroll puts it; frames run only while it is still moving, so a page
 * at rest draws nothing. A lost context, or a bath that has to be held
 * still, hands the figure back to its still plate.
 */
export function LiftHand({ figure }: { figure: string }) {
  const motion = useMotionOn();
  const [live, setLive] = React.useState(false);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const host = document.getElementById(figure);
    const canvas = canvasRef.current;
    if (!motion || !host || !canvas) return;
    // A second WebGL scene is for a device with room for it: one that starts
    // at the full tier (so never a phone), and only while the bath is still
    // live. Once the bath has had to be held still, the still figure stands.
    const roomy = () => sceneStore.getState().maxTier > 0;
    if (detectTier() < 2 || !roomy()) return;

    let world: LiftWorld | null = null;
    let gone = false;
    let frame = 0;
    let lift = 0;
    let target = 0;
    let last = 0;
    let visible = false;

    const aim = () => {
      const r = host.getBoundingClientRect();
      target = liftForScroll(r.top, r.height, window.innerHeight);
    };
    const step = (now: number) => {
      frame = 0;
      if (!world) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      lift += (target - lift) * Math.min(1, dt * 5);
      if (Math.abs(target - lift) < 0.002) lift = target;
      world.setLift(lift);
      world.render();
      if (lift !== target) frame = requestAnimationFrame(step);
      else last = 0;
    };
    const wake = () => {
      if (!world || frame) return;
      frame = requestAnimationFrame(step);
    };
    const onScroll = () => {
      if (!visible) return;
      aim();
      if (Math.abs(target - lift) > 0.001) wake();
    };
    const redraw = () => {
      if (!world) return;
      world.render();
    };
    const size = () => {
      if (!world) return;
      world.resize(canvas.clientWidth, canvas.clientHeight);
      redraw();
    };

    const start = async (source: HTMLCanvasElement) => {
      const { createLiftWorld } = await import("./lift-world");
      if (gone || !roomy()) return;
      try {
        world = createLiftWorld(canvas, source);
      } catch {
        world = null;
        return;
      }
      world.resize(canvas.clientWidth, canvas.clientHeight);
      aim();
      lift = target;
      world.setLift(lift);
      world.render();
      setLive(true);
    };

    // The sheet's face is the plate's own painting: wait until it is made.
    let painted: MutationObserver | null = null;
    const whenPainted = () => {
      const source = host.querySelector<HTMLCanvasElement>(PAINTED);
      if (source) {
        painted?.disconnect();
        painted = new MutationObserver(() => {
          world?.sourceChanged();
          redraw();
        });
        painted.observe(source, { attributeFilter: ["data-pulled"] });
        void start(source);
        return;
      }
      painted ??= new MutationObserver(whenPainted);
      painted.observe(host, {
        subtree: true,
        attributeFilter: ["data-pulled"],
      });
    };

    let begun = false;
    const seen = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible && !begun) {
          begun = true;
          whenPainted();
        }
        if (visible) onScroll();
      },
      { rootMargin: "300px 0px" }
    );
    seen.observe(host);
    const sized = new ResizeObserver(size);
    sized.observe(canvas);
    const offTheme = watchTheme(() => {
      world?.setColors();
      redraw();
    });
    const lost = (e: Event) => {
      e.preventDefault();
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      world = null;
      setLive(false);
    };
    canvas.addEventListener("webglcontextlost", lost);
    const offStore = sceneStore.subscribe((state) => {
      if (!world || state.maxTier > 0) return;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      world.dispose();
      world = null;
      setLive(false);
    });
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      gone = true;
      if (frame) cancelAnimationFrame(frame);
      seen.disconnect();
      sized.disconnect();
      painted?.disconnect();
      offTheme();
      offStore();
      canvas.removeEventListener("webglcontextlost", lost);
      window.removeEventListener("scroll", onScroll);
      world?.dispose();
      world = null;
      setLive(false);
    };
  }, [figure, motion]);

  React.useEffect(() => {
    const host = document.getElementById(figure);
    host?.toggleAttribute("data-lift-live", live);
  }, [figure, live]);

  return <canvas ref={canvasRef} aria-hidden className="eb-lift-canvas" />;
}
