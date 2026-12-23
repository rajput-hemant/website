import { RECORD } from "@/flavors/runout/lib/release";
import {
  armYaw,
  DECK,
  LIGHT_PIVOT,
  rise,
  STAGE,
} from "@/flavors/runout/lib/stage";

/** How far past the stylus the grip reaches, in stage units. */
const PAST = 0.05;

/**
 * Where the tonearm can be taken hold of: the sector it sweeps between
 * the record's edge and its run-out, from the pivot out past the stylus,
 * in the stage's table plane (the Stage lays it at the camera's angle and
 * lifts it to the arm's height). It is a square centred on the pivot,
 * clipped to the sector, so a drag that turns about its centre turns
 * about the pivot. The needle control attaches to it and marks it
 * `data-armed`; until then it takes no pointer, and a release with
 * nowhere for the needle to go renders none.
 */
export function ArmGrip() {
  const { box } = STAGE;
  const reach = DECK.arm.length + PAST;
  const px = LIGHT_PIVOT.x;
  const pz = LIGHT_PIVOT.z - rise(DECK.arm.height);
  const from = armYaw(STAGE.record.r * 1.04) - 0.05;
  const to = armYaw(STAGE.record.r * RECORD.runout) + 0.05;
  const steps = 8;
  const arc = Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return `${(50 + 50 * Math.cos(a)).toFixed(2)}% ${(50 + 50 * Math.sin(a)).toFixed(2)}%`;
  });
  return (
    <div
      aria-hidden
      data-needle-surface
      className="needle-surface"
      style={{
        left: `${(((px - reach - box.x) / box.w) * 100).toFixed(3)}%`,
        top: `${(((pz - reach - box.z) / box.h) * 100).toFixed(3)}%`,
        width: `${(((reach * 2) / box.w) * 100).toFixed(3)}%`,
        height: `${(((reach * 2) / box.h) * 100).toFixed(3)}%`,
        clipPath: `polygon(50% 50%, ${arc.join(", ")})`,
      }}
    />
  );
}
