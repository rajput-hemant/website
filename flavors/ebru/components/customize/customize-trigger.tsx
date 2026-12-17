"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { IconButton } from "@/flavors/ebru/components/ui/button";
import { SlidersHorizontal } from "lucide-react";

import { useMediaQuery } from "@/components/semantic/use-media-query";

const CustomizePanel = dynamic(
  () => import("./customize-panel").then((mod) => mod.CustomizePanel),
  { ssr: false }
);

/**
 * Opens the preferences: a popover on desktop, a sheet on mobile. Loads on
 * first open. Pressing the button again closes it: the popover's own
 * outside press closes it on pointerdown and may re-render before the
 * button hears the press, so whether it was open is read in a window
 * capture listener, ahead of every other handler, and the click asks for
 * the opposite. A keyboard click has no press and toggles what it sees.
 */
export function CustomizeTrigger() {
  const [open, setOpen] = React.useState<boolean | null>(null);
  const desktop = useMediaQuery("(min-width: 640px)");
  const anchor = React.useRef<HTMLButtonElement>(null);
  const shown = React.useRef(false);
  const openAtPress = React.useRef<boolean | null>(null);
  // Written with the state, not after the commit, so a press read the
  // moment after an open (or under a busy main thread) sees it.
  const change = React.useCallback((next: boolean) => {
    shown.current = next;
    setOpen(next);
  }, []);
  React.useEffect(() => {
    const press = (e: PointerEvent) => {
      const button = anchor.current;
      if (button && e.target instanceof Node && button.contains(e.target)) {
        openAtPress.current = shown.current;
      }
    };
    window.addEventListener("pointerdown", press, true);
    return () => window.removeEventListener("pointerdown", press, true);
  }, []);
  const toggle = {
    onClick: () => {
      change(!(openAtPress.current ?? shown.current));
      openAtPress.current = null;
    },
  };
  return (
    <>
      <IconButton
        ref={anchor}
        label="Customize"
        aria-haspopup="dialog"
        aria-expanded={open === true}
        {...toggle}
      >
        <SlidersHorizontal aria-hidden strokeWidth={1.75} />
      </IconButton>
      {open !== null && (
        <CustomizePanel
          desktop={desktop}
          open={open}
          onOpenChange={change}
          anchor={anchor}
        />
      )}
    </>
  );
}
