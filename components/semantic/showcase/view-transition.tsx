"use client";

import * as React from "react";

import { directionalClasses } from "@/lib/showcase/view-transition";
import { usePrefersReducedMotion } from "@/components/semantic/use-media-query";
import { useMotionOn } from "@/components/semantic/use-root-data";

/**
 * Whether index to detail transitions may animate: the edition's motion
 * switch (`data-motion` on `<html>`) is on and the OS allows motion. Browsers
 * without the View Transitions API simply swap pages, with no extra check.
 */
export function useViewTransitionsAllowed(): boolean {
  const motionOn = useMotionOn();
  const reduced = usePrefersReducedMotion();
  return motionOn && !reduced;
}

export type SharedTransitionProps = {
  /** The same name on both pages; build it with `transitionName()`. */
  name: string;
  /**
   * The edition's `view-transition-class` for the morph (target it with
   * `::view-transition-group(.<class>)`). `auto`, the browser's morph, by default.
   */
  share?: string | undefined;
  /** Exactly one element that is a single box. */
  children: React.ReactNode;
};

/**
 * Morphs its child into the element with the same `name` on the next page,
 * so a project on the index visibly becomes the detail page's hero. It
 * animates only during a transition (a Next navigation), never on its own
 * (`default="none"`), and not at all with reduced motion or the motion
 * switch off.
 */
export function SharedTransition({
  name,
  share = "auto",
  children,
}: SharedTransitionProps) {
  const allowed = useViewTransitionsAllowed();
  return (
    <React.ViewTransition
      name={name}
      share={allowed ? share : "none"}
      default="none"
    >
      {children}
    </React.ViewTransition>
  );
}

export type DirectionalTransitionProps = {
  /** The edition's classes for `nav-forward` and `nav-back` navigations. */
  forward: string;
  back: string;
  children: React.ReactNode;
};

/**
 * A page's content wrapper for directional motion: Links tagged with
 * `forwardTypes()` or `backTypes()` play the edition's classes, every other
 * transition plays nothing. Put it in each participating `page.tsx` (not a
 * layout, where enter and exit never fire).
 */
export function DirectionalTransition({
  forward,
  back,
  children,
}: DirectionalTransitionProps) {
  const classes = directionalClasses(useViewTransitionsAllowed(), {
    forward,
    back,
  });
  return (
    <React.ViewTransition enter={classes} exit={classes} default="none">
      {children}
    </React.ViewTransition>
  );
}
