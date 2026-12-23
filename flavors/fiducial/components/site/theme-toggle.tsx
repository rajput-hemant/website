"use client";

import { setPrefs } from "@/flavors/fiducial/lib/prefs-store";
import { cn } from "@/flavors/fiducial/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * The positive print or its negative on the lightbox. The label names what it will do;
 * the choice is saved and wins over the OS. Both words are set and the root's
 * theme shows one, so the button keeps its width from the first paint.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useRootData("theme", "dark") === "dark";
  return (
    <button
      data-haptic-switch
      type="button"
      data-voice="lamp"
      aria-label={dark ? "Positive (light theme)" : "Negative (dark theme)"}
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
      <span aria-hidden className="grid">
        <span className="col-start-1 row-start-1 dark:invisible">Negative</span>
        <span className="invisible col-start-1 row-start-1 dark:visible">
          Positive
        </span>
      </span>
    </button>
  );
}
