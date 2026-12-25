"use client";

import * as React from "react";

/**
 * Publishes the layout width as `--page-w` for the plate that steps outside:
 * `100vw` counts the scrollbar's gutter, so a sky sized by it sits off the
 * window by half of it.
 */
export function PageWidth() {
  React.useEffect(() => {
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      root.style.setProperty("--page-w", `${document.body.clientWidth}px`);
    });
    observer.observe(document.body);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--page-w");
    };
  }, []);
  return null;
}
