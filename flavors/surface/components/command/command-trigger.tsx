"use client";

import { cn } from "@/flavors/surface/lib/utils";

import { ShortcutHint } from "@/components/semantic/command/shortcut-hint";
import { useCommandTrigger } from "@/components/semantic/command/use-command-trigger";

const preloadDialog = () => void import("./command-dialog");

/**
 * The ⌘K key (a Search key on phones, which have no ⌘). Hovering or focusing it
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
      <span aria-hidden className="md:hidden">
        Search
      </span>
      <span aria-hidden className="max-md:hidden">
        <ShortcutHint />
      </span>
    </button>
  );
}
