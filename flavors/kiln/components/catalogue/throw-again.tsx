"use client";

import * as React from "react";
import {
  isStanding,
  letGo,
  onStanding,
  rethrow,
} from "@/flavors/kiln/lib/rethrow";
import { cn } from "@/flavors/kiln/lib/utils";

import { useSceneStore } from "@/lib/scene/store";
import { detectTier } from "@/lib/scene/tier";
import { useMotionOn, useRootData } from "@/components/semantic/use-root-data";

const never = () => () => {};

/**
 * Whether a live pot can still arrive: on the server and through hydration
 * it is assumed to (the hint's width is held); after, a browser without
 * WebGL 2, a "3D off" setting or a scene that stepped down to the poster
 * says it will not, and the held width goes.
 */
function useLiveComing() {
  const probed = React.useSyncExternalStore(
    never,
    () => detectTier() > 0,
    () => true
  );
  const maxTier = useSceneStore((s) => s.maxTier);
  // Read here too so a change of the setting renders the button again.
  const scene = useRootData("scene", "auto");
  return scene !== "off" && probed && maxTier > 0;
}

/** A release sooner than this after the press is a tap: the throw runs through. */
const TAP_MS = 300;

/**
 * Throws the pot on the stage again, from the lump. With a mouse or pen a
 * press is a hand on the clay: the wall rises while it is held and stands
 * where it is let go, and pressing again carries on; a tap, a touch or a
 * key throws it whole. On the poster (no live pot, motion off, a slow
 * device) it stays, and draws the plate up from the foot again.
 */
export function ThrowAgain({ className }: { className?: string }) {
  const live = useSceneStore((s) => s.live);
  const motion = useMotionOn();
  const coming = useLiveComing();
  const press = React.useRef(-1);
  // A throw left standing, unfired: the button finishes it.
  const standing = React.useSyncExternalStore(
    onStanding,
    isStanding,
    () => false
  );

  const hold = (e: React.PointerEvent) => {
    if (!live || !motion || e.pointerType === "touch" || e.button !== 0) {
      return;
    }
    press.current = e.timeStamp;
    rethrow(true);
    const up = (u: PointerEvent) => {
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      letGo(u.type === "pointerup" && u.timeStamp - press.current < TAP_MS);
      // After the click this release makes (if any), which it swallows.
      setTimeout(() => (press.current = -1));
    };
    // On the window, so a press released off the button still lets go.
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
  };

  const click = (e: React.MouseEvent<HTMLButtonElement>) => {
    // The press already threw it.
    if (press.current >= 0) {
      press.current = -1;
      return;
    }
    if (live && motion) {
      if (standing) letGo(true);
      else rethrow();
      return;
    }
    const poster = e.currentTarget.ownerDocument.querySelector(
      "[data-scene-poster]"
    );
    poster?.animate(
      motion
        ? { clipPath: ["inset(100% 0 0 0)", "inset(0)"] }
        : { opacity: [0, 1] },
      { duration: motion ? 1400 : 300, easing: "cubic-bezier(.3,.7,.2,1)" }
    );
  };

  return (
    <button
      type="button"
      data-voice="wheel"
      data-print="hide"
      onPointerDown={hold}
      onClick={click}
      onDragStart={(e) => e.preventDefault()}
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
        <path d="M13 8a5 5 0 1 1-1.6-3.7" />
        <path d="M13 2.5v2.6h-2.6" />
      </svg>
      <span className="underline decoration-current/40 underline-offset-[0.3em] fine:group-hover:decoration-current">
        {standing && live && motion ? "Finish the throw" : "Throw it again"}
      </span>
      {/*
        A mouse's hint only: a finger's press is a tap. It holds its width
        before the live pot arrives, so the button does not move when it does;
        where no live pot can come, it is not held at all.
      */}
      {live || coming ? (
        <span
          aria-hidden
          className={cn(
            "-ml-2 hidden text-soft motion:fine:inline",
            !(live && motion) && "invisible"
          )}
        >
          {standing && live && motion
            ? ", or hold to raise it"
            : ", or hold it"}
        </span>
      ) : null}
    </button>
  );
}
