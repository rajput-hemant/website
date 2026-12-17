"use client";

import { requestGust } from "@/flavors/nephele/lib/atlas/gust";
import { cn } from "@/flavors/nephele/lib/utils";

let turn = 0;

/**
 * The keyboard's wind: each press sends a gust across the sky, from the
 * west and then from the east, and the cloud drifts and shears before it
 * settles. Shown only while the live sky is on the page (the CSS hides it
 * otherwise).
 */
export function GustButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      data-voice="draught"
      onClick={() => {
        const from = turn % 2 === 0 ? 1 : -1;
        turn += 1;
        requestGust([from * 0.9, 0.12]);
      }}
      className={cn(
        "nf-gust press inline-flex min-h-11 items-center gap-2.5 text-sm font-medium text-ink underline decoration-line-strong underline-offset-[0.3em] transition-colors duration-(--duration-ui) fine:hover:text-accent fine:hover:decoration-accent",
        className
      )}
    >
      <span aria-hidden className="nf-gust-mark" />
      Let the wind blow
    </button>
  );
}
