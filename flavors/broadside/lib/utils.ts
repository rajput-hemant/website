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

export type CssVars = React.CSSProperties & { [name: `--${string}`]: string };

/** Custom properties for a `style` prop, typed without a cast. */
export const cssVars = (vars: { [name: `--${string}`]: string }): CssVars =>
  vars;

/**
 * The letter count display type is fitted to (`--chars`): the longest word
 * of `text`, never below `min`, so a short title still gets a sane size.
 * `scale` weighs a narrower face (the serif italic runs about 0.72 of the
 * display face's width), so mixed lines are fitted to their widest.
 */
export function fitChars(text: string, min = 4, scale = 1): number {
  const longest = Math.max(0, ...text.split(/\s+/).map((word) => word.length));
  return Math.max(min, Math.round(longest * scale));
}

/** A sheet number, two digits. Here rather than in plates.ts so client code never pulls zod in for it. */
export const pad2 = (n: number) => String(n).padStart(2, "0");
