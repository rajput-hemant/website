import {
  encodeBoard,
  isReconBoard,
} from "@/flavors/fiducial/lib/chamber/model";
import {
  labelRange,
  readoutOfTrack,
  readoutsFor,
} from "@/flavors/fiducial/lib/chamber/readouts";
import {
  leaderPath,
  spreadTips,
} from "@/flavors/fiducial/lib/chamber/recon-view";
import { describe, expect, it } from "vitest";

const P6 = ["1", "2", "3", "4", "5", "6"];

describe("readoutsFor", () => {
  it("reads one story part per track, then the tools on the rest", () => {
    const r = readoutsFor({ sections: 2, prongs: P6, legs: [], tools: 5 });
    expect(r.map((x) => x.id)).toEqual(["track-1", "track-2", "tools", "beam"]);
    const tools = r.find((x) => x.kind === "tools");
    expect(tools?.tracks).toEqual(["3", "4", "5", "6"]);
    expect(tools?.label).toBe("3 to 6");
  });

  it("deals more parts than tracks in reading order, every track used", () => {
    const r = readoutsFor({
      sections: 5,
      prongs: ["1", "2"],
      legs: [],
      tools: 3,
    });
    const story = r.filter((x) => x.kind === "story");
    expect(story).toHaveLength(2);
    expect(
      story.flatMap((x) => (x.kind === "story" ? x.sections : []))
    ).toEqual([0, 1, 2, 3, 4]);
    // Every prong carries a part, so the tools light them all.
    expect(r.find((x) => x.kind === "tools")?.tracks).toEqual(["1", "2"]);
  });

  it("makes no tools readout when no tools are named, and a V for the legs", () => {
    const r = readoutsFor({
      sections: 1,
      prongs: ["1", "2"],
      legs: ["V+", "V-"],
      tools: 0,
    });
    expect(r.map((x) => x.kind)).toEqual(["story", "beam", "vee"]);
    expect(readoutOfTrack(r)).toEqual({
      "1": "track-1",
      beam: "beam",
      "V+": "vee",
      "V-": "vee",
    });
  });

  it("copes with no sections at all", () => {
    const r = readoutsFor({ sections: 0, prongs: P6, legs: [], tools: 2 });
    expect(r.map((x) => x.id)).toEqual(["tools", "beam"]);
    expect(r[0]?.tracks).toEqual(P6);
  });

  it("prints a range of labels", () => {
    expect(labelRange([])).toBe("");
    expect(labelRange(["4"])).toBe("4");
    expect(labelRange(["3", "4", "5"])).toBe("3 to 5");
  });
});

describe("spreadTips", () => {
  it("parts labels that print over each other, inside the frame", () => {
    const tips = [100, 100, 104, 101, 104, 101, 500, 300];
    spreadTips(tips, 30, 1000, 640);
    for (let i = 0; i < 4; i++)
      for (let j = i + 1; j < 4; j++) {
        const d = Math.hypot(
          (tips[i * 2] ?? 0) - (tips[j * 2] ?? 0),
          (tips[i * 2 + 1] ?? 0) - (tips[j * 2 + 1] ?? 0)
        );
        expect(d).toBeGreaterThanOrEqual(29);
      }
    for (const n of tips) {
      expect(n).toBeGreaterThanOrEqual(20);
      expect(n).toBeLessThanOrEqual(980);
    }
    // One far from the rest is left alone.
    expect(tips.slice(6)).toEqual([500, 300]);
  });

  it("parts two labels side by side up and down, off both tracks", () => {
    // Two tracks ending a few units apart along one line.
    const tips = [527, 330, 561, 329];
    spreadTips(tips, 46, 736, 471);
    expect(tips[0]).toBe(527);
    expect(tips[2]).toBe(561);
    expect(
      Math.hypot(
        (tips[2] ?? 0) - (tips[0] ?? 0),
        (tips[3] ?? 0) - (tips[1] ?? 0)
      )
    ).toBeGreaterThanOrEqual(45);
  });

  it("parts them along their line when the frame's edge holds them", () => {
    const tips = [300, 451, 310, 451];
    spreadTips(tips, 46, 736, 471);
    expect(
      Math.hypot(
        (tips[2] ?? 0) - (tips[0] ?? 0),
        (tips[3] ?? 0) - (tips[1] ?? 0)
      )
    ).toBeGreaterThanOrEqual(45);
  });

  it("leaves labels that are already clear where they are", () => {
    const tips = [100, 100, 200, 100];
    spreadTips(tips, 30, 1000, 640);
    expect(tips).toEqual([100, 100, 200, 100]);
  });
});

describe("leaderPath", () => {
  it("draws a leader only when a label had to move off its track", () => {
    expect(leaderPath([0, 0], [24, 0])).toBe("");
    expect(leaderPath([0, 0], [60, 0])).toMatch(/^M6 0L45 0$/);
  });
});

describe("recon boards", () => {
  const sources = [
    {
      slug: "a",
      name: "",
      status: "active",
      year: 2024,
      stack: 3,
      featured: false,
    },
  ];
  it("marks a board for the reconstruction, and only that one", () => {
    expect(isReconBoard(encodeBoard(sources, 0, "recon"))).toBe(true);
    expect(isReconBoard(encodeBoard(sources, 0))).toBe(false);
    expect(isReconBoard(null)).toBe(false);
    expect(isReconBoard("{not json")).toBe(false);
  });
});
