// @vitest-environment jsdom
import { voiceFor, voices } from "@/flavors/almanac/lib/sound/voices";
import { describe, expect, it } from "vitest";

const el = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  const first = host.firstElementChild;
  if (!first) throw new Error("no element");
  return first;
};

describe("almanac voices", () => {
  it("has six hushed voices and no stamp or pencil", () => {
    expect(Object.keys(voices).sort()).toEqual([
      "chime",
      "clamp",
      "quill",
      "seal",
      "shutter",
      "vernier",
    ]);
    for (const voice of Object.values(voices)) {
      expect(voice.gain).toBeLessThanOrEqual(0.12);
      expect(voice.layers.length).toBeLessThanOrEqual(2);
    }
  });

  it("maps links, switches, radios and buttons to their voices", () => {
    expect(voiceFor(el('<a href="/x">x</a>'))).toBe(voices.quill);
    expect(voiceFor(el('<button role="switch"></button>'))).toBe(voices.clamp);
    expect(voiceFor(el('<input type="radio">'))).toBe(voices.clamp);
    expect(voiceFor(el("<button></button>"))).toBe(voices.vernier);
  });

  it("lets an element name its voice, and stays silent for an unknown name", () => {
    expect(voiceFor(el('<button data-voice="chime"></button>'))).toBe(
      voices.chime
    );
    expect(voiceFor(el('<button data-voice="stamp"></button>'))).toBeNull();
  });
});
