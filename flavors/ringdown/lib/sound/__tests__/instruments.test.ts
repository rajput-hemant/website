// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const played = vi.hoisted(
  () => [] as { freq: number; gain: number; delay: number }[]
);

vi.mock("@/lib/sound", async (original) => ({
  ...(await original<typeof import("@/lib/sound")>()),
  createGrainPool: () => ({
    play: (
      voice: import("@/lib/sound").Voice,
      options: import("@/lib/sound").PlayOptions = {}
    ) => {
      played.push({
        freq: voice.layers[0]?.freq[1] ?? 0,
        gain: voice.gain * (options.gain ?? 1),
        delay: options.delay ?? 0,
      });
      return true;
    },
  }),
}));

beforeEach(() => {
  played.length = 0;
});

afterEach(() => {
  delete document.documentElement.dataset.sound;
  delete document.documentElement.dataset.motion;
  vi.useRealTimers();
});

describe("the instruments heard", () => {
  it("strikes a fork against the reference at the pair's ratio", async () => {
    const { strikeFork, FORK_REFERENCE_HZ } =
      await import("@/flavors/ringdown/lib/sound/instruments");
    strikeFork([5, 3], false);
    expect(played.map((p) => p.freq)).toEqual([
      (FORK_REFERENCE_HZ * 3) / 5,
      FORK_REFERENCE_HZ,
    ]);
    played.length = 0;
    // The reference struck: one fork sounds.
    strikeFork([1, 1], true);
    expect(played).toHaveLength(1);
    for (const p of played) expect(p.gain).toBeLessThanOrEqual(0.12);
  });

  it("sings higher for a higher mode of the plate, within its range", async () => {
    const { plateHz } =
      await import("@/flavors/ringdown/lib/sound/instruments");
    expect(plateHz(1, 2)).toBeLessThan(plateHz(3, 5));
    const modes: readonly (readonly [number, number])[] = [
      [1, 2],
      [4, 7],
    ];
    for (const [m, n] of modes) {
      expect(plateHz(m, n)).toBeGreaterThanOrEqual(260);
      expect(plateHz(m, n)).toBeLessThanOrEqual(1800);
    }
  });

  it("ticks the balance's pivot at each turn, dying, within two seconds", async () => {
    const { ringBalance } =
      await import("@/flavors/ringdown/lib/sound/instruments");
    ringBalance(0, 40);
    expect(played.length).toBeGreaterThan(1);
    const delays = played.map((p) => p.delay);
    expect(Math.max(...delays)).toBeLessThanOrEqual(2);
    for (let i = 1; i < played.length; i++) {
      expect(played[i]?.gain ?? 1).toBeLessThan(played[i - 1]?.gain ?? 0);
    }
    played.length = 0;
    // No throw, no tick.
    ringBalance(20, 20);
    expect(played).toHaveLength(0);
  });
});

describe("the way in", () => {
  it("is silent with sound off, by default, and with motion off", async () => {
    const { hear, instrumentsHeard } =
      await import("@/flavors/ringdown/lib/sound/ring");
    const play = vi.fn();
    expect(instrumentsHeard()).toBe(false);
    hear(play);
    document.documentElement.dataset.sound = "on";
    document.documentElement.dataset.motion = "off";
    expect(instrumentsHeard()).toBe(false);
    hear(play);
    await new Promise((r) => setTimeout(r, 0));
    expect(play).not.toHaveBeenCalled();
    document.documentElement.dataset.motion = "on";
    expect(instrumentsHeard()).toBe(true);
    hear(play);
    await vi.waitFor(() => expect(play).toHaveBeenCalledTimes(1));
  });

  it("beats the pendulum's escapement at its period, and stops", async () => {
    vi.useFakeTimers();
    const { beatPendulum, stopBeats } =
      await import("@/flavors/ringdown/lib/sound/ring");
    document.documentElement.dataset.sound = "on";
    document.documentElement.dataset.motion = "on";
    const timeouts = vi.spyOn(globalThis, "setTimeout");
    beatPendulum(1.2, [6, 5, 3, 0]);
    // A tick at each of the three live peaks, a half period apart.
    const at = timeouts.mock.calls.map((c) => Math.round(c[1] ?? 0));
    expect(at).toEqual([300, 900, 1500]);
    const cleared = vi.spyOn(globalThis, "clearTimeout");
    stopBeats();
    expect(cleared).toHaveBeenCalledTimes(3);
  });
});
