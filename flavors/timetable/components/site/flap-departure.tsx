"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { platformFor } from "@/flavors/timetable/content";

import { motionOn } from "@/lib/scene/clock";
import { sceneStore } from "@/lib/scene/store";
import { backTypes, forwardTypes } from "@/lib/showcase/view-transition";

/** How long the indicator turns to the destination before the page changes. */
export const DEPARTURE_MS = 320;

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
 * turns the hanging indicator to the destination, then, a beat later, the
 * page changes (with the link's `data-transition` direction). Only while
 * the indicator is live, in view and motion is on; otherwise links behave
 * exactly as before.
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
    const click = (event: MouseEvent) => {
      const link = departingLink(event);
      if (!link) return;
      const { live, visible, paused } = sceneStore.getState();
      if (!live || !visible || paused > 0 || !motionOn()) return;
      const label =
        link.dataset.sceneLabel ??
        link.closest<HTMLElement>("[data-scene-label]")?.dataset.sceneLabel;
      const board = departureBoard(label, link.pathname);
      if (!board) return;
      event.preventDefault();
      sceneStore.setState({ hovered: null, board });
      window.clearTimeout(timer);
      const href = `${link.pathname}${link.search}${link.hash}`;
      const direction = link.dataset.transition;
      timer = window.setTimeout(() => push(href, direction), DEPARTURE_MS);
    };
    document.addEventListener("click", click);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("click", click);
    };
  }, []);

  return null;
}
