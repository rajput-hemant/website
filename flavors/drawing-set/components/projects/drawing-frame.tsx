import type * as React from "react";
import Image from "next/image";

import type { Image as ImageData, Project } from "@/lib/data/types";

import { Elevation } from "./elevation";

export type DrawingFrameProps = {
  view: string;
  caption: string;
  image?: ImageData | undefined;
  sizes?: string | undefined;
  className?: string | undefined;
  /** Drawn in the frame in place of the empty view (a tracked scene view). */
  children?: React.ReactNode;
  /** Without an image, draw this project's generated elevation instead of an empty view. */
  project?: Pick<Project, "slug" | "stack" | "name" | "tagline"> | undefined;
};

/**
 * One view on a sheet: the image when there is one, otherwise the project's
 * generated elevation, or (with neither) an empty frame with centre lines and
 * the view letter.
 */
export function DrawingFrame({
  view,
  caption,
  image,
  sizes = "(min-width: 64rem) 50vw, 100vw",
  className,
  children,
  project,
}: DrawingFrameProps) {
  return (
    <figure className={className}>
      <div className="elevation-box relative aspect-[16/10] overflow-hidden border border-line-strong bg-sheet-deep">
        {image ? (
          <Image
            src={image.url}
            alt={image.alt}
            width={image.width}
            height={image.height}
            sizes={sizes}
            placeholder={image.blurDataUrl ? "blur" : "empty"}
            {...(image.blurDataUrl !== undefined && {
              blurDataURL: image.blurDataUrl,
            })}
            className="size-full object-cover"
          />
        ) : children ? (
          children
        ) : project ? (
          <Elevation project={project} className="absolute inset-0 p-[4%]" />
        ) : (
          <div aria-hidden className="absolute inset-0">
            <span className="absolute inset-x-6 top-1/2 border-t border-dashed border-line" />
            <span className="absolute inset-y-6 left-1/2 border-l border-dashed border-line" />
            <span className="absolute top-1/2 left-1/2 grid size-14 -translate-1/2 place-items-center rounded-full border border-line-strong bg-sheet-deep font-mono text-mono-sm text-ink-soft">
              {view.replace(/^view\s*/i, "")}
            </span>
          </div>
        )}
      </div>
      <figcaption className="mt-2.5 flex gap-3 font-mono text-mono-xs tracking-[0.08em] text-ink-faint uppercase">
        <span className="text-ink-soft">{view}</span>
        <span>{caption}</span>
      </figcaption>
    </figure>
  );
}
