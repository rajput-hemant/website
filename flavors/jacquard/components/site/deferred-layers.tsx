"use client";

import * as React from "react";
import { LazyLinkPreviewLayer } from "@/flavors/jacquard/components/link-preview/lazy-link-preview-layer";
import { usePrefs } from "@/flavors/jacquard/lib/prefs-store";
import { onToggle, voiceFor } from "@/flavors/jacquard/lib/sound/voices";

import { ClickSound } from "@/components/semantic/click-sound";
import { SmoothScroll } from "@/components/semantic/motion/smooth-scroll";
import { TouchHaptics } from "@/components/semantic/touch-haptics";

/** Runs `run` when the browser is next idle (a short timeout without requestIdleCallback). */
function afterIdle(run: () => void) {
  if (typeof requestIdleCallback === "function") requestIdleCallback(run);
  else setTimeout(run, 300);
}

/** Everything the page can live without on first paint: Lenis, loom sounds and link previews. */
export function DeferredLayers() {
  const { sound, haptics } = usePrefs();
  React.useEffect(() => {
    // Warms the ⌘K dialog so the first press opens it without a fetch: the
    // dialog primitive now, the menu at the next idle, so evaluating them
    // is two short tasks rather than one long one.
    void import("@/flavors/jacquard/components/ui/dialog").then(() =>
      afterIdle(
        () =>
          void import("@/flavors/jacquard/components/command/command-dialog")
      )
    );
  }, []);
  return (
    <>
      <SmoothScroll />
      <ClickSound enabled={sound} voiceFor={voiceFor} onToggle={onToggle} />
      <TouchHaptics enabled={haptics} />
      <LazyLinkPreviewLayer />
    </>
  );
}
