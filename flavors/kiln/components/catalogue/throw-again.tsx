"use client";

import { rethrow } from "@/flavors/kiln/lib/rethrow";
import { cn } from "@/flavors/kiln/lib/utils";

import { useSceneStore } from "@/lib/scene/store";
import { useMotionOn } from "@/components/semantic/use-root-data";

/**
 * Throws the pot on the stage again, from the lump. Shown only while the
 * live studio is on screen; with motion off nothing would move.
 */
export function ThrowAgain({ className }: { className?: string }) {
  const live = useSceneStore((s) => s.live);
  const motion = useMotionOn();
  if (!live || !motion) return null;
  return (
    <button
      type="button"
      data-voice="wheel"
      data-print="hide"
      onClick={rethrow}
      className={cn(
        "press inline-flex min-h-11 items-center gap-2 text-sm font-medium text-accent underline decoration-current/40 underline-offset-[0.3em] fine:hover:decoration-current",
        className
      )}
    >
      <svg
        aria-hidden
        viewBox="0 0 16 16"
        className="size-4 fill-none stroke-current stroke-[1.5]"
      >
        <path d="M13 8a5 5 0 1 1-1.6-3.7" />
        <path d="M13 2.5v2.6h-2.6" />
      </svg>
      Throw it again
    </button>
  );
}
