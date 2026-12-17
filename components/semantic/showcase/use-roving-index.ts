"use client";

import * as React from "react";

export type RovingRole = "listbox" | "carousel" | "toolbar";
export type RovingOrientation = "horizontal" | "vertical" | "both";

export type RovingIndexOptions = {
  count: number;
  /**
   * `listbox`: options with `aria-selected`, for a chooser.
   * `carousel`: slides (`role="group"`, `aria-roledescription="slide"`) in a
   * region, for a ring, deck or filmstrip. `toolbar`: plain focusable items.
   */
  role?: RovingRole | undefined;
  orientation?: RovingOrientation | undefined;
  /** Wraps from the last item to the first and back. Off by default. */
  loop?: boolean | undefined;
  defaultIndex?: number | undefined;
  /** Controlled index; pair with `onChange`. */
  index?: number | undefined;
  onChange?: ((index: number) => void) | undefined;
  /** Accessible name of the list or carousel. */
  label?: string | undefined;
};

const clampIndex = (index: number, count: number) =>
  Math.min(Math.max(index, 0), Math.max(count - 1, 0));

/**
 * One tab stop for a set of items (roving tabindex), moved with the arrow
 * keys for the orientation, Home and End. The current item is the tab stop;
 * keyboard moves focus it, and a click or focus on any item makes it
 * current. Spread `getContainerProps()` on the list and `getItemProps(i)` on
 * each item; both carry the ARIA for the chosen role.
 */
export function useRovingIndex({
  count,
  role = "listbox",
  orientation = "horizontal",
  loop = false,
  defaultIndex = 0,
  index: controlled,
  onChange,
  label,
}: RovingIndexOptions) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultIndex);
  const index = clampIndex(controlled ?? uncontrolled, count);
  const items = React.useRef<(HTMLElement | null)[]>([]);
  const baseId = React.useId();
  const itemId = (i: number) => `${baseId}-item-${i}`;

  const select = (next: number, focus = false) => {
    if (count === 0) return;
    const target = loop
      ? ((next % count) + count) % count
      : clampIndex(next, count);
    if (controlled === undefined) setUncontrolled(target);
    if (target !== index) onChange?.(target);
    if (focus) items.current[target]?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const horizontal = orientation !== "vertical";
    const vertical = orientation !== "horizontal";
    let next: number | null = null;
    switch (event.key) {
      case "ArrowRight":
        if (horizontal) next = index + 1;
        break;
      case "ArrowLeft":
        if (horizontal) next = index - 1;
        break;
      case "ArrowDown":
        if (vertical) next = index + 1;
        break;
      case "ArrowUp":
        if (vertical) next = index - 1;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = count - 1;
        break;
    }
    if (next === null) return;
    event.preventDefault();
    select(next, true);
  };

  const getContainerProps = () => {
    const common = { onKeyDown, "data-roving-index": index };
    if (role === "listbox") {
      return {
        ...common,
        role: "listbox",
        "aria-label": label,
        "aria-orientation": orientation === "both" ? undefined : orientation,
      };
    }
    if (role === "carousel") {
      return {
        ...common,
        role: "region",
        "aria-roledescription": "carousel",
        "aria-label": label,
      };
    }
    return {
      ...common,
      role: "toolbar",
      "aria-label": label,
      "aria-orientation": orientation === "both" ? undefined : orientation,
    };
  };

  const getItemProps = (i: number) => {
    const current = i === index;
    const common = {
      id: itemId(i),
      ref: (el: HTMLElement | null) => {
        items.current[i] = el;
      },
      tabIndex: current ? 0 : -1,
      onFocus: () => {
        if (!current) select(i);
      },
      onClick: () => select(i),
      "data-current": current ? "" : undefined,
    };
    if (role === "listbox") {
      return { ...common, role: "option", "aria-selected": current };
    }
    if (role === "carousel") {
      return {
        ...common,
        role: "group",
        "aria-roledescription": "slide",
        "aria-label": `${i + 1} of ${count}`,
        "aria-current": current || undefined,
      };
    }
    return common;
  };

  return {
    index,
    count,
    /** Makes `next` current; `focus` also moves focus to it. */
    select,
    /** For prev and next buttons; pass `true` to also move focus to the item. */
    next: (focus = false) => select(index + 1, focus),
    previous: (focus = false) => select(index - 1, focus),
    itemId,
    getContainerProps,
    getItemProps,
  };
}
