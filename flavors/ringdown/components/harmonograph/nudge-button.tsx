"use client";

import { requestNudge } from "@/flavors/ringdown/lib/harmonograph/nudge";
import { cn } from "@/flavors/ringdown/lib/utils";

let turn = 0;

/**
 * The keyboard's way to set the pendulums swinging: each press pushes the
 * pen's two pendulums a different way round, and a new figure is drawn in
 * violet over the old one until the swing dies, by the live instrument or,
 * without it, on the poster (poster-push.tsx). Hidden with motion off.
 */
export function NudgeButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      data-voice="pluck"
      onClick={() => {
        const a = 0.7 + turn * 2.1;
        turn += 1;
        requestNudge([Math.cos(a) * 0.42, Math.sin(a) * 0.42]);
      }}
      className={cn(
        "rd-nudge press inline-flex min-h-11 items-center gap-2.5 text-sm font-medium text-ink underline decoration-line-strong underline-offset-[0.3em] transition-colors duration-(--duration-ui) fine:hover:text-accent fine:hover:decoration-accent",
        className
      )}
    >
      <span aria-hidden className="rd-nudge-mark" />
      Set the pendulums swinging
    </button>
  );
}
