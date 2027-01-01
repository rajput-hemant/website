"use client";

import { setPrefs } from "@/flavors/broadside/lib/prefs-store";
import { cn } from "@/flavors/broadside/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * Changes the stock the sheet is printed on: bone by day, ink by night. The
 * label names the stock it shows next; the choice is saved and wins over the OS.
 * Label and word are both printed and the theme shows its own, so the
 * server's HTML names the right stock before hydration.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useRootData("theme", "dark") === "dark";
  return (
    <button
      data-haptic-switch
      type="button"
      data-voice="snap"
      onClick={() => setPrefs({ theme: dark ? "light" : "dark" })}
      className={cn(
        "group/toggle press inline-flex min-h-11 items-center px-1 transition-[scale] duration-(--duration-ui)",
        className
      )}
    >
      {/* The name is the theme's own, by CSS like the word shown, so the
          server's render is right before hydration in either light. */}
      <span className="sr-only dark:hidden">
        Print on ink stock (dark theme)
      </span>
      <span className="sr-only hidden dark:inline">
        Print on bone stock (light theme)
      </span>
      <span
        aria-hidden
        className="rounded-full px-3 py-1.5 meta text-soft shadow-[inset_0_0_0_1px_var(--color-line-strong)] transition-[color,background-color] duration-(--duration-ui) max-sm:p-2.5 fine:group-hover/toggle:bg-signal fine:group-hover/toggle:text-on-signal"
      >
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border border-current bg-[linear-gradient(90deg,currentColor_50%,transparent_50%)] max-sm:size-4" />
          {/* Both words in one cell, the theme showing its own: right before
              hydration, and as wide by either light. */}
          <span className="grid max-sm:hidden">
            <span className="col-start-1 row-start-1 dark:invisible">Bone</span>
            <span className="invisible col-start-1 row-start-1 dark:visible">
              Ink
            </span>
          </span>
        </span>
      </span>
    </button>
  );
}
