import * as React from "react";
import { cn } from "@/flavors/raking/lib/utils";

import { Sway } from "./sway";

/**
 * A hanging scroll (kakejiku): a cord from a hook, a top rod, a silk
 * mount with its two narrow strips (ichimonji) above and below the work,
 * the paper itself, and a weighted roller with end knobs at the foot. Tall
 * and narrow, as a scroll for an alcove is; `wide` mounts a sheet that
 * needs the room (the resume). It unrolls once as it comes into view and
 * sways a little in a draught from the pointer, then hangs still; with
 * motion off it simply hangs. Everything but the paper is decoration and
 * stays off print.
 */
export function HangingScroll({
  children,
  wide = false,
  className,
  paperClassName,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  wide?: boolean;
  paperClassName?: string;
}) {
  return (
    <Sway className={cn("rl-kj", wide && "rl-kj-wide", className)} {...props}>
      <span aria-hidden data-print="hide" className="rl-kj-cord" />
      <span aria-hidden data-print="hide" className="rl-kj-rod" />
      <div className="rl-kj-mount">
        <span aria-hidden data-print="hide" className="rl-kj-strip" />
        <div className={cn("rl-kj-paper", paperClassName)}>{children}</div>
        <span aria-hidden data-print="hide" className="rl-kj-strip" />
      </div>
      <span aria-hidden data-print="hide" className="rl-kj-roller-track">
        <span className="rl-kj-roller" />
      </span>
    </Sway>
  );
}
