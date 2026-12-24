import {
  bySize,
  byYear,
  conditionNote,
  frameWidth,
  LIGHTS,
  nearestSlot,
  railSlots,
  rehang,
} from "@/flavors/enfilade/lib/hang";
import { describe, expect, test } from "vitest";

describe("the picture rail", () => {
  test("a frame is wider for a longer stack, 1 to 2", () => {
    expect(frameWidth(0)).toBe(1);
    expect(frameWidth(9)).toBe(2);
    expect(frameWidth(30)).toBe(2);
    expect(frameWidth(-2)).toBe(1);
  });

  test("places fill the rail with even gaps at the ends and between", () => {
    const slots = railSlots([1, 2, 1], 0.5);
    const total = 4 + 0.5 * 4;
    expect(slots[0]?.left).toBeCloseTo((0.5 / total) * 100);
    expect(slots[1]?.width).toBeCloseTo((2 / total) * 100);
    const last = slots[2];
    expect((last?.left ?? 0) + (last?.width ?? 0)).toBeCloseTo(
      100 - (0.5 / total) * 100
    );
    expect(railSlots([])).toEqual([]);
  });

  test("a rehang moves one frame and closes up the rest", () => {
    expect(rehang(["a", "b", "c", "d"], 0, 3)).toEqual(["b", "c", "d", "a"]);
    expect(rehang(["a", "b", "c", "d"], 3, 1)).toEqual(["a", "d", "b", "c"]);
    expect(rehang(["a", "b"], 1, 9)).toEqual(["a", "b"]);
    expect(rehang(["a", "b"], 5, 0)).toEqual(["a", "b"]);
  });

  test("a dropped frame takes the place whose centre is nearest", () => {
    const slots = railSlots([1, 1, 1, 1]);
    expect(nearestSlot(slots, 0)).toBe(0);
    expect(nearestSlot(slots, 60)).toBe(2);
    expect(nearestSlot(slots, 100)).toBe(3);
  });

  test("hangs by year (undated last) and by size keep ties in catalogue order", () => {
    const works = [
      { n: 1, year: 2023, tools: 3 },
      { n: 2, year: null, tools: 8 },
      { n: 3, year: 2021, tools: 3 },
      { n: 4, year: 2023, tools: 5 },
    ];
    expect(byYear(works).map((w) => w.n)).toEqual([3, 1, 4, 2]);
    expect(bySize(works).map((w) => w.n)).toEqual([2, 4, 1, 3]);
  });
});

describe("the light table", () => {
  const study = {
    title: "Signature field",
    year: 2026,
    tags: ["WebGL", "GLSL", "Typography"],
    status: "Live",
    label: "The word drawn as particles.",
    hint: "Move your pointer over the word.",
  };

  test("each light reads a different part of the record", () => {
    const notes = LIGHTS.map((l) => conditionNote(study, l.id));
    expect(new Set(notes).size).toBe(4);
    expect(notes[0]).toBe("Signature field, 2026, as it hangs: live.");
    expect(notes[1]).toContain(study.hint);
    expect(notes[2]).toContain(study.label);
    expect(notes[3]).toBe(
      "Under ultraviolet the media fluoresce: WebGL, GLSL and Typography."
    );
    expect(conditionNote({ ...study, tags: [] }, "ultraviolet")).toContain(
      "nothing"
    );
  });

  test("the number keys are 1 to 4 in order", () => {
    expect(LIGHTS.map((l) => l.key)).toEqual(["1", "2", "3", "4"]);
  });
});
