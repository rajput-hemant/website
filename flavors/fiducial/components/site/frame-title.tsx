import type * as React from "react";
import { pageOf, pages } from "@/flavors/fiducial/content";
import { filmNumbers } from "@/flavors/fiducial/lib/chamber/model";
import { collection, pad2 } from "@/flavors/fiducial/lib/collection";
import { cn } from "@/flavors/fiducial/lib/utils";

import { getProjects } from "@/lib/data";

/**
 * A page's own frame on the roll: a band of film across the page, its
 * sprocket holes and edge printing (the roll, the frame, the page's part),
 * and the title set in the lit window cut in it, as the plate is. The lede,
 * when there is one, is the scanner's caption under the band.
 */
export async function FrameTitle({
  path,
  title,
  lede,
  part,
  aside,
  className,
}: {
  /** The page's path, for its frame number and part. */
  path: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  /** Overrides the catalogue's part for the edge printing. */
  part?: string;
  /** Set in the window beside the title from md: a figure or a count. */
  aside?: React.ReactNode;
  className?: string;
}) {
  const { roll } = filmNumbers(collection(await getProjects()).sources);
  const page = pageOf(path);
  const frame = page ? pages.indexOf(page) + 1 : 0;
  const edge = part ?? page?.part ?? "Unlisted";
  return (
    <div className={cn("fd-band-wrap", className)}>
      <div className="fd-band">
        <div className="fd-band-inner">
          <p aria-hidden className="fd-edge fd-edge-top">
            <span>Fiducial {roll}</span>
            <span className="fd-edge-arrow">{edge}</span>
            <span>{frame ? `${pad2(frame)}A` : "00"}</span>
          </p>
          <div className="fd-window">
            <h1 className="fd-window-title">{title}</h1>
            {aside ? <div className="fd-window-aside">{aside}</div> : null}
          </div>
          <p aria-hidden className="fd-edge fd-edge-bottom">
            <span>{frame ? pad2(frame) : "00"}</span>
            <span>Roll {roll}</span>
            <span className="max-sm:hidden">Safety film</span>
          </p>
        </div>
      </div>
      {lede ? <div className="fd-band-lede">{lede}</div> : null}
    </div>
  );
}
