import type * as React from "react";
import type { ClassValue } from "cn";
import { createCn } from "cn/engine";

import tables from "./cn-tables";

/**
 * tailwind-merge with this edition's type scale (./cn-config.ts), compiled
 * ahead of time by `bun run cn:tables` so the browser skips cn's runtime
 * config compiler.
 */
const merge = createCn(tables);

export function cn(...inputs: ClassValue[]) {
  return merge(...inputs);
}

/** An inline style carrying CSS custom properties. */
export type CssVars = React.CSSProperties & { [name: `--${string}`]: string };
