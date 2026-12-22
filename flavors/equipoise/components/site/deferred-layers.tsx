"use client";

import * as React from "react";
import { LinkPreviewLayer } from "@/flavors/equipoise/components/link-preview/link-preview-layer";
import { ListBridge } from "@/flavors/equipoise/components/mobile/list-bridge";
import { usePrefs } from "@/flavors/equipoise/lib/prefs-store";
import { onToggle, voiceFor } from "@/flavors/equipoise/lib/sound/voices";

import { ClickSound } from "@/components/semantic/click-sound";
import { TouchHaptics } from "@/components/semantic/touch-haptics";

/** Everything the page can live without on first paint: sound, haptics and link previews. */
export function DeferredLayers() {
  const { sound, haptics } = usePrefs();
  React.useEffect(() => {
    // Warms the ⌘K dialog so the first press opens it without a fetch.
    void import("@/flavors/equipoise/components/command/command-dialog");
  }, []);
  return (
    <>
      <ClickSound enabled={sound} voiceFor={voiceFor} onToggle={onToggle} />
      <TouchHaptics enabled={haptics} />
      <LinkPreviewLayer />
      <ListBridge />
    </>
  );
}
