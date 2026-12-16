"use client";

import { setPrefs } from "@/flavors/almanac/lib/prefs-store";
import { cn } from "@/flavors/almanac/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * Day or night: the printed plate (ink on paper) or the night sky. The
 * label names where it goes; the choice is saved and wins over the OS.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useRootData("theme", "dark") === "dark";
  return (
    <button
      data-haptic-switch
      type="button"
      data-voice="clamp"
      aria-label={dark ? "Show the printed plate" : "Show the night sky"}
      onClick={() => setPrefs({ theme: dark ? "light" : "dark" })}
      className={cn(
        "group/toggle press inline-flex min-h-11 items-center px-1.5 transition-[scale] duration-(--duration-ui)",
        className
      )}
    >
      <span
        aria-hidden
        className="inline-flex items-center gap-2 px-2 py-1 caps text-[1rem] text-soft shadow-[inset_0_0_0_1px_var(--color-line-strong)] transition-[color,box-shadow] duration-(--duration-ui) fine:group-hover/toggle:text-ink fine:group-hover/toggle:shadow-[inset_0_0_0_1px_var(--color-ink)]"
      >
        <svg viewBox="0 0 12 12" className="size-3 shrink-0">
          {dark ? (
            <circle
              cx="6"
              cy="6"
              r="4.2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
          ) : (
            <path
              d="M6 .6 7.3 4.7 11.4 6 7.3 7.3 6 11.4 4.7 7.3.6 6 4.7 4.7Z"
              fill="currentColor"
            />
          )}
        </svg>
        {dark ? "Plate" : "Night"}
      </span>
    </button>
  );
}
