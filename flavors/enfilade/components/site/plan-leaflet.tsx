"use client";

import * as React from "react";
import Link from "next/link";
import { planRooms, roomOf } from "@/flavors/enfilade/lib/floor-plan";
import { cn } from "@/flavors/enfilade/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";

/**
 * The visitor's leaflet: a folded floor plan in the bottom-left corner.
 * Opened, it unfolds in three leaves to the plan of the whole show, every
 * room a link and a dot where you stand. It is a disclosure, not a dialog:
 * the page stays live behind it, Escape or a click elsewhere folds it, and
 * the header's nav remains the landmark every page can be reached from.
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
      className="leaflet fixed bottom-3 left-3 z-30 sm:bottom-5 sm:left-5"
    >
      <nav
        id={id}
        aria-label="Floor plan"
        hidden={!open}
        className="leaflet-sheet absolute bottom-[calc(100%+0.5rem)] left-0 w-[min(34rem,calc(100vw-1.5rem))]"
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
          <ul className="leaflet-plan mt-3 grid aspect-[12/7] grid-cols-12 grid-rows-7">
            {planRooms.map((room) => {
              const current = here?.href === room.href;
              return (
                <li
                  key={room.href}
                  className="leaflet-room relative"
                  style={{
                    gridColumn: `${room.col} / span ${room.cols}`,
                    gridRow: `${room.row} / span ${room.rows}`,
                  }}
                >
                  <Link
                    href={room.href}
                    aria-current={current ? "page" : undefined}
                    className="group flex size-full flex-col justify-between p-2 text-[0.8125rem] leading-tight text-ink transition-colors duration-(--duration-ui) aria-[current=page]:bg-patina/10 fine:hover:bg-ink/5"
                  >
                    <span>
                      {room.numeral ? (
                        <span className="numeral-italic text-patina">
                          {room.numeral}{" "}
                        </span>
                      ) : null}
                      {room.name}
                    </span>
                    {current ? (
                      <span className="flex items-center gap-1.5 smallcaps text-patina!">
                        <span
                          aria-hidden
                          className="leaflet-dot size-2.5 rounded-full bg-patina"
                        />
                        Here
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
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
          "press panel flex h-11 items-center gap-2.5 pr-4 pl-3 smallcaps text-ink",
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
        <span>{open ? "Fold the plan" : "Plan"}</span>
        {here ? (
          <span className="text-faint max-sm:hidden" aria-hidden>
            {here.numeral ?? "·"}
          </span>
        ) : null}
      </button>
    </div>
  );
}
