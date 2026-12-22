"use client";

import * as React from "react";
import { InteractionLayer } from "@/flavors/timetable/components/interaction/interaction-layer";
import { LazyLinkPreviewLayer } from "@/flavors/timetable/components/link-preview/lazy-link-preview-layer";
import { FlapRiffle } from "@/flavors/timetable/components/motion/flap-riffle";
import { BandTuck } from "@/flavors/timetable/components/site/band-tuck";
import { FlapDeparture } from "@/flavors/timetable/components/site/flap-departure";
import { usePrefs } from "@/flavors/timetable/lib/prefs-store";
import { voiceFor } from "@/flavors/timetable/lib/sound/voices";

import { ClickSound } from "@/components/semantic/click-sound";
import { SmoothScroll } from "@/components/semantic/motion/smooth-scroll";
import { TouchHaptics } from "@/components/semantic/touch-haptics";

/** Runs `run` when the browser is next idle (a short timeout without requestIdleCallback). */
function afterIdle(run: () => void) {
  if (typeof requestIdleCallback === "function") requestIdleCallback(run);
  else setTimeout(run, 300);
}

/** Everything the page can live without on first paint: Lenis on the GSAP ticker, pointer effects, sound, link previews, flap riffles. */
export function DeferredLayers() {
  const { sound, haptics } = usePrefs();
  React.useEffect(() => {
    // Warms the ⌘K dialog so the first press opens it without a fetch: the
    // dialog primitive now, the menu at the next idle, so evaluating them
    // is two short tasks rather than one long one.
    void import("@/flavors/timetable/components/ui/dialog").then(() =>
      afterIdle(
        () =>
          void import("@/flavors/timetable/components/command/command-dialog")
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
      <FlapRiffle />
      <BandTuck />
      <FlapDeparture />
    </>
  );
}
