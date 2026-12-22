"use client";

import * as React from "react";
import { bindRack } from "@/flavors/lens/components/rack/rack-layer";
import { bindRail } from "@/flavors/lens/components/rail/rail-layer";

import { usePublicPathname } from "@/lib/public-pathname";

/**
 * The bench's hands, bound after idle and again on every page: rack focus
 * follows the keyboard, elements slide into the beam by hand. Every one of
 * them only helps a page that already works on its own.
 */
export function OpticsLayer() {
  const pathname = usePublicPathname();
  React.useEffect(() => {
    const unbind = [bindRack(document), bindRail(document)];
    return () => unbind.forEach((off) => off());
  }, [pathname]);
  return null;
}
