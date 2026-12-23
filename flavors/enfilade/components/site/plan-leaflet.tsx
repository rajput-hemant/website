"use client";

import * as React from "react";
import { roomOf } from "@/flavors/enfilade/lib/floor-plan";
import { cn } from "@/flavors/enfilade/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

import { FloorPlanGrid } from "./floor-plan";

/**
 * The visitor's leaflet: a folded floor plan kept in the header, beside the
 * search, so it never stands over the wall text. Opened, it unfolds in
 * three leaves under the header to the plan of the whole show, every room a
 * link and a dot where you stand. It is a disclosure, not a dialog: the page
 * stays live behind it, Escape or a click elsewhere folds it, and the
 * header's nav remains the landmark every page can be reached from.
 */
export function PlanLeaflet() {
  const pathname = usePublicPathname();
  const [open, setOpen] = React.useState(false);
  const root = React.useRef<HTMLDivElement>(null);
  const button = React.useRef<HTMLButtonElement>(null);
  const id = React.useId();
  const here = roomOf(pathname);

  // A new page folds the leaflet away.
  const [seen, setSeen] = React.useState(pathname);
  if (seen !== pathname) {
    setSeen(pathname);
    setOpen(false);
  }

  React.useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const down = (e: PointerEvent) => {
      if (e.target instanceof Node && !root.current?.contains(e.target))
        setOpen(false);
    };
    addEventListener("keydown", key);
    addEventListener("pointerdown", down);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("pointerdown", down);
    };
  }, [open]);

  return (
    <div
      ref={root}
      data-print="hide"
      data-open={open ? "" : undefined}
      className="leaflet"
    >
      <nav
        id={id}
        aria-label="Floor plan"
        hidden={!open}
        className="leaflet-sheet absolute top-[calc(100%+0.5rem)] right-gutter z-30 w-[min(34rem,calc(100vw_-_2_*_var(--spacing-gutter)))]"
      >
        <div className="leaflet-leaf leaflet-leaf-1" aria-hidden />
        <div className="leaflet-leaf leaflet-leaf-2" aria-hidden />
        <div className="leaflet-face relative bg-raise p-4 shadow-lift ring-1 ring-line sm:p-5">
          <p className="flex items-baseline justify-between gap-3 smallcaps">
            <span className="text-ink">Floor plan</span>
            <span>
              {here ? (
                <>
                  You are in{" "}
                  <span className="text-patina">
                    {here.numeral ? `${here.numeral} ` : ""}
                    {here.name}
                  </span>
                </>
              ) : (
                "Off the plan"
              )}
            </span>
          </p>
          <FloorPlanGrid current={here?.href ?? null} className="mt-3" />
          <p className="mt-3 text-[0.8125rem] text-soft">
            The galleries open one into the next along the axis; the rooms below
            open off the foyer and the corridor.
          </p>
        </div>
      </nav>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "flex min-h-11 min-w-11 items-center justify-center gap-2 px-2 smallcaps text-ink transition-colors duration-(--duration-ui) fine:hover:text-patina",
          open && "text-patina!"
        )}
      >
        <svg aria-hidden viewBox="0 0 20 14" className="h-3.5 w-5">
          <path
            d="M1 1h18v12H1zM6 1v7M10 1v7M14 1v7M1 8h18"
            className="fill-none stroke-current"
            strokeWidth="1.2"
          />
        </svg>
        <span className="max-sm:sr-only">
          {open ? "Fold the plan" : "Plan"}
        </span>
      </button>
    </div>
  );
}
