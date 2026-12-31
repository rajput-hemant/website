// @vitest-environment jsdom
import {
  lightingVoice,
  voiceFor,
  voices,
} from "@/flavors/benchlight/lib/sound/voices";
import { describe, expect, it } from "vitest";

const el = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  const first = host.firstElementChild;
  if (!first) throw new Error("no element");
  return first;
};

describe("benchlight voices", () => {
  it("has eight quiet voices and no stamp or pencil", () => {
    expect(Object.keys(voices).sort()).toEqual([
      "chime",
      "draught",
      "hang",
      "lamp",
      "pluck",
      "strike",
      "tap",
      "warm",
    ]);
    for (const [name, voice] of Object.entries(voices)) {
      expect(voice.gain).toBeLessThanOrEqual(0.12);
      // The strike is a knock, a hum and a tick: one of four sources spare.
      expect(voice.layers.length).toBeLessThanOrEqual(
        name === "strike" ? 3 : 2
      );
    }
  });

  it("strikes for neon and only warms for mercury", () => {
    expect(lightingVoice(["mercury-clear", "neon-clear"])).toBe("strike");
    expect(lightingVoice(["mercury-clear", "mercury-warm"])).toBe("warm");
    expect(voices.warm.layers).toHaveLength(1);
  });

  it("maps links, switches and buttons to their voices", () => {
    expect(voiceFor(el('<a href="/x">x</a>'))).toBe(voices.tap);
    expect(voiceFor(el('<button role="switch"></button>'))).toBe(voices.lamp);
    expect(voiceFor(el("<button></button>"))).toBe(voices.pluck);
  });

  it("lets an element name its voice, and stays silent for an unknown name", () => {
    expect(voiceFor(el('<button data-voice="chime"></button>'))).toBe(
      voices.chime
    );
    expect(voiceFor(el('<button data-voice="stamp"></button>'))).toBeNull();
  });
});
