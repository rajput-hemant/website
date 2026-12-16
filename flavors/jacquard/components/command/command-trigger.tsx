"use client";

import { chipClass } from "@/flavors/jacquard/components/ui/button";

import { ShortcutHint } from "@/components/semantic/command/shortcut-hint";
import { useCommandTrigger } from "@/components/semantic/command/use-command-trigger";

const preloadDialog = () => void import("./command-dialog");

/** Opens ⌘K from the header chip. Hovering or focusing it warms the dialog's chunk. */
export function CommandTrigger() {
  const commandTrigger = useCommandTrigger();
  return (
    <button
      type="button"
      aria-label="Search"
      aria-keyshortcuts="Meta+K Control+K /"
      title="Search (⌘K or Ctrl K)"
      {...commandTrigger}
      onPointerEnter={preloadDialog}
      onFocus={preloadDialog}
      className={chipClass}
    >
      {/* A touch screen has no ⌘K, so the chip shows the lens there. */}
      <span className="chip-box inline-flex items-center justify-center text-center">
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className="size-3 fill-none stroke-current stroke-[1.6] fine:hidden"
        >
          <circle cx="7" cy="7" r="4.5" />
          <path d="M10.5 10.5 14 14" />
        </svg>
        <span className="hidden fine:contents">
          <ShortcutHint />
        </span>
      </span>
    </button>
  );
}
