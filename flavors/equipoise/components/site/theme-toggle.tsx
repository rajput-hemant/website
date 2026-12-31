"use client";

import { setPrefs } from "@/flavors/equipoise/lib/prefs-store";
import { cn } from "@/flavors/equipoise/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * The gallery's lights: up by day, down after hours. The label names what
 * it will do; the choice is saved and wins over the OS.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useRootData("theme", "dark") === "dark";
  return (
    <button
      data-haptic-switch
      type="button"
      data-voice="lamp"
      aria-label={dark ? "Lights up (light theme)" : "Lights down (dark theme)"}
      onClick={() => setPrefs({ theme: dark ? "light" : "dark" })}
      className={cn(
        "group/toggle press inline-flex min-h-11 items-center gap-2 px-2 text-sm font-medium whitespace-nowrap text-soft transition-[color,scale] duration-(--duration-ui) fine:hover:text-ink",
        className
      )}
    >
      <span
        aria-hidden
        className="size-3 rounded-full border border-current bg-[linear-gradient(90deg,currentColor_50%,transparent_50%)]"
      />
      <span aria-hidden className="lg:max-[72rem]:hidden">
        {dark ? "Lights up" : "Lights down"}
      </span>
    </button>
  );
}
