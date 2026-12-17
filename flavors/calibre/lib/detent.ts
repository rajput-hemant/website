/**
 * Plays the crown's detent tick and a touch buzz. The sound and haptics
 * modules load on the first turn, so a page that is never wound pays nothing.
 */
export async function detent() {
  const [{ playVoice }, { voices }, { haptic }] = await Promise.all([
    import("@/lib/sound"),
    import("@/flavors/calibre/lib/sound/voices"),
    import("@/lib/haptics"),
  ]);
  playVoice(voices.tick);
  haptic("select");
}
