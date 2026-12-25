"use client";

import * as React from "react";
import Link from "next/link";
import { carryPoster } from "@/flavors/broadside/components/run/carry";

/**
 * A link to a sheet that carries the plate drawn inside it (its
 * `[data-carry-from]` box) into that sheet, as the cover's fan and the
 * index's lines do: a copy is laid where the plate is and the sheet's
 * landing flies it to its title panel.
 */
export function CarryLink({
  children,
  ...props
}: Omit<React.ComponentProps<typeof Link>, "onClick">) {
  return (
    <Link
      {...props}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
          return;
        const from = e.currentTarget.querySelector("[data-carry-from]");
        carryPoster(
          from?.firstElementChild ?? null,
          from?.getBoundingClientRect() ?? null
        );
      }}
    >
      {children}
    </Link>
  );
}
