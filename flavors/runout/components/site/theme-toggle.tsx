"use client";

import { setPrefs } from "@/flavors/runout/lib/prefs-store";
import { cn } from "@/flavors/runout/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * Paper or vinyl: the light sleeve board, or the dark of the record. The
 * label names where it takes you; the choice is saved and wins over the OS.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useRootData("theme", "dark") === "dark";
  return (
    <button
      data-haptic-switch
      type="button"
      data-voice="felt"
      aria-label={
        dark ? "Switch to paper (light theme)" : "Switch to vinyl (dark theme)"
      }
      title={dark ? "Paper" : "Vinyl"}
      onClick={() => setPrefs({ theme: dark ? "light" : "dark" })}
      className={cn(
        "group/toggle press inline-grid size-11 place-items-center text-soft transition-colors duration-(--duration-ui) fine:hover:text-ink",
        className
      )}
    >
      <svg aria-hidden viewBox="0 0 20 20" className="size-[1.125rem]">
        <circle
          cx="10"
          cy="10"
          r="8.25"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path d="M10 1.75a8.25 8.25 0 0 1 0 16.5Z" fill="currentColor" />
        <circle cx="10" cy="10" r="2.2" className="fill-ground" />
      </svg>
    </button>
  );
}
