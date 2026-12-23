"use client";

import * as React from "react";
import { FoldLayer } from "@/flavors/broadside/components/fold/fold-layer";
import { PlateFollower } from "@/flavors/broadside/components/index/plate-follower";
import { InteractionLayer } from "@/flavors/broadside/components/interaction/interaction-layer";
import { LinkPreviewLayer } from "@/flavors/broadside/components/link-preview/link-preview-layer";
import { RunLayer } from "@/flavors/broadside/components/run/run-layer";
import { PlaybillLayer } from "@/flavors/broadside/components/work/playbill-layer";
import { usePrefs } from "@/flavors/broadside/lib/prefs-store";
import { onToggle, voiceFor } from "@/flavors/broadside/lib/sound/voices";

import { ClickSound } from "@/components/semantic/click-sound";
import { SmoothScroll } from "@/components/semantic/motion/smooth-scroll";
import { TouchHaptics } from "@/components/semantic/touch-haptics";

/** Everything the page can live without on first paint: Lenis, the cursor, sound, haptics, link previews, the index's travelling plate, the case study's fold map, the run's pick and the playbills' unfolding. */
export function DeferredLayers() {
  const { sound, haptics } = usePrefs();
  React.useEffect(() => {
    // Warms the ⌘K dialog so the first press opens it without a fetch.
    void import("@/flavors/broadside/components/command/command-dialog");
  }, []);
  return (
    <>
      <SmoothScroll sleepWhenIdle />
      <InteractionLayer />
      <ClickSound enabled={sound} voiceFor={voiceFor} onToggle={onToggle} />
      <TouchHaptics enabled={haptics} />
      <LinkPreviewLayer />
      <PlateFollower />
      <FoldLayer />
      <RunLayer />
      <PlaybillLayer />
    </>
  );
}
