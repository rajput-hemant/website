import { describe, expect, it, vi } from "vitest";

import { knockVoice, nextSlot, SPACING } from "../chime-voice";
import { voices } from "../voices";

vi.mock("@/lib/sound", () => ({
  createGrainPool: () => ({ play: () => true }),
}));

describe("the chime's own voice", () => {
  it("spreads rings that arrive together a beat apart, and drops a pile-up", () => {
    const first = nextSlot(1000, 0);
    expect(first).toEqual({ delay: 0, free: 1000 + SPACING * 1000 });
    const second = nextSlot(1000, first?.free ?? 0);
    expect(second?.delay).toBeCloseTo(SPACING, 6);
    // Later than the slot: no wait.
    expect(nextSlot(2000, 1030)?.delay).toBe(0);
    // Ten rings at once: the tail would wait too long and is dropped.
    let free = 0;
    let kept = 0;
    for (let i = 0; i < 10; i += 1) {
      const slot = nextSlot(5000, free);
      if (slot) {
        kept += 1;
        free = slot.free;
      }
    }
    expect(kept).toBeLessThan(10);
    expect(kept).toBeGreaterThanOrEqual(4);
  });

  it("knocks in the tube's fundamental only, shorter than a strike", () => {
    expect(knockVoice.layers).toHaveLength(1);
    const [knock] = knockVoice.layers;
    const [fundamental] = voices.tube.layers;
    expect(knock?.kind).toBe("osc");
    expect(knock && "freq" in knock ? knock.freq : null).toEqual(
      fundamental && "freq" in fundamental ? fundamental.freq : null
    );
    expect(knock?.decay).toBeLessThan(fundamental?.decay ?? 0);
  });
});
