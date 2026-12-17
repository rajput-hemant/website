"use client";

import { setPrefs } from "@/flavors/ringdown/lib/prefs-store";
import { cn } from "@/flavors/ringdown/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * Ink on paper, or the instrument at night: white ink on black card. The label names what it will do;
 * the choice is saved and wins over the OS.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useRootData("theme", "dark") === "dark";
  return (
    <button
      data-haptic-switch
      type="button"
      data-voice="lamp"
      aria-label={dark ? "Paper (light theme)" : "Night (dark theme)"}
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
      <span aria-hidden>{dark ? "Paper" : "Night"}</span>
    </button>
  );
}
