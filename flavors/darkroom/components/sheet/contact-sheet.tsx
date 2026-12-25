import type { Frame as FrameModel } from "@/flavors/darkroom/lib/roll";
import { ROLL, sheetLayout } from "@/flavors/darkroom/lib/roll";
import { cn, cssVars } from "@/flavors/darkroom/lib/utils";

import { Frame } from "./frame";

/**
 * The contact sheet: every frame of the roll printed in strips on one sheet
 * of paper, three to a strip on a phone and up to six on a wide screen. The
 * strips are cut as evenly as the count allows, and the last one is closed
 * with unexposed film, so the sheet stays a rectangle; the very end of the
 * film is the leader, cut to a tongue and marked as the end of the roll.
 */
export function ContactSheet({
  frames,
  className,
}: {
  frames: readonly FrameModel[];
  className?: string;
}) {
  const layout = sheetLayout(frames.length);
  const blanks = Math.max(layout.blank.phone, layout.blank.wide);
  return (
    <div
      className={cn(
        "-mx-2 rounded-[2px] bg-paper px-3 pt-7 pb-8 shadow-sheet sm:mx-0 sm:px-8 sm:pt-10 sm:pb-11",
        className
      )}
    >
      <ol
        aria-label={`Roll ${ROLL}, frames 1 to ${frames.length}`}
        style={cssVars({ "--strip": String(layout.strip) })}
        className="grid grid-cols-3 gap-y-8 md:grid-cols-[repeat(var(--strip),minmax(0,1fr))] md:gap-y-9"
      >
        {frames.map((frame, i) => (
          <Frame
            key={frame.project.id}
            frame={frame}
            last={i === frames.length - 1}
            step={i % layout.strip}
          />
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <li
            key={`blank-${i}`}
            aria-hidden
            data-blank
            data-tail-phone={i === layout.blank.phone - 1 || undefined}
            data-tail-wide={i === layout.blank.wide - 1 || undefined}
            className={cn(
              "frame",
              i >= layout.blank.phone && "max-md:hidden",
              i >= layout.blank.wide && "md:hidden"
            )}
          >
            <div className="frame-band top" />
            <span className="tail-film block aspect-[3/2] bg-unexposed">
              <span className="tail-mark">End of roll {ROLL}</span>
            </span>
            <div className="frame-band bot" />
          </li>
        ))}
      </ol>
    </div>
  );
}
