"use client";

import { setPrefs } from "@/flavors/kiln/lib/prefs-store";
import { cn } from "@/flavors/kiln/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * Studio light by day, kiln light after dark. The label names the light it
 * switches to; the choice is saved and wins over the OS.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useRootData("theme", "dark") === "dark";
  return (
    <button
      data-haptic-switch
      type="button"
      data-voice="lid"
      aria-label={dark ? "Switch to studio light" : "Switch to kiln light"}
      onClick={() => setPrefs({ theme: dark ? "light" : "dark" })}
      className={cn(
        "group/toggle press inline-flex min-h-11 items-center gap-2 px-2 text-sm font-medium text-soft transition-colors duration-(--duration-ui) fine:hover:text-ink",
        className
      )}
    >
      <span
        aria-hidden
        className="size-3 rounded-full bg-[linear-gradient(to_bottom,currentColor_0_55%,transparent_55%)] shadow-[inset_0_0_0_1.5px_currentColor]"
      />
      <span aria-hidden>{dark ? "Studio" : "Kiln"}</span>
    </button>
  );
}
