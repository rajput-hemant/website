"use client";

import { setPrefs, usePrefs } from "@/flavors/equipoise/lib/prefs-store";

/**
 * The chime's own sound switch: the visitor's sound setting (the same one
 * Customize holds), set beside the chime so it is plain whether the tubes
 * will be heard. Turned on, it rings nothing by itself; the next tube
 * struck sounds.
 */
export function ChimeSound() {
  const { sound } = usePrefs();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={sound}
      data-voice="none"
      className="eq-chime-sound label text-ink"
      onClick={() => setPrefs({ sound: !sound })}
    >
      <span aria-hidden className="eq-chime-sound-mark" />
      Sound
      <span aria-hidden>{sound ? "on" : "off"}</span>
    </button>
  );
}
