"use client";

import * as React from "react";
import { fitTextPaths } from "@/flavors/calibre/lib/fit-text";

/**
 * Measures the caseback's engraved lines and fits each to its ring, once
 * on mount and again when the fonts arrive (they change every width). The
 * server's lines are an estimate; this makes them exact. On an empty
 * book its sample line focuses the order form. Renders nothing.
 */
export function CasebackFit() {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const root = ref.current?.closest("figure");
    if (!root) return;
    let live = true;
    fitTextPaths(root);
    // The empty book's sample line opens the order form and puts the
    // caret in it.
    const sample = root.querySelector("[data-focus-composer]");
    const write = (e: Event) => {
      const field =
        document.querySelector<HTMLTextAreaElement>("#start textarea");
      if (!field) return;
      e.preventDefault();
      field.scrollIntoView({ block: "center" });
      field.focus({ preventScroll: true });
    };
    sample?.addEventListener("click", write);
    void document.fonts.ready.then(() => {
      if (live) fitTextPaths(root);
    });
    return () => {
      live = false;
      sample?.removeEventListener("click", write);
    };
  }, []);
  return <span ref={ref} hidden />;
}
