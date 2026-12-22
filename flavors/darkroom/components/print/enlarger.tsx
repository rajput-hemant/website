"use client";

import * as React from "react";
import { ThemeToggle } from "@/flavors/darkroom/components/site/theme-toggle";
import {
  enlargement,
  setEnlargerHeight,
} from "@/flavors/darkroom/lib/scene/enlarger";
import { cn, cssVars } from "@/flavors/darkroom/lib/utils";

import { useDragValue } from "@/components/semantic/showcase/use-drag-value";

/**
 * The enlarger over the project page's tray. Raising the head (drag it, or
 * the range input underneath, which is the real control) crops the print
 * tighter, in the scene and on the poster alike; letting the page go puts
 * it back down. The safelight switch sits on the same column.
 */
export function Enlarger({
  className,
  children,
}: {
  className?: string;
  /** The tray. */
  children: React.ReactNode;
}) {
  const id = React.useId();
  const { value, fraction, dragging, surfaceRef, inputProps } = useDragValue({
    min: 0,
    max: 100,
    step: 1,
    defaultValue: 0,
    axis: "y",
    span: 260,
    onChange: (value) => setEnlargerHeight(value / 100),
  });
  React.useEffect(() => () => setEnlargerHeight(0), []);
  const scale = enlargement(fraction);

  return (
    <div
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_3.75rem] gap-x-3 sm:grid-cols-[minmax(0,1fr)_5rem] sm:gap-x-5",
        className
      )}
      style={cssVars({ "--enlarge": scale.toFixed(3) })}
    >
      {children}
      <div
        data-print="hide"
        className="enlarger grid min-w-0 content-start justify-items-center gap-3 pb-8"
      >
        <label htmlFor={id} className="text-center edge text-[0.6875rem]">
          Enlarger
        </label>
        <div
          ref={surfaceRef}
          aria-hidden
          data-dragging={dragging ? "" : undefined}
          className="enlarger-column relative w-full cursor-ns-resize"
          style={cssVars({ "--head": String(fraction) })}
        >
          <span className="enlarger-post" />
          <span className="enlarger-head">
            <span className="enlarger-lens" />
          </span>
        </div>
        <input
          id={id}
          {...inputProps}
          type="range"
          aria-valuetext={`Head ${value}% up, print ${scale.toFixed(1)} times`}
          className="enlarger-input sr-only"
        />
        <output htmlFor={id} className="edge text-[0.6875rem] text-ink">
          ×{scale.toFixed(1)}
        </output>
        <ThemeToggle className="mt-2 max-sm:hidden" />
      </div>
    </div>
  );
}
