"use client";

import * as React from "react";
import {
  DrawnBlock,
  DrawnBob,
  DrawnBobShadow,
  DrawnBracket,
} from "@/flavors/ringdown/components/particulars/pendulum-drawn";
import { LazySceneLoader } from "@/flavors/ringdown/components/scene/lazy-scene-loader";
import { SoundKey } from "@/flavors/ringdown/components/sound/sound-key";
import { struckGroup } from "@/flavors/ringdown/lib/harmonograph/cabinet";
import {
  bobAt,
  drawnBobNow,
  lengthText,
  notchLength,
  onDrawnBob,
  period,
  periodText,
  setLean,
  setTuning,
  SWING_PEAKS,
} from "@/flavors/ringdown/lib/harmonograph/pendulum";
import { beatPendulum, stopBeats } from "@/flavors/ringdown/lib/sound/ring";
import { cn, cssVars } from "@/flavors/ringdown/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";
import { useMotionOn } from "@/components/semantic/use-root-data";

type Notch = { id: string; title: string; count: number };

/** The cabinet is read once per page: nothing to subscribe to. */
const noChange = () => () => {};

/**
 * A pendulum the reader retunes: the brass bob slides along a steel rod
 * and stops at a notch, one notch for each group of skills. Setting it
 * lights that group in the particulars beside it, and the pendulum swings
 * a few times at the period its new length gives, then comes to rest. The
 * bob's place belongs to a native range input (up and down arrows move it
 * a notch); dragging the bob moves it with a mouse. A finger slides it up
 * and down the rod, as it hangs: the bob alone holds the finger
 * (touch-action: none on its grip), so the page scrolls everywhere else.
 */
