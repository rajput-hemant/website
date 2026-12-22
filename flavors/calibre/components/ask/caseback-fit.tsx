"use client";

import * as React from "react";
import { fitTextPaths } from "@/flavors/calibre/lib/fit-text";

/**
 * Measures the caseback's engraved lines and fits each to its ring, once
 * on mount and again when the fonts arrive (they change every width). The
 * server's lines are an estimate; this makes them exact. Renders nothing.
 */
export function CasebackFit() {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const root = ref.current?.closest("figure");
    if (!root) return;
    let live = true;
    fitTextPaths(root);
    void document.fonts.ready.then(() => {
      if (live) fitTextPaths(root);
    });
    return () => {
      live = false;
    };
  }, []);
  return <span ref={ref} hidden />;
}
