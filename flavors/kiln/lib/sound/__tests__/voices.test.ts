// @vitest-environment jsdom
import { voiceFor, voices } from "@/flavors/kiln/lib/sound/voices";
import { describe, expect, it } from "vitest";

const el = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  const first = host.firstElementChild;
  if (!first) throw new Error("no element");
  return first;
};

describe("kiln voices", () => {
  it("has six quiet voices, all fired clay", () => {
    expect(Object.keys(voices).sort()).toEqual([
      "latch",
      "lid",
      "ping",
      "set",
      "tap",
      "wheel",
    ]);
    for (const voice of Object.values(voices)) {
      expect(voice.gain).toBeLessThanOrEqual(0.12);
      expect(voice.layers.length).toBeLessThanOrEqual(2);
    }
  });

  it("maps links, switches and buttons to their voices", () => {
    expect(voiceFor(el('<a href="/x">x</a>'))).toBe(voices.tap);
    expect(voiceFor(el('<button role="switch"></button>'))).toBe(voices.lid);
    expect(voiceFor(el("<button></button>"))).toBe(voices.set);
  });

  it("lets an element name its voice, and stays silent for an unknown name", () => {
    expect(voiceFor(el('<button data-voice="ping"></button>'))).toBe(
      voices.ping
    );
    expect(voiceFor(el('<button data-voice="stamp"></button>'))).toBeNull();
  });
});
