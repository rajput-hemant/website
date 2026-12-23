import * as React from "react";
import { elementItem } from "@/flavors/equipoise/lib/mobile/board";
import type { Tag } from "@/flavors/equipoise/lib/mobile/labels";
import { cn, type CssVars } from "@/flavors/equipoise/lib/utils";

const pct = (n: number) => `${(n * 100).toFixed(3)}%`;

/**
 * Where a label goes in its frame. The edge that faces the sheet is the
 * one pinned, so a face that sets narrower than the model's estimate
 * stays against its sheet instead of drifting away from it.
 */
export function tagPlacement(tag: Tag): CssVars {
  switch (tag.side) {
    case "left":
      return { right: pct(1 - tag.u - tag.w), top: pct(tag.v) };
    case "above":
      return { left: pct(tag.u + tag.w / 2), bottom: pct(1 - tag.v - tag.h) };
    case "below":
      return { left: pct(tag.u + tag.w / 2), top: pct(tag.v) };
    default:
      return { left: pct(tag.u), top: pct(tag.v) };
  }
}

/**
 * A short leader from a label's near edge to its sheet, drawn in container
 * units of the frame (cqw across; a frame unit down is 1/aspect of one
 * across), so it holds at any size.
 */
function Leader({ tag, aspect }: { tag: Tag; aspect: number }) {
  if (!tag.leader) return null;
  const dx = tag.leader.du * 100;
  const dy = (tag.leader.dv * 100) / aspect;
  const length = Math.hypot(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <span aria-hidden className="eq-leader" data-side={tag.side}>
      <span
        style={{
          width: `${length.toFixed(3)}cqw`,
          rotate: `${angle.toFixed(2)}deg`,
        }}
      />
    </span>
  );
}

/** One label in a frame: figure and name (or `children`), and its leader. */
export function TagLabel({
  tag,
  aspect,
  layout,
  facing,
  className,
  style,
  children,
  ...rest
}: {
  tag: Tag;
  aspect: number;
  layout?: number | undefined;
  facing?: boolean | undefined;
  className?: string | undefined;
  style?: CssVars | undefined;
  children?: React.ReactNode;
  "data-off"?: string | undefined;
}) {
  return (
    <span
      data-eq-tag={tag.element}
      data-eq-layout={layout}
      data-eq-side={tag.side}
      data-scene-item={elementItem(tag.element)}
      data-facing={facing ? "" : undefined}
      className={cn("eq-tag absolute figures", className)}
      style={{ ...tagPlacement(tag), ...style }}
      {...rest}
    >
      {children ?? (
        <>
          <span className="font-medium">{tag.figure}</span>
          {tag.name ? (
            <span className="caption">
              {" "}
              {tag.name.split("\n").map((line, i) =>
                i === 0 ? (
                  line
                ) : (
                  <React.Fragment key={i}>
                    <br />
                    {line}
                  </React.Fragment>
                )
              )}
            </span>
          ) : null}
        </>
      )}
      <Leader tag={tag} aspect={aspect} />
    </span>
  );
}
