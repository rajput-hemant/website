"use client";

import { setPrefs } from "@/flavors/ebru/lib/prefs-store";
import { cn } from "@/flavors/ebru/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * The sample book by the studio window, or the same book under the bench
 * lamp. The label names what it will do; the choice is saved and wins
 * over the OS. On a phone the word goes and the lamp's mark stays.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useRootData("theme", "dark") === "dark";
  return (
    <button
      data-haptic-switch
      type="button"
      data-voice="lamp"
      aria-label={dark ? "Daylight (light theme)" : "Lamplight (dark theme)"}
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
      <span aria-hidden className="max-sm:hidden">
        {dark ? "Daylight" : "Lamplight"}
      </span>
    </button>
  );
}
