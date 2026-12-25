"use client";

import * as React from "react";

import {
  cursorLabel,
  useCursorFollow,
} from "@/components/semantic/interaction/cursor-follow";

export type CursorApi = {
  move: (x: number, y: number) => void;
  hover: (target: Element | null) => void;
  hide: () => void;
};

/**
 * A small difference-blended ring (the words under it show through) that follows a fine pointer beside the
 * native cursor, trailing it a little. Over a link or control it opens into
 * a ring the words show through, or into a lime disc that says what a click
 * does. It sits above the focus rings'
 * layer but never hides them, and with motion off it jumps and never trails.
 * The shared follower moves the root and cancels its frame on unmount. The
 * fixed root is its own stacking context, so the difference blend sits on
 * the root (a blend on the dot would only mix with the empty root) and
 * drops to normal under a label, where the lime disc must stay lime.
 */
export function Cursor({ ref }: { ref: React.Ref<CursorApi> }) {
  const root = React.useRef<HTMLDivElement>(null);
  const label = React.useRef<HTMLSpanElement>(null);
  const follow = useCursorFollow(root, 0.28);

  React.useImperativeHandle(
    ref,
    () => ({
      move: (x, y) => follow.move(x, y),
      hide: () => follow.hide(),
      hover(el) {
        const node = root.current;
        if (!node || !label.current) return;
        const text = cursorLabel(el);
        if (text) label.current.textContent = text;
        node.toggleAttribute("data-label", !!text);
        node.toggleAttribute("data-over", text !== null);
      },
    }),
    [follow]
  );

  return (
    <div
      ref={root}
      aria-hidden
      data-bs-cursor
      data-print="hide"
      className="group/cursor pointer-events-none fixed top-0 left-0 z-[300] hidden opacity-0 mix-blend-difference transition-opacity duration-150 data-label:mix-blend-normal data-shown:opacity-100 fine:block"
    >
      <span className="absolute -top-2 -left-2 block size-4 rounded-full border-2 border-white transition-[scale,opacity] duration-200 ease-out group-data-over/cursor:scale-0" />
      <span className="absolute -top-9 -left-9 grid size-[4.5rem] scale-0 place-items-center rounded-full bg-signal text-on-signal opacity-0 transition-[scale,opacity] duration-200 ease-out group-data-label/cursor:scale-100 group-data-label/cursor:opacity-100 group-data-over/cursor:opacity-100 group-[[data-over]:not([data-label])]/cursor:scale-[0.45] group-[[data-over]:not([data-label])]/cursor:border-4 group-[[data-over]:not([data-label])]/cursor:border-white group-[[data-over]:not([data-label])]/cursor:bg-transparent">
        <span
          ref={label}
          className="meta text-[0.6875rem] text-on-signal opacity-0 transition-opacity duration-150 group-data-label/cursor:opacity-100"
        />
      </span>
    </div>
  );
}
