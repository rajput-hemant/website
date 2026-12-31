"use client";

import * as React from "react";
import {
  currentLift,
  level,
  LIFT_STEP,
  LOOK_IN,
  onLift,
  setLift,
  turnPot,
} from "@/flavors/kiln/lib/look";
import { cn } from "@/flavors/kiln/lib/utils";

import { useSceneStore } from "@/lib/scene/store";
import { useMotionOn } from "@/components/semantic/use-root-data";

/** A key's turn of the pot: an eighth of a turn, as on the shelf. */
const TURN_STEP = Math.PI / 4;
/** Above this tilt the view is looking into the pot. */
const INSIDE = 0.05;

/** The live pot's tilt, radians above the catalogue's angle; 0 on the poster. */
function useLift() {
  return React.useSyncExternalStore(onLift, currentLift, () => 0);
}

/** True while the live pot is on the stage and can be handled. */
function useHandled() {
  const live = useSceneStore((s) => s.live);
  const motion = useMotionOn();
  return live && motion;
}

/**
 * "Look inside": tips the view up over the rim and holds it there, so a
 * finger, a key or a click sees into the pot without holding on; once the
 * view is tilted (by it, a drag or a key) it reads "Level it" and puts the
 * view back at the catalogue's angle. It is also the
 * stage's keyboard stop for handling the pot: Left and Right turn it an
 * eighth, Down looks further in, Up brings the eye down to the pot's own
 * height, Home levels it. Only while the live pot is on the stage; laid
 * over the stage, so its arrival moves nothing.
 */
export function LookInside({ className }: { className?: string }) {
  const handled = useHandled();
  const lift = useLift();
  const id = React.useId();
  if (!handled) return null;
  // Tilted either way, the button puts it level; level, it looks in. It
  // says what it will do, rather than being a toggle that changes its name.
  const tilted = Math.abs(lift) > INSIDE;

  const keys = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    switch (e.key) {
      case "ArrowLeft":
        turnPot(-TURN_STEP);
        break;
      case "ArrowRight":
        turnPot(TURN_STEP);
        break;
      case "ArrowDown":
        setLift(currentLift() + LIFT_STEP);
        break;
      case "ArrowUp":
        setLift(currentLift() - LIFT_STEP);
        break;
      case "Home":
        level();
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  return (
    <button
      type="button"
      data-print="hide"
      data-tilted={tilted ? "" : undefined}
      aria-describedby={`${id}-keys`}
      aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home"
      onClick={() => setLift(tilted ? 0 : LOOK_IN)}
      onKeyDown={keys}
      className={cn(
        "group press inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent select-none",
        className
      )}
    >
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        className="size-4 fill-none stroke-current stroke-[1.5]"
      >
        {/* A bowl seen from above the rim: its mouth and the well inside. */}
        <ellipse cx="8" cy="6" rx="6" ry="2.4" />
        <path d="M2 6c0 4.2 2.7 7 6 7s6-2.8 6-7" />
        <ellipse
          cx="8"
          cy="6.4"
          rx="3"
          ry="1"
          className="fill-current stroke-none opacity-0 transition-opacity group-data-tilted:opacity-60"
        />
      </svg>
      <span className="underline decoration-current/40 underline-offset-[0.3em] fine:group-hover:decoration-current">
        {tilted ? "Level it" : "Look inside"}
      </span>
      <span id={`${id}-keys`} className="sr-only">
        Arrow keys turn and tilt the pot.
      </span>
      {/* The keys, shown to a keyboard on a screen with a mouse. */}
      <span
        aria-hidden
        className="-ml-1 hidden text-xs text-soft fine:group-focus-visible:inline"
      >
        ← → turn, ↑ ↓ tilt
      </span>
    </button>
  );
}

/**
 * The line under the pot that names how to handle it: a mouse or pen turns
 * and tilts in one drag; a finger turns sideways and leaves the tilt to
 * "Look inside". Only while the live pot is on the stage; laid over the
 * shelf's front edge, so its arrival moves nothing. Read by eye only: the
 * button carries the same to a screen reader.
 */
export function HandleHint({ className }: { className?: string }) {
  const handled = useHandled();
  const lift = useLift();
  if (!handled) return null;
  const where =
    lift > INSIDE ? "looking in" : lift < -INSIDE ? "at eye level" : null;
  return (
    <p
      aria-hidden
      data-print="hide"
      data-stage-caption
      className={cn(
        "pointer-events-none text-center text-xs text-soft select-none",
        className
      )}
    >
      {/* One run of text: the hint is a flex box, which would part spans.
          The state hangs under it, so the sentence never moves sideways. */}
      <span className="relative">
        <span className="hidden fine:inline">
          Drag to turn it, down to look in, up for eye level
        </span>
        <span className="fine:hidden">Drag sideways to turn it</span>
        {where ? (
          <span className="absolute inset-x-0 top-full">{where}</span>
        ) : null}
      </span>
    </p>
  );
}
