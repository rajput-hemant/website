"use client";

import * as React from "react";

import { usePublicPathname } from "@/lib/public-pathname";

type Bind = (el: HTMLElement) => () => void;

/**
 * The edition's page behaviours, each bound to markup the server already
 * rendered in full, so none of their code is in a route's first load and
 * nothing shifts when they arrive: the page reads and works before them,
 * and they add the climb, the tissue, the leaves and the rest after idle.
 */
const BINDERS: readonly { selector: string; load: () => Promise<Bind> }[] = [
  {
    selector: "[data-ascent]",
    load: () => import("../ascent/bind-ascent").then((m) => m.bindAscent),
  },
  {
    selector: "[data-tissue]",
    load: () => import("../spread/bind-tissue").then((m) => m.bindTissue),
  },
  {
    selector: "[data-leaves]",
    load: () => import("../spread/bind-leaves").then((m) => m.bindLeaves),
  },
  {
    selector: "[data-register]",
    load: () => import("../station/bind-register").then((m) => m.bindRegister),
  },
  {
    selector: "[data-wheel]",
    load: () => import("../wheel/bind-wheel").then((m) => m.bindWheel),
  },
  {
    selector: "[data-barograph]",
    load: () =>
      import("../barograph/bind-barograph").then((m) => m.bindBarograph),
  },
  {
    selector: "[data-cyan]",
    load: () =>
      import("../cyanotype/bind-cyanotype").then((m) => m.bindCyanotype),
  },
  {
    selector: "[data-sunshine]",
    load: () => import("../sunshine/bind-sunshine").then((m) => m.bindSunshine),
  },
  {
    selector: "[data-chamber]",
    load: () => import("../chamber/bind-chamber").then((m) => m.bindChamber),
  },
  {
    selector: "[data-pibal]",
    load: () => import("../pibal/bind-pibal").then((m) => m.bindPibal),
  },
  {
    // The station's hour, for the instruments: only where one is.
    selector: "html:has([data-hour-note])",
    load: () => import("./bind-hour").then((m) => m.bindHour),
  },
  {
    selector: "[data-notes]",
    load: () => import("../notes/bind-notes").then((m) => m.bindNotes),
  },
];

/** Binds every behaviour whose markup is on the page, again on each navigation. */
export function ShowcaseBinders() {
  const pathname = usePublicPathname();
  React.useEffect(() => {
    let alive = true;
    const offs: (() => void)[] = [];
    const frame = requestAnimationFrame(() => {
      for (const binder of BINDERS) {
        const els = [
          ...document.querySelectorAll<HTMLElement>(binder.selector),
        ];
        if (els.length === 0) continue;
        void binder.load().then((bind) => {
          if (!alive) return;
          for (const el of els) {
            if (!el.isConnected) continue;
            const off = bind(el);
            // Marks the markup as live, for the tests and for styles that wait on it.
            el.setAttribute("data-bound", "");
            offs.push(() => {
              off();
              el.removeAttribute("data-bound");
            });
          }
        });
      }
    });
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      for (const off of offs) off();
    };
  }, [pathname]);
  return null;
}