export function TuningPendulum({
  notches,
  className,
}: {
  notches: readonly Notch[];
  className?: string;
}) {
  const n = notches.length;
  const top = Math.max(0, n - 1);
  // One cabinet: a fork struck on the resume this session hangs the bob at
  // its group's notch when the page opens (read after hydration; the
  // server and the first paint hang it at the first notch), until the
  // reader sets it here.
  const struck = React.useSyncExternalStore(noChange, struckGroup, () => null);
  const [chosen, setNotch] = React.useState<number | null>(null);
  const struckAt = struck ? notches.findIndex((g) => g.id === struck) : -1;
  const notch = chosen ?? Math.max(0, struckAt);
  const notchRef = React.useRef(notch);
  React.useLayoutEffect(() => {
    notchRef.current = notch;
  }, [notch]);
  const [swing, setSwing] = React.useState(0);
  const [held, setHeld] = React.useState(false);
  const motion = useMotionOn();
  const frameRef = React.useRef<HTMLDivElement>(null);
  const swingRef = React.useRef<HTMLDivElement>(null);
  const { surfaceRef, inputProps, dragging } = useDragValue({
    min: 0,
    max: top,
    step: 1,
    // Up raises the bob: the range's top is the rod's first notch.
    value: top - notch,
    onChange: (v) => {
      setNotch(top - v);
      setSwing((s) => s + 1);
    },
    axis: "y",
    span: 320,
  });
  const length = notchLength(notch, n);
  const seconds = period(length);
  const current = notches[notch];

  // The live pendulum reads the setting; the page clears it when it goes.
  const bob = bobAt(length);
  const holding = held || dragging;
  React.useEffect(() => {
    setTuning({ bob, period: seconds, swing, held: holding });
  }, [bob, seconds, swing, holding]);
  React.useEffect(() => () => setTuning(null), []);

  // With sound on, the escapement ticks through each retuning's swing, at
  // its period; a hand on the bob stops it, as it stops the swing.
  const beaten = React.useRef(0);
  React.useEffect(() => {
    if (holding) {
      beaten.current = swing;
      stopBeats();
      return;
    }
    if (swing === beaten.current || !motion) return;
    beaten.current = swing;
    beatPendulum(seconds, SWING_PEAKS);
  }, [swing, holding, motion, seconds]);
  React.useEffect(() => stopBeats, []);

  // Live, the scene draws the bob seen a little from above and the right;
  // the page's own bob (the grip and the focus ring) follows where it is
  // drawn, written straight to the swing's style on the frames the scene
  // draws (no render), and read only while the scene is live (styles.css).
  React.useEffect(() => {
    const el = swingRef.current;
    if (!el) return;
    const put = (bob: { x: number; y: number; lean: number }) => {
      el.style.setProperty("--drawn-x", `${bob.x.toFixed(2)}px`);
      el.style.setProperty("--drawn-y", `${bob.y.toFixed(2)}px`);
      el.style.setProperty("--drawn-lean", `${bob.lean.toFixed(3)}deg`);
    };
    const now = drawnBobNow();
    if (now) put(now);
    return onDrawnBob(put);
  }, []);

  // A mouse or pen across the stage turns the live scene's view a little
  // after it (the bracket and the shadow shift against the rod); a finger
  // does not, and leaving puts it square again.
  React.useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = frame.getBoundingClientRect();
      setLean(((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1);
    };
    const leave = () => setLean(0);
    frame.addEventListener("pointermove", move, { passive: true });
    frame.addEventListener("pointerleave", leave, { passive: true });
    return () => {
      frame.removeEventListener("pointermove", move);
      frame.removeEventListener("pointerleave", leave);
      setLean(0);
    };
  }, []);

  // The group the bob is set at is lit in the particulars.
  React.useEffect(() => {
    for (const el of document.querySelectorAll<HTMLElement>("[data-group]")) {
      el.toggleAttribute("data-tuned", el.dataset.group === current?.id);
    }
  }, [current?.id]);

  // A notch in the particulars, chosen there, retunes the pendulum too.
  React.useEffect(() => {
    const pick = (e: Event) => {
      const t =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>("[data-tune]")
          : null;
      if (!t) return;
      const i = notches.findIndex((g) => g.id === t.dataset.tune);
      if (i < 0) return;
      setNotch(i);
      setSwing((s) => s + 1);
    };
    document.addEventListener("click", pick);
    return () => document.removeEventListener("click", pick);
  }, [notches]);

  // A finger on the bob's grip slides it along the rod to the notch
  // nearest the finger. The swing's capture listener keeps touches away
  // from the mouse drag (which reads a finger sideways).
  React.useEffect(() => {
    const swingEl = swingRef.current;
    const frame = frameRef.current;
    if (!swingEl || !frame || n === 0) return;
    let id = -1;
    let moved = false;
    const nearest = (clientY: number) => {
      const r = frame.getBoundingClientRect();
      // The rod hangs from 2rem below the frame's top to its foot.
      const top = r.top + 32;
      const f = (clientY - top) / Math.max(1, r.bottom - top);
      let best = 0;
      let gap = Infinity;
      for (let i = 0; i < n; i++) {
        const d = Math.abs(bobAt(notchLength(i, n)) - f);
        if (d < gap) {
          gap = d;
          best = i;
        }
      }
      return best;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const i = nearest(e.clientY);
      if (notchRef.current !== i) moved = true;
      setNotch(i);
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      setHeld(false);
      if (moved) setSwing((s) => s + 1);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      const grip =
        e.target instanceof Element ? e.target.closest("[data-grip]") : null;
      if (!grip || id !== -1) return;
      e.stopPropagation();
      id = e.pointerId;
      moved = false;
      setHeld(true);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    };
    swingEl.addEventListener("pointerdown", down, true);
    return () => {
      swingEl.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, [n]);

  if (n === 0) return null;
  const id = `tune-${notches[0]?.id ?? "rod"}`;
  return (
    <figure
      className={cn("rd-tuning", className)}
      style={cssVars({
        "--bob": `${(bob * 100).toFixed(2)}%`,
        "--period": `${seconds.toFixed(3)}s`,
      })}
    >
      <div
        ref={frameRef}
        className="rd-tuning-frame"
        aria-hidden
        data-scene-slot
        data-scene-route="about"
      >
        <div data-scene-poster className="absolute inset-0">
          <DrawnBracket />
        </div>
        <LazySceneLoader route="about" />
        <span className="rd-tuning-scale">
          {notches.map((g, i) => (
            <span
              key={g.id}
              className="rd-tuning-notch"
              data-at={i === notch ? "" : undefined}
              style={cssVars({
                "--y": `${(bobAt(notchLength(i, n)) * 100).toFixed(2)}%`,
              })}
            >
              {g.title}
            </span>
          ))}
        </span>
        <div
          ref={swingRef}
          className="rd-tuning-swing"
          data-held={held || dragging ? "" : undefined}
          data-swing={
            motion && swing > 0 && !dragging && !held
              ? swing % 2
                ? "a"
                : "b"
              : undefined
          }
        >
          <span className="rd-tuning-shade">
            <DrawnBobShadow />
          </span>
          <span className="rd-tuning-rod" />
          <DrawnBlock />
          <span ref={surfaceRef} className="rd-tuning-bob">
            <DrawnBob />
            <span className="rd-tuning-grip" data-grip="" />
          </span>
        </div>
      </div>
      <figcaption className="rd-tuning-caption">
        <label htmlFor={id} className="label">
          Fig. 4. The bob, set at {current?.title}
        </label>
        <SoundKey />
        <input
          id={id}
          {...inputProps}
          type="range"
          aria-valuetext={`${current?.title ?? ""}: length ${lengthText(length)}, period ${periodText(seconds)}`}
          data-voice="tap"
          className="rd-dial-input"
        />
        <span className="rd-tuning-read figures" aria-live="polite">
          <span>
            <abbr title="Working length" className="no-underline">
              L
            </abbr>{" "}
            {lengthText(length)}
          </span>
          <span>
            <abbr title="Period of one swing" className="no-underline">
              T
            </abbr>{" "}
            {periodText(seconds)}
          </span>
        </span>
        <span className="text-sm text-soft">
          Slide the bob up or down the rod to a notch to tune the pendulum to a
          group of skills.
        </span>
      </figcaption>
    </figure>
  );
}
