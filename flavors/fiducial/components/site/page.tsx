import * as React from "react";
import { cn } from "@/flavors/fiducial/lib/utils";

import { NAV_BACK, NAV_FORWARD } from "@/lib/showcase/view-transition";

/*
 * How a page arrives: pulled on by the advance lever or opened deeper (an
 * event off the table), the film runs on; coming back, it runs back; any
 * other client navigation settles the next frame in. The first paint never
 * animates, and with motion off every one of these is a short fade (CSS).
 */
const ENTER = {
  [NAV_FORWARD]: "fd-advance-in",
  [NAV_BACK]: "fd-rewind-in",
  default: "fd-page-in",
};

const EXIT = {
  [NAV_FORWARD]: "fd-advance-out",
  [NAV_BACK]: "fd-rewind-out",
  default: "fd-page-out",
};

/** Every page.tsx wraps its content in this. */
export function Page({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <React.ViewTransition enter={ENTER} exit={EXIT} default="none">
      <main id="main" tabIndex={-1} className={cn("outline-none", className)}>
        {children}
      </main>
    </React.ViewTransition>
  );
}
