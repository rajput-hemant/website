import type * as React from "react";

/** Inline custom properties for a `style` prop, typed without a cast: `{ "--i": 3 }`. */
export type CssVars = React.CSSProperties &
  Record<`--${string}`, string | number>;
