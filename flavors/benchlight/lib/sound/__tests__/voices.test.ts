// @vitest-environment jsdom
import { voiceFor, voices } from "@/flavors/benchlight/lib/sound/voices";
import { describe, expect, it } from "vitest";

const el = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  const first = host.firstElementChild;
  if (!first) throw new Error("no element");
  return first;
};

describe("benchlight voices", () => {
  it("has seven quiet voices and no stamp or pencil", () => {
    expect(Object.keys(voices).sort()).toEqual([
      "chime",
      "draught",
      "hang",
      "lamp",
      "pluck",
      "strike",
      "tap",
    ]);
    for (const [name, voice] of Object.entries(voices)) {
      expect(voice.gain).toBeLessThanOrEqual(0.12);
      // The strike is a hum and three ticks: the engine's four sources.
      expect(voice.layers.length).toBeLessThanOrEqual(
        name === "strike" ? 4 : 2
      );
    }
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
