/**
 * An end-stop latch: true on the first move that meets a stop, then false
 * until the knob has left it (so pressing against it clunks once). Apart
 * from the detent voices, so the knob's gesture code does not pull the
 * synth into the first chunks.
 */
export function createStopLatch(): (contact: boolean) => boolean {
  let touching = false;
  return (contact) => {
    const hit = contact && !touching;
    touching = contact;
    return hit;
  };
}
