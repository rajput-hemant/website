"use client";

import { setPrefs } from "@/flavors/lens/lib/prefs-store";
import { cn } from "@/flavors/lens/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * Bright field or dark field, the two ways a bench is lit. The label names
 * the illumination it switches to; the choice is saved and wins over the OS.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useRootData("theme", "dark") === "dark";
  return (
    <button
      data-haptic-switch
      type="button"
      data-voice="detent"
      aria-label={
        dark
          ? "Switch to bright field (light theme)"
          : "Switch to dark field (dark theme)"
      }
      onClick={() => setPrefs({ theme: dark ? "light" : "dark" })}
      className={cn(
        "group/toggle press inline-flex min-h-11 items-center gap-2 px-2 text-soft transition-[color,scale] duration-(--duration-ui) fine:hover:text-ink",
        className
      )}
    >
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        className="size-4 fill-none stroke-current stroke-[1.2]"
      >
        <circle cx="8" cy="8" r="6" />
        <path d="M8 2a6 6 0 0 1 0 12Z" className="fill-current stroke-none" />
      </svg>
      <span aria-hidden className="micro text-inherit">
        {dark ? "Bright field" : "Dark field"}
      </span>
    </button>
  );
}
