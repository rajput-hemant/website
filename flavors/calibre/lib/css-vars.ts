import type * as React from "react";

/** Inline custom properties, typed without a cast: `{ "--dial": 3 }`. */
export type CssVars = React.CSSProperties &
  Record<`--${string}`, string | number>;

/** A style object of custom properties. */
export const cssVars = (
  vars: Record<`--${string}`, string | number>
): CssVars => vars;
