"use client";

import * as React from "react";
import { liftForDrag, liftForScroll } from "@/flavors/ebru/lib/lift";

import { watchTheme } from "@/lib/scene/colors";
import { sceneStore } from "@/lib/scene/store";
import { detectTier } from "@/lib/scene/tier";
import { useMotionOn } from "@/components/semantic/use-root-data";

import { setLiftFigure, wakeLift } from "./lift-bus";

type LiftWorld = import("./lift-world").LiftWorld;

const PAINTED = 'canvas[data-pulled="gpu"], canvas[data-pulled="script"]';

/** The bath's session can draw the lift: it is live and has not stepped down to the poster. */
const sessionUp = () => {
  const { live, maxTier } = sceneStore.getState();
  return live && maxTier > 0;
};

/**
 * The pull's hand: once the figure comes near the view (with motion on,
 * on a device that starts at the full tier, while the bath's session is
 * live), it waits for the plate below it to be painted, loads the tray
 * and lays that painting on the sheet, and hands the figure to the bath's
 * session (`lift-bus.ts`), which draws it on the shared clock. The sheet
 * lifts as the figure climbs the view, eased toward where the scroll puts
 * it, and the reader can take it by the near edge and draw it up or lay
 * it back down; it holds where they let go until the page is scrolled
 * again. Frames are asked for only while it moves, so a page at rest
 * draws nothing. A bath that steps down to its poster hands the figure
 * back to its still plate.
 */
export function LiftHand({ figure }: { figure: string }) {
  const motion = useMotionOn();
  const [live, setLive] = React.useState(false);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const host = document.getElementById(figure);
    const canvas = canvasRef.current;
    const out = canvas?.getContext("2d");
    if (!motion || !host || !canvas || !out) return;
    if (detectTier() < 2) return;

    let world: LiftWorld | null = null;
    let gone = false;
    let lift = 0;
    let target = 0;
    let drawn = -1;
    let dirty = true;
    let shown = false;
    let visible = false;
    /** Where the reader's hand holds the sheet (null: the scroll does). */
    let held: number | null = null;
    let press: { id: number; y: number; from: number } | null = null;

    const aim = () => {
      const r = host.getBoundingClientRect();
      target = liftForScroll(r.top, r.height, window.innerHeight);
    };

    const draw = (
      gl: Parameters<LiftWorld["drawTo"]>[0],
      dt: number
    ): boolean => {
      if (!world || !visible) return false;
      if (held === null) aim();
      const goal = held ?? target;
      lift += (goal - lift) * Math.min(1, dt * 7);
      if (Math.abs(goal - lift) < 0.002) lift = goal;
      if (lift !== drawn || dirty) {
        world.setLift(lift);
        if (world.drawTo(gl, out, canvas.width, canvas.height)) {
          drawn = lift;
          dirty = false;
          if (!shown) {
            shown = true;
            setLive(true);
          }
        }
      }
      return lift !== goal || dirty;
    };

    const size = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(canvas.clientWidth * ratio);
      const h = Math.round(canvas.clientHeight * ratio);
      if (!w || !h || (w === canvas.width && h === canvas.height)) return;
      canvas.width = w;
      canvas.height = h;
      dirty = true;
      wakeLift();
    };

    const standDown = () => {
      setLiftFigure(null);
      world?.dispose();
      world = null;
      shown = false;
      setLive(false);
    };

    const start = async (source: HTMLCanvasElement) => {
      const { createLiftWorld } = await import("./lift-world");
      if (gone || world || !sessionUp()) return;
      world = createLiftWorld(source);
      size();
      aim();
      lift = target;
      dirty = true;
      setLiftFigure({ draw });
    };

    // The sheet's face is the plate's own painting: wait until it is made.
    let painted: MutationObserver | null = null;
    let source: HTMLCanvasElement | null = null;
    const whenPainted = () => {
      const found = host.querySelector<HTMLCanvasElement>(PAINTED);
      if (found) {
        source = found;
        painted?.disconnect();
        painted = new MutationObserver(() => {
          world?.sourceChanged();
          dirty = true;
          wakeLift();
        });
        painted.observe(found, { attributeFilter: ["data-pulled"] });
        if (sessionUp()) void start(found);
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
        if (visible) wakeLift();
      },
      { rootMargin: "300px 0px" }
    );
    seen.observe(host);
    const sized = new ResizeObserver(size);
    sized.observe(canvas);
    const offTheme = watchTheme(() => {
      world?.setColors();
      dirty = true;
      wakeLift();
    });
    const offStore = sceneStore.subscribe((state, prev) => {
      if (world && state.maxTier === 0) standDown();
      // The session came up after the plate was painted.
      if (!world && source && state.live && !prev.live && sessionUp())
        void start(source);
    });

    // The reader's hand on the near edge: up lifts, down lays it back.
    const reach = () => Math.max(120, canvas.clientHeight * 0.75);
    const end = () => {
      press = null;
      host.removeAttribute("data-lift-held");
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    const onUp = (e: PointerEvent) => {
      if (press && e.pointerId === press.id) end();
    };
    const onDown = (e: PointerEvent) => {
      if (!world || press || e.button !== 0) return;
      press = { id: e.pointerId, y: e.clientY, from: held ?? lift };
      host.setAttribute("data-lift-held", "");
      // A release anywhere ends the hold, on the figure or off it.
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    };
    const onMove = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return;
      // A release the page never heard of: the hand has let go.
      if (e.buttons === 0) {
        end();
        return;
      }
      held = liftForDrag(press.from, e.clientY - press.y, reach());
      wakeLift();
    };
    const onScroll = () => {
      // The page scrolled under a sheet the hand let go of: the scroll
      // takes it again.
      if (!press && held !== null) held = null;
    };
    const noDrag = (e: Event) => e.preventDefault();
    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    canvas.addEventListener("dragstart", noDrag);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      gone = true;
      end();
      seen.disconnect();
      sized.disconnect();
      painted?.disconnect();
      offTheme();
      offStore();
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("dragstart", noDrag);
      window.removeEventListener("scroll", onScroll);
      standDown();
    };
  }, [figure, motion]);

  React.useEffect(() => {
    const host = document.getElementById(figure);
    host?.toggleAttribute("data-lift-live", live);
  }, [figure, live]);

  return <canvas ref={canvasRef} aria-hidden className="eb-lift-canvas" />;
}
