"use client";

import {
  request,
  type BathRequest,
} from "@/flavors/ebru/lib/marbling/requests";
import { cn } from "@/flavors/ebru/lib/utils";

const ACTIONS: { what: BathRequest; label: string; voice: string }[] = [
  { what: "drop", label: "Drop ink", voice: "tap" },
  { what: "comb", label: "Draw the comb", voice: "draught" },
  { what: "again", label: "Pull again", voice: "pluck" },
];

/**
 * The keyboard's way into the bath: a drop of the next ink, a pass of the
 * comb through the middle, or the sheet lifted and pulled again from a
 * clean bath. Shown only while the live bath is on the page (the CSS
 * hides them otherwise, and hidden they take no focus).
 */
export function BathControls({ className }: { className?: string }) {
  return (
    <span className={cn("flex flex-wrap gap-x-5 gap-y-1", className)}>
      {ACTIONS.map((a) => (
        <button
          key={a.what}
          type="button"
          data-voice={a.voice}
          onClick={() => request(a.what)}
          className="eb-tool press inline-flex min-h-11 items-center gap-2 text-sm text-ink underline decoration-line-strong underline-offset-[0.3em] transition-colors duration-(--duration-ui) fine:hover:text-accent fine:hover:decoration-accent"
        >
          <span aria-hidden className={`eb-tool-mark eb-tool-${a.what}`} />
          {a.label}
        </button>
      ))}
    </span>
  );
}
