"use client";

import { setPrefs } from "@/flavors/raking/lib/prefs-store";
import { cn } from "@/flavors/raking/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * Daylight or moonlight over the garden. The label names what it will do;
 * the choice is saved and wins over the OS.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useRootData("theme", "dark") === "dark";
  return (
    <button
      data-haptic-switch
      type="button"
      data-voice="lamp"
      aria-label={dark ? "Daylight (light theme)" : "Moonlight (dark theme)"}
      onClick={() => setPrefs({ theme: dark ? "light" : "dark" })}
      className={cn(
        "group/toggle press inline-flex min-h-11 items-center gap-2 px-2 text-sm font-medium text-soft transition-[color,scale] duration-(--duration-ui) fine:hover:text-ink",
        className
      )}
    >
      <span
        aria-hidden
        className="size-3 rounded-full border border-current bg-[linear-gradient(90deg,currentColor_50%,transparent_50%)]"
      />
      {/*
       * Both words share one cell, the other kept invisible: the server
       * cannot know the theme, so the button is as wide as the longer word
       * either way and nothing beside it moves when the page wakes.
       */}
      <span aria-hidden className="inline-grid">
        <span className={cn("col-start-1 row-start-1", !dark && "invisible")}>
          Daylight
        </span>
        <span className={cn("col-start-1 row-start-1", dark && "invisible")}>
          Moonlight
        </span>
      </span>
    </button>
  );
}
