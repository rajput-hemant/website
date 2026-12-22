"use client";

import * as React from "react";
import { LinkPreviewLayer } from "@/flavors/nephele/components/link-preview/link-preview-layer";
import { usePrefs } from "@/flavors/nephele/lib/prefs-store";
import { onToggle, voiceFor } from "@/flavors/nephele/lib/sound/voices";

import { ClickSound } from "@/components/semantic/click-sound";
import { TouchHaptics } from "@/components/semantic/touch-haptics";

import { ShowcaseBinders } from "./showcase-binders";

/** Everything the page can live without on first paint: sound, haptics, link previews and the pages' behaviours. */
export function DeferredLayers() {
  const { sound, haptics } = usePrefs();
  React.useEffect(() => {
    // Warms the ⌘K dialog so the first press opens it without a fetch.
    void import("@/flavors/nephele/components/command/command-dialog");
  }, []);
  return (
    <>
      <ClickSound enabled={sound} voiceFor={voiceFor} onToggle={onToggle} />
      <TouchHaptics enabled={haptics} />
      <LinkPreviewLayer />
      <ShowcaseBinders />
    </>
  );
}
