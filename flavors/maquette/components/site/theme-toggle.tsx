"use client";

import { setPrefs } from "@/flavors/maquette/lib/prefs-store";
import { cn } from "@/flavors/maquette/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * The room's lamp: daylight, or the room dark under one spotlight. The
 * label names where it takes you; the choice is saved and wins over the OS.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const night = useRootData("theme", "dark") === "dark";
  return (
    <button
      data-haptic-switch
      type="button"
      data-voice="lamp"
      aria-label={
        night ? "Switch to daylight" : "Switch to night, one spotlight"
      }
      onClick={() => setPrefs({ theme: night ? "light" : "dark" })}
      className={cn(
        "group/toggle press inline-flex min-h-11 items-center gap-2 px-2 num text-soft transition-colors duration-(--duration-ui) fine:hover:text-ink",
        className
      )}
    >
      <span
        aria-hidden
        className="size-3 rounded-full border border-current bg-[linear-gradient(90deg,currentColor_50%,transparent_50%)]"
      />
      {/* Both words share one cell, so the toggle is as wide as the longer
          either way and never shifts after hydration. */}
      <span aria-hidden className="grid max-sm:hidden">
        <span className={cn("col-start-1 row-start-1", !night && "invisible")}>
          Day
        </span>
        <span className={cn("col-start-1 row-start-1", night && "invisible")}>
          Night
        </span>
      </span>
    </button>
  );
}
