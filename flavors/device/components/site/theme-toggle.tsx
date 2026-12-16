"use client";

import { setPrefs } from "@/flavors/device/lib/prefs-store";
import { cn } from "@/flavors/device/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * The finish switch: Ivory by day, Graphite by night, as a two-position
 * slide switch. The label names the finish it changes to; the choice is
 * saved and wins over the OS.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useRootData("theme", "dark") === "dark";
  return (
    <button
      data-haptic-switch
      type="button"
      data-voice="toggle"
      aria-label={
        dark
          ? "Switch to the Ivory finish (light theme)"
          : "Switch to the Graphite finish (dark theme)"
      }
      onClick={() => setPrefs({ theme: dark ? "light" : "dark" })}
      className={cn(
        "group/toggle press inline-flex min-h-11 items-center gap-2 px-1.5 transition-[scale] duration-(--duration-ui)",
        className
      )}
    >
      <span
        aria-hidden
        className="relative h-5 w-9 rounded-full bg-sunk shadow-[inset_0_0_0_1px_var(--color-line-strong)]"
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 size-4 rounded-full bg-raise shadow-key transition-[translate] duration-(--duration-ui) ease-out",
            dark && "translate-x-4"
          )}
        />
      </span>
      <span
        aria-hidden
        className="w-[8ch] label text-soft transition-colors duration-(--duration-ui) fine:group-hover/toggle:text-ink"
      >
        {dark ? "Graphite" : "Ivory"}
      </span>
    </button>
  );
}
