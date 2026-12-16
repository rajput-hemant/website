"use client";

import { setPrefs } from "@/flavors/herbarium/lib/prefs-store";
import { cn } from "@/flavors/herbarium/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * Daylight or the reading lamp. The label names the light it switches to;
 * the choice is saved and wins over the OS.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useRootData("theme", "dark") === "dark";
  return (
    <button
      data-haptic-switch
      type="button"
      data-voice="clasp"
      aria-label={dark ? "Switch to daylight" : "Switch to lamplight"}
      onClick={() => setPrefs({ theme: dark ? "light" : "dark" })}
      className={cn(
        "group/toggle press inline-flex min-h-11 items-center px-1",
        className
      )}
    >
      <span
        aria-hidden
        className="inline-flex items-center gap-2 px-2 py-1.5 label text-soft transition-colors duration-(--duration-ui) fine:group-hover/toggle:text-ink"
      >
        <span className="relative size-3 rounded-full border border-current">
          <span className="absolute inset-0 rounded-full bg-current [clip-path:inset(0_0_0_50%)]" />
        </span>
        {dark ? "Daylight" : "Lamplight"}
      </span>
    </button>
  );
}
