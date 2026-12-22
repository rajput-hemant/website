import {
  MARKS_KEY,
  parseMarks,
  toggleMark,
} from "@/flavors/darkroom/lib/marks";
import { afterEach, describe, expect, it, vi } from "vitest";

describe("parseMarks", () => {
  it("reads the slugs a reader crossed", () => {
    expect(parseMarks('["calculator","lipi"]')).toEqual(["calculator", "lipi"]);
  });

  it("drops anything that is not a slug", () => {
    expect(parseMarks('["calculator",3,null]')).toEqual(["calculator"]);
  });

  it("treats a missing or malformed value as no marks", () => {
    expect(parseMarks(null)).toEqual([]);
    expect(parseMarks("{not json")).toEqual([]);
    expect(parseMarks('{"a":1}')).toEqual([]);
  });
});

describe("toggleMark", () => {
  it("crosses a frame, then rubs the cross out", () => {
    const once = toggleMark([], "lipi");
    expect(once).toEqual(["lipi"]);
    expect(toggleMark(once, "lipi")).toEqual([]);
  });
});

describe("the stored marks", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("keeps marks in localStorage and tells listeners", async () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    });
    const marks = await import("@/flavors/darkroom/lib/marks");
    const heard = vi.fn();
    const stop = marks.subscribeMarks(heard);
    marks.writeMarks(["calculator"]);
    expect(store.get(MARKS_KEY)).toBe('["calculator"]');
    expect(marks.readMarks()).toEqual(["calculator"]);
    expect(heard).toHaveBeenCalledTimes(1);
    stop();
    marks.writeMarks([]);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("still works for the visit when storage throws", async () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    });
    const marks = await import("@/flavors/darkroom/lib/marks");
    expect(marks.readMarks()).toEqual([]);
    marks.writeMarks(["lipi"]);
    expect(marks.readMarks()).toEqual(["lipi"]);
  });
});
