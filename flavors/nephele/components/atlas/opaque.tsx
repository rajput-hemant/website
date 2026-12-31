"use client";

import * as React from "react";

import { afterIdle } from "./after-idle";

const subscribe = () => () => {};
/** True while React hydrates the server's markup, false for a fresh mount. */
const useHydrating = () =>
  React.useSyncExternalStore(
    subscribe,
    () => false,
    () => true
  );

type Box = "div" | "span" | "g";

/**
 * A drawing whose code is in no route's first load, drawn into the page by
 * the server at once and reaching the browser once.
 *
 * - On the server `server` is the drawing itself (its module loaded by a
 *   top-level await in a branch the browser build drops), so it is drawn
 *   inline like any server markup: no Suspense boundary, so nothing is
 *   streamed after the shell or revealed after the first paint.
 * - In the browser a drawing that came with the page hydrates as opaque
 *   markup (`dangerouslySetInnerHTML`, which React leaves as the server
 *   wrote it): hydration needs none of its code, and the page's RSC payload
 *   carries its props, not every drop and path a second time.
 * - A drawing first made in the browser (a client navigation) loads its
 *   code by `React.lazy`, warmed after idle.
 *
 * `box` is the element it is held in: a `div` or `span` (no box of its own,
 * `display: contents`) in a page, a `g` inside an SVG.
 */
export function opaque<P extends object>(
  server: React.ComponentType<P> | null,
  load: () => Promise<React.ComponentType<P>>,
  box: Box
) {
  const Lazy = React.lazy(() => load().then((C) => ({ default: C })));
  let warmed = false;
  const hold = box === "g" ? undefined : "contents";

  function Opaque(props: P) {
    const hydrating = useHydrating();
    // Decided once: a drawing that came with the page stays the server's.
    const [kept] = React.useState(hydrating);
    React.useEffect(() => {
      if (warmed) return;
      warmed = true;
      void afterIdle(4000).then(load);
    }, []);
    // createElement, not an aliased JSX tag: the React Compiler inlines a
    // lower-case alias into the tag, which then reads as an unknown element.
    if (server) {
      return React.createElement(
        box,
        { className: hold },
        React.createElement(server, props)
      );
    }
    if (kept) {
      return React.createElement(box, {
        className: hold,
        suppressHydrationWarning: true,
        dangerouslySetInnerHTML: { __html: "" },
      });
    }
    return React.createElement(
      box,
      { className: hold },
      <React.Suspense fallback={null}>
        {React.createElement(Lazy, props)}
      </React.Suspense>
    );
  }
  return Opaque;
}
