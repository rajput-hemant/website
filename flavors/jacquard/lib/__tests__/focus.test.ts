import {
  endText,
  pinFrom,
  pinKey,
  raises,
  readout,
  sameFocus,
  sceneId,
  summarize,
} from "@/flavors/jacquard/lib/focus";
import { buildDraft } from "@/flavors/jacquard/lib/weave";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback/projects";

const summary = summarize(buildDraft(projects));

describe("readout", () => {
  it("describes a pick and the ends it raises", () => {
    expect(readout(summary, { type: "pick", i: 3 })).toBe(
      "Pick 04 · JioSaavn API, 2023 · 3 ends raised: TypeScript, Hono, Bun."
    );
  });

  it("describes an end and every pick it is raised in", () => {
    expect(readout(summary, { type: "end", i: 1 })).toMatch(
      /^End 02 · TypeScript · Language · raised in 4 of 9 picks: Infinitunes, JioSaavn API, Lipi, rajputhemant\.me\.$/
    );
  });

  it("rests without a focus", () => {
    expect(readout(summary, null)).toBeNull();
    expect(readout(summary, { type: "pick", i: 99 })).toBeNull();
  });
});

describe("focus helpers", () => {
  it("compares, names and raises", () => {
    expect(sameFocus({ type: "end", i: 1 }, { type: "end", i: 1 })).toBe(true);
    expect(sameFocus({ type: "end", i: 1 }, { type: "pick", i: 1 })).toBe(
      false
    );
    expect(sameFocus(null, null)).toBe(true);
    expect(sceneId({ type: "pick", i: 2 })).toBe("pick:2");
    expect(sceneId(null)).toBeNull();
    expect(raises(summary, { type: "pick", i: 0 }, 0)).toBe(true);
    expect(raises(summary, { type: "end", i: 5 }, 5)).toBe(true);
    expect(raises(summary, null, 5)).toBe(false);
  });
});

describe("endText", () => {
  it("names the end the warp slider is on", () => {
    expect(endText(summary, 0)).toBe(
      `End 01 of ${summary.ends.length}, Next.js, Interface`
    );
    expect(endText(summary, 999)).toBe("");
  });
});

describe("a kept pick across pages", () => {
  it("is remembered by project name and found again in the same draft", () => {
    const key = pinKey(summary, { type: "pick", i: 2 });
    expect(key).toBe(summary.picks[2]?.name);
    expect(pinFrom(summary, key)).toEqual({ type: "pick", i: 2 });
  });

  it("finds the pick by name when the rows are in another order", () => {
    const key = pinKey(summary, { type: "pick", i: 1 });
    const reversed = { ...summary, picks: [...summary.picks].reverse() };
    const found = pinFrom(reversed, key);
    expect(found?.type).toBe("pick");
    expect(found && reversed.picks[found.i]?.name).toBe(key);
  });

  it("keeps nothing for an end, no key, or a project not in this draft", () => {
    expect(pinKey(summary, { type: "end", i: 0 })).toBeNull();
    expect(pinKey(summary, null)).toBeNull();
    expect(pinFrom(summary, null)).toBeNull();
    expect(pinFrom(summary, "Not a project")).toBeNull();
  });
});
