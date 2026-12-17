"use client";

import * as React from "react";

export type DisclosureGroupOptions = {
  /** More than one panel open at a time. Off by default: opening one closes the rest (drawers, screens). */
  multiple?: boolean | undefined;
  defaultOpen?: readonly string[] | undefined;
  /** Controlled open ids; pair with `onChange`. */
  open?: readonly string[] | undefined;
  onChange?: ((open: string[]) => void) | undefined;
  /**
   * How a closed panel leaves the page: `hidden` (the attribute, the
   * default) or `inert`, which keeps it rendered for a CSS close animation
   * while taking it out of focus and the accessibility tree.
   */
  closedAs?: "hidden" | "inert" | undefined;
};

export type DisclosureTriggerProps = {
  id: string;
  type: "button";
  "aria-expanded": boolean;
  "aria-controls": string;
  "data-open": "" | undefined;
  onClick: () => void;
};

/**
 * A set of disclosures (drawers, bridges, sliding screens) with native button
 * semantics: each trigger is a `<button aria-expanded aria-controls>`, each
 * panel is labelled by its trigger, and Escape inside an open panel closes it
 * and returns focus to its trigger. Spread `getTriggerProps(id)` on a
 * `<button>` and `getPanelProps(id)` on its panel.
 */
export function useDisclosureGroup({
  multiple = false,
  defaultOpen = [],
  open: controlled,
  onChange,
  closedAs = "hidden",
}: DisclosureGroupOptions = {}) {
  const [uncontrolled, setUncontrolled] = React.useState<readonly string[]>(
    () => (multiple ? defaultOpen : defaultOpen.slice(0, 1))
  );
  const openIds = controlled ?? uncontrolled;
  const baseId = React.useId();
  const triggerId = (id: string) => `${baseId}-trigger-${id}`;
  const panelId = (id: string) => `${baseId}-panel-${id}`;

  const commit = (next: string[]) => {
    if (controlled === undefined) setUncontrolled(next);
    onChange?.(next);
  };

  const isOpen = (id: string) => openIds.includes(id);
  const openPanel = (id: string) => {
    if (isOpen(id)) return;
    commit(multiple ? [...openIds, id] : [id]);
  };
  const closePanel = (id: string) => {
    if (!isOpen(id)) return;
    commit(openIds.filter((item) => item !== id));
  };
  const toggle = (id: string) => (isOpen(id) ? closePanel(id) : openPanel(id));
  const closeAll = () => {
    if (openIds.length > 0) commit([]);
  };

  const getTriggerProps = (id: string): DisclosureTriggerProps => ({
    id: triggerId(id),
    type: "button",
    "aria-expanded": isOpen(id),
    "aria-controls": panelId(id),
    "data-open": isOpen(id) ? "" : undefined,
    onClick: () => toggle(id),
  });

  const getPanelProps = (id: string) => {
    const shown = isOpen(id);
    return {
      id: panelId(id),
      role: "region",
      "aria-labelledby": triggerId(id),
      "data-open": shown ? "" : undefined,
      ...(closedAs === "inert" ? { inert: !shown } : { hidden: !shown }),
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key !== "Escape" || !shown) return;
        event.stopPropagation();
        closePanel(id);
        document.getElementById(triggerId(id))?.focus();
      },
    };
  };

  return {
    open: openIds,
    isOpen,
    openPanel,
    closePanel,
    toggle,
    closeAll,
    getTriggerProps,
    getPanelProps,
  };
}
