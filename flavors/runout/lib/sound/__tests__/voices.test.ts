// @vitest-environment jsdom
import {
  onToggle,
  surface,
  voiceFor,
  voices,
} from "@/flavors/runout/lib/sound/voices";
import { describe, expect, it } from "vitest";

const el = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  const first = host.firstElementChild;
  if (!first) throw new Error("no element");
  return first;
};

describe("run-out voices", () => {
  it("keeps every voice quiet and the surface noise barely there", () => {
    for (const voice of Object.values(voices)) {
      expect(voice.gain).toBeLessThanOrEqual(0.12);
      expect(voice.layers.length).toBeLessThanOrEqual(2);
    }
    expect(surface.gain).toBeLessThan(0.03);
  });

  it("maps links, switches and buttons to their voices", () => {
    expect(voiceFor(el('<a href="/x">x</a>'))).toBe(voices.touch);
    expect(voiceFor(el('<button role="switch"></button>'))).toBe(voices.felt);
    expect(voiceFor(el("<button></button>"))).toBe(voices.press);
    expect(onToggle()).toBe(voices.sleeve);
  });

  it("lets an element name its voice, and stays silent for an unknown name", () => {
    expect(voiceFor(el('<a data-voice="sleeve" href="/">x</a>'))).toBe(
      voices.sleeve
    );
    expect(voiceFor(el('<button data-voice="tick"></button>'))).toBeNull();
    expect(voiceFor(el('<button data-voice="toString"></button>'))).toBeNull();
  });
});
