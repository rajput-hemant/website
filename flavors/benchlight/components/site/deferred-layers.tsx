"use client";

import * as React from "react";
import { LinkPreviewLayer } from "@/flavors/benchlight/components/link-preview/link-preview-layer";
import { WallLight } from "@/flavors/benchlight/components/wall/wall-light";
import { usePrefs } from "@/flavors/benchlight/lib/prefs-store";
import { onToggle, voiceFor } from "@/flavors/benchlight/lib/sound/voices";

import { ClickSound } from "@/components/semantic/click-sound";
import { TouchHaptics } from "@/components/semantic/touch-haptics";

/** Everything the page can live without on first paint: sound, haptics, link previews and the torch on the wall. */
export function DeferredLayers() {
  const { sound, haptics } = usePrefs();
  React.useEffect(() => {
    // Warms the ⌘K dialog so the first press opens it without a fetch.
    void import("@/flavors/benchlight/components/command/command-dialog");
  }, []);
  return (
    <>
      <ClickSound enabled={sound} voiceFor={voiceFor} onToggle={onToggle} />
      <TouchHaptics enabled={haptics} />
      <LinkPreviewLayer />
      <WallLight />
    </>
  );
}
