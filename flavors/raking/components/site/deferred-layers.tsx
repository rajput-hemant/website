"use client";

import * as React from "react";
import { SunSync } from "@/flavors/raking/components/garden/sun-sync";
import { LinkPreviewLayer } from "@/flavors/raking/components/link-preview/link-preview-layer";
import { usePrefs } from "@/flavors/raking/lib/prefs-store";
import { onToggle, voiceFor } from "@/flavors/raking/lib/sound/voices";

import { ClickSound } from "@/components/semantic/click-sound";
import { TouchHaptics } from "@/components/semantic/touch-haptics";

/** Everything the page can live without on first paint: sound, haptics, link previews and the light. */
export function DeferredLayers() {
  const { sound, haptics } = usePrefs();
  React.useEffect(() => {
    // Warms the ⌘K dialog so the first press opens it without a fetch.
    void import("@/flavors/raking/components/command/command-dialog");
  }, []);
  return (
    <>
      <ClickSound enabled={sound} voiceFor={voiceFor} onToggle={onToggle} />
      <TouchHaptics enabled={haptics} />
      <LinkPreviewLayer />
      <SunSync />
    </>
  );
}
