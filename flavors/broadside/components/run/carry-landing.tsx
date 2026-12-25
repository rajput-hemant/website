"use client";

import * as React from "react";
import { landCarry } from "@/flavors/broadside/components/run/carry";

/**
 * Where a carried plate lands: rendered by the sheet, it takes the carry
 * in a layout effect, inside the page change's commit, so the new page is
 * captured with the title panel named for the plate and the copy gone.
 */
export function CarryLanding() {
  React.useLayoutEffect(() => {
    landCarry();
  }, []);
  return null;
}
