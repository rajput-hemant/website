"use client";

import * as React from "react";
import { InteractionLayer } from "@/flavors/drawing-set/components/interaction/interaction-layer";
import { LazyLinkPreviewLayer } from "@/flavors/drawing-set/components/link-preview/lazy-link-preview-layer";
import { usePrefs } from "@/flavors/drawing-set/lib/prefs-store";
import { voiceFor } from "@/flavors/drawing-set/lib/sound/voices";

import { ClickSound } from "@/components/semantic/click-sound";
import { SmoothScroll } from "@/components/semantic/motion/smooth-scroll";
import { TouchHaptics } from "@/components/semantic/touch-haptics";

/** Runs `run` when the browser is next idle (a short timeout without requestIdleCallback). */
function afterIdle(run: () => void) {
  if (typeof requestIdleCallback === "function") requestIdleCallback(run);
  else setTimeout(run, 300);
}

/** Everything the page can live without on first paint: Lenis on the GSAP ticker, pointer effects and the cursor, sound, link previews. */
export function DeferredLayers() {
  const { sound, haptics } = usePrefs();
  React.useEffect(() => {
    // Warms the ⌘K dialog so the first press opens it without a fetch: the
    // dialog primitive now, the menu at the next idle, so evaluating them
    // is two short tasks rather than one long one.
    void import("@/flavors/drawing-set/components/ui/dialog").then(() =>
      afterIdle(
        () =>
          void import("@/flavors/drawing-set/components/command/command-dialog")
      )
    );
  }, []);

  return (
    <>
      <SmoothScroll />
      <InteractionLayer />
      <ClickSound enabled={sound} voiceFor={voiceFor} />
      <TouchHaptics enabled={haptics} />
      <LazyLinkPreviewLayer />
    </>
  );
}
