import * as React from "react";
import { ThemeToggle } from "@/flavors/darkroom/components/site/theme-toggle";
import { enlargerText } from "@/flavors/darkroom/lib/scene/enlarger";
import { cn } from "@/flavors/darkroom/lib/utils";

import { LazyEnlargerDrive } from "./lazy-enlarger-drive";

/**
 * The enlarger over the project page's tray. Raising the head crops the
 * print tighter, in the scene and on the poster alike. The real control is
 * the native range input, server-rendered, so the keyboard and screen
 * readers have it from the first paint; the drive that lets a mouse or a
 * finger drag the head arrives lazily after load. The safelight switch sits
 * on the same column.
 */
export function Enlarger({
  className,
  children,
}: {
  className?: string;
  /** The tray. */
  children: React.ReactNode;
}) {
  return (
    <div
      data-enlarger
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_3.75rem] gap-x-3 sm:grid-cols-[minmax(0,1fr)_5rem] sm:gap-x-5",
        className
      )}
    >
      {children}
      <div
        data-print="hide"
        className="enlarger grid min-w-0 content-start justify-items-center gap-3 pb-8"
      >
        <label
          htmlFor="enlarger-head"
          className="text-center edge text-[0.6875rem]"
        >
          Enlarger
        </label>
        <div
          aria-hidden
          data-enlarger-column
          className="enlarger-column relative w-full cursor-ns-resize"
        >
          <span className="enlarger-post" />
          <span className="enlarger-head">
            <span className="enlarger-lens" />
          </span>
        </div>
        <input
          id="enlarger-head"
          type="range"
          min={0}
          max={100}
          step={1}
          defaultValue={0}
          aria-valuetext={enlargerText(0)}
          className="enlarger-input sr-only"
        />
        <output
          htmlFor="enlarger-head"
          className="edge text-[0.6875rem] text-ink"
        >
          ×1.0
        </output>
        <ThemeToggle className="mt-2 max-sm:hidden" />
        <LazyEnlargerDrive />
      </div>
    </div>
  );
}
