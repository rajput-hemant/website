"use client";

import * as React from "react";
import { Cursor } from "@/flavors/surface/components/interaction/cursor";
import { KeySounds } from "@/flavors/surface/components/site/key-sounds";
import { usePrefs } from "@/flavors/surface/lib/prefs-store";
import { loadSounds } from "@/flavors/surface/lib/sound/on-demand";
import { voiceFor } from "@/flavors/surface/lib/sound/voices";

import { ClickSound } from "@/components/semantic/click-sound";
import { TouchHaptics } from "@/components/semantic/touch-haptics";

/** Everything the faceplate can live without on first paint: the probe cursor, click and key sounds, touch haptics. */
export function DeferredLayers() {
  const { sound, haptics } = usePrefs();
  React.useEffect(() => {
    // The knob, switches and channel keys play through this once it is in.
    void loadSounds();
  }, []);
  return (
    <>
      <Cursor />
      <ClickSound enabled={sound} voiceFor={voiceFor} />
      <KeySounds enabled={sound} />
      <TouchHaptics enabled={haptics} />
    </>
  );
}
