"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { platformFor } from "@/flavors/timetable/content";

import { motionOn } from "@/lib/scene/clock";
import { sceneStore } from "@/lib/scene/store";
import { backTypes, forwardTypes } from "@/lib/showcase/view-transition";

/** How long the indicator turns to the destination before the page changes. */
export const DEPARTURE_MS = 160;
/** A click this soon after the last departure goes straight through. */
export const QUICK_MS = 1500;

/**
 * Whether a click waits for the flap: not while one departure is still
 * pending (a second click goes at once), and not for a reader moving
 * quickly, within {@link QUICK_MS} of the last departure.
 */
export function holdsForFlap(now: number, last: number, pending: boolean) {
  return !pending && now - last >= QUICK_MS;
}

/**
 * What the indicator reads as a link departs: the link's own scene label
 * (a station, a row), else the destination platform's board, else nothing
 * (the page changes without the flap).
 */
export function departureBoard(
  label: string | null | undefined,
  pathname: string
): string | null {
  if (label) return label;
  const platform = platformFor(pathname);
  return platform ? platform.board.join("|") : null;
}

/** The link a plain left click is following inside the site, if any. */
function departingLink(event: MouseEvent): HTMLAnchorElement | null {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    !(event.target instanceof Element)
  )
    return null;
  const link = event.target.closest("a[href]");
  if (!(link instanceof HTMLAnchorElement)) return null;
  if (
    (link.target && link.target !== "_self") ||
    link.hasAttribute("download") ||
    link.origin !== location.origin ||
    link.dataset.noDeparture !== undefined
  )
    return null;
  // A jump within the page is not a departure.
  if (link.pathname === location.pathname) return null;
  return link;
}

/**
 * The indicator as the page transition: a click on a link inside the site
 * turns the hanging indicator to the destination, then, a beat later
 * ({@link DEPARTURE_MS}), the page changes (with the link's
 * `data-transition` direction). Only while the indicator is live, in view
 * and motion is on, and not for quick repeat navigation; otherwise links
 * behave exactly as before.
 */
export function FlapDeparture() {
  const router = useRouter();
  const push = React.useEffectEvent(
    (href: string, direction: string | undefined) => {
      const transitionTypes =
        direction === "back"
          ? backTypes()
          : direction === "forward"
            ? forwardTypes()
            : undefined;
      router.push(href, transitionTypes ? { transitionTypes } : undefined);
    }
  );

  React.useEffect(() => {
    let timer = 0;
    let last = -Infinity;
    const click = (event: MouseEvent) => {
      const link = departingLink(event);
      if (!link) return;
      const { live, visible, paused } = sceneStore.getState();
      if (!live || !visible || paused > 0 || !motionOn()) return;
      const now = performance.now();
      const pending = timer !== 0;
      if (!holdsForFlap(now, last, pending)) {
        // Let the link go; a pending departure is dropped for this one.
        window.clearTimeout(timer);
        timer = 0;
        last = now;
        return;
      }
      const label =
        link.dataset.sceneLabel ??
        link.closest<HTMLElement>("[data-scene-label]")?.dataset.sceneLabel;
      const board = departureBoard(label, link.pathname);
      if (!board) return;
      event.preventDefault();
      sceneStore.setState({ hovered: null, board });
      last = now;
      const href = `${link.pathname}${link.search}${link.hash}`;
      const direction = link.dataset.transition;
      timer = window.setTimeout(() => {
        timer = 0;
        push(href, direction);
      }, DEPARTURE_MS);
    };
    document.addEventListener("click", click);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("click", click);
    };
  }, []);

  return null;
}
