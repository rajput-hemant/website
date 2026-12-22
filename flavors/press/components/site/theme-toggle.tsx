"use client";

import * as React from "react";
import { swapPlates } from "@/flavors/press/lib/interaction/plate-swap";
import { cn } from "@/flavors/press/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * Flips between the paper proof and the plate view. Its label says what a
 * press does next; the choice is saved and wins over the OS setting. The
 * plate swap sounds with the wipe, not the click (silent on touch, like
 * every UI tap).
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useRootData("theme", "light") === "dark";
  // The pointer that pressed it. A tap on the iOS switch overlay reaches the
  // button as the overlay's click, which Safari need not deliver as a touch
  // PointerEvent; the pointerdown before it says what it was. A keyboard
  // click (detail 0) is never a touch.
  const pressedWith = React.useRef("");
  return (
    <button
      data-haptic-switch
      type="button"
      aria-pressed={dark}
      data-voice="none"
      onPointerDown={(event) => {
        pressedWith.current = event.pointerType;
      }}
      onClick={(event) => {
        const { nativeEvent } = event;
        const touch =
          (nativeEvent instanceof PointerEvent &&
            nativeEvent.pointerType === "touch") ||
          (event.detail > 0 && pressedWith.current === "touch");
        pressedWith.current = "";
        swapPlates(dark ? "light" : "dark", { voice: !touch });
      }}
      className={cn(
        "press inline-flex min-h-11 min-w-11 items-center justify-center gap-2 px-2 slug text-ink!",
        className
      )}
    >
      <span
        aria-hidden
        className="size-3.5 rounded-full border border-current bg-[linear-gradient(90deg,currentColor_50%,transparent_50%)] sm:size-2.5"
      />
      {/* Phones show the half-inked dot alone; the name stays for AT. */}
      <span className="max-sm:sr-only">Plate view</span>
    </button>
  );
}
