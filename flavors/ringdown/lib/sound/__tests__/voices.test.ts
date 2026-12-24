// @vitest-environment jsdom
import { voiceFor, voices } from "@/flavors/ringdown/lib/sound/voices";
import { describe, expect, it } from "vitest";

const el = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  const first = host.firstElementChild;
  if (!first) throw new Error("no element");
  return first;
};

describe("ringdown voices", () => {
  it("has six quiet voices and no stamp or pencil", () => {
    expect(Object.keys(voices).sort()).toEqual([
      "chime",
      "draught",
      "hang",
      "lamp",
      "pluck",
      "tap",
    ]);
    for (const voice of Object.values(voices)) {
      expect(voice.gain).toBeLessThanOrEqual(0.12);
      expect(voice.layers.length).toBeLessThanOrEqual(2);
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

  it("leaves an instrument to sound itself, unless motion is off", () => {
    const fork = el('<button data-voice="instrument"></button>');
    document.documentElement.dataset.motion = "on";
    expect(voiceFor(fork)).toBeNull();
    document.documentElement.dataset.motion = "off";
    expect(voiceFor(fork)).toBe(voices.pluck);
    delete document.documentElement.dataset.motion;
  });
});
