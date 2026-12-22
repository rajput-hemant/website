"use client";

import { cn } from "@/flavors/surface/lib/utils";

import { ShortcutHint } from "@/components/semantic/command/shortcut-hint";
import { useCommandTrigger } from "@/components/semantic/command/use-command-trigger";

const preloadDialog = () => void import("./command-dialog");

/**
 * The ⌘K key (a magnifier Search key on phones, which have no ⌘). Hovering or focusing it
 * warms the dialog's chunk. It keeps the width of "Ctrl K" so the swap from
 * the server's "⌘K" shifts nothing.
 */
export function CommandTrigger({ className }: { className?: string }) {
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
      className={cn("key", className)}
    >
      {/* Phones: a magnifier, so the header fits at 390px; the name stays "Search". */}
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        className="size-4 md:hidden"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      >
        <circle cx="6.75" cy="6.75" r="4.75" />
        <path d="m10.5 10.5 4 4" />
      </svg>
      <span aria-hidden className="max-md:hidden">
        <ShortcutHint />
      </span>
    </button>
  );
}
