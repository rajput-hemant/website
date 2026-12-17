import { afterEach, describe, expect, it, vi } from "vitest";

const played: string[] = [];

vi.mock("@/flavors/surface/lib/sound/sounds", () => ({
  knobSounds: {
    detent: (index: number) => played.push(`detent ${index}`),
    endStop: () => played.push("end stop"),
  },
  playRelay: () => played.push("relay"),
  playSlide: () => played.push("slide"),
  suspendSound: () => played.push("suspend"),
}));

async function fresh() {
  vi.resetModules();
  return import("@/flavors/surface/lib/sound/on-demand");
}

afterEach(() => {
  played.length = 0;
});

describe("on-demand sounds", () => {
  it("plays a knob detent turned before the synth loads, once it is in", async () => {
    const sound = await fresh();
    sound.soundsIfReady((s) => s.knobSounds.detent(2, 5));
    expect(played).toEqual([]);
    await sound.loadSounds();
    await Promise.resolve();
    expect(played).toEqual(["detent 2"]);
  });

  it("plays only the latest of several early detents", async () => {
    const sound = await fresh();
    sound.soundsIfReady((s) => s.knobSounds.detent(1, 5));
    sound.soundsIfReady((s) => s.knobSounds.detent(2, 5));
    sound.soundsIfReady((s) => s.knobSounds.endStop());
    await sound.loadSounds();
    await Promise.resolve();
    expect(played).toEqual(["end stop"]);
  });

  it("plays every early switch sound once loaded, and later ones at once", async () => {
    const sound = await fresh();
    sound.soundsSoon((s) => s.playSlide());
    sound.soundsSoon((s) => s.playRelay());
    await sound.loadSounds();
    await Promise.resolve();
    expect(played).toEqual(["slide", "relay"]);
    sound.soundsIfReady((s) => s.knobSounds.detent(3, 5));
    sound.soundsSoon((s) => s.playSlide());
    expect(played).toEqual(["slide", "relay", "detent 3", "slide"]);
  });

  it("only suspends a synth that is in", async () => {
    const sound = await fresh();
    sound.suspendSounds();
    expect(played).toEqual([]);
    await sound.loadSounds();
    sound.suspendSounds();
    expect(played).toEqual(["suspend"]);
  });
});
