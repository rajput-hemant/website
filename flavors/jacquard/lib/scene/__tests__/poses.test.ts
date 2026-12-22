import {
  asSceneRoute,
  cellAt,
  decodeWeave,
  draftWeave,
  drawdownWeave,
  encodeWeave,
  hotIds,
  ID_CHARS,
  logFloats,
  logWeave,
  MAX_IDS,
  OTHER,
  poses,
  questionWeave,
  scrollWoven,
  threadWeave,
  trialWeave,
  twillWeave,
} from "@/flavors/jacquard/lib/scene/poses";
import { loomDraft } from "@/flavors/jacquard/lib/tie-up";
import { buildDraft, loomThreads, pickFor } from "@/flavors/jacquard/lib/weave";
import { describe, expect, it } from "vitest";

import { changelog } from "@/content/fallback/changelog";
import { experience } from "@/content/fallback/experience";
import { projects } from "@/content/fallback/projects";
import { skills } from "@/content/fallback/skills";
import { labExperiments } from "@/content/lab";
import type { Project } from "@/lib/data/types";

const draft = buildDraft(projects);

describe("poses", () => {
  it("narrows any route to one of ours", () => {
    expect(asSceneRoute("work")).toBe("work");
    expect(asSceneRoute("drawer-3")).toBe("home");
    expect(asSceneRoute("toString")).toBe("home");
  });

  it("breaks an end only on the 404", () => {
    const broken = Object.entries(poses).filter(([, pose]) => pose.broken);
    expect(broken.map(([route]) => route)).toEqual(["notfound"]);
  });
});

describe("draftWeave", () => {
  const weave = draftWeave(draft);

  it("is the draft: ends across, one row per pick", () => {
    expect(weave.w).toBe(29);
    expect(weave.h).toBe(9);
    expect(weave.cells).toHaveLength(29 * 9);
    // Infinitunes raises Next.js, end 0.
    expect(cellAt(weave, 0, 0)).toBe(0);
    // leetcode (pick 2) does not.
    expect(cellAt(weave, 0, 1)).toBe(-1);
  });

  it("round-trips through the board attribute", () => {
    expect(decodeWeave(encodeWeave(weave))).toEqual(weave);
  });

  it("lights a pick's ends in every row", () => {
    const jio = pickFor(draft, "jiosaavn-api");
    const hot = hotIds(weave, `pick:${jio?.index ?? -1}`);
    expect([...hot].sort((a, b) => a - b)).toEqual(jio?.ends);
    expect(hotIds(weave, "end:4")).toEqual(new Set([4]));
    expect(hotIds(weave, null).size).toBe(0);
  });
});

describe("decodeWeave", () => {
  it.each([
    ["missing", null],
    ["not JSON", "{"],
    ["the wrong shape", JSON.stringify({ w: 2, h: 1 })],
    [
      "cells of the wrong length",
      JSON.stringify({ w: 2, h: 2, ids: [], kinds: [], rows: [], cells: "." }),
    ],
  ])("rejects a board that is %s", (_label, value) => {
    expect(decodeWeave(value)).toBeNull();
  });
});

describe("other weaves", () => {
  it("weaves a project's twill from its pick alone", () => {
    const weave = twillWeave(draft, pickFor(draft, "shellai"));
    const raised = [...weave.cells].filter((c) => c !== ".");
    expect(raised).toHaveLength(2 * 29);
  });

  it("weaves one row per role, and one per log entry", () => {
    const threads = threadWeave(loomThreads(experience, new Date(2026, 8, 27)));
    expect(threads.h).toBe(6);
    expect(threads.rows[0]).toBe("role:zunta");
    expect(decodeWeave(encodeWeave(threads))).not.toBeNull();
    const log = logWeave(changelog);
    expect(log.h).toBe(Math.min(32, changelog.length));
  });
});

describe("dyed weaves", () => {
  it("leaves the draft in loom state and dyes the pages about kinds", () => {
    expect(draftWeave(draft).dyed).toBe(false);
    expect(draftWeave(draft, true).dyed).toBe(true);
    expect(twillWeave(draft, pickFor(draft, "shellai")).dyed).toBe(true);
    expect(logWeave(changelog).dyed).toBe(true);
    expect(drawdownWeave(loomDraft(skills, experience)).dyed).toBe(true);
  });

  it("keeps `dyed` through the board attribute, defaulting to loom state", () => {
    const weave = logWeave(changelog);
    expect(decodeWeave(encodeWeave(weave))?.dyed).toBe(true);
    const { dyed: _dyed, ...old } = weave;
    expect(decodeWeave(JSON.stringify(old))?.dyed).toBe(false);
  });
});

describe("logWeave", () => {
  it("weaves each entry in its category's yarn and float, not a checkerboard", () => {
    const weave = logWeave(changelog);
    changelog.slice(0, weave.h).forEach((entry, y) => {
      const [up, down] = logFloats[entry.category];
      const row = Array.from({ length: weave.w }, (_, x) =>
        cellAt(weave, x, y)
      );
      const raised = row.filter((id) => id >= 0);
      expect(raised.length).toBeGreaterThan(0);
      // Every raised cell is this category's yarn id.
      expect(new Set(raised).size).toBe(1);
      expect(weave.ids[raised[0] ?? -1]).toMatch(/^yarn:/);
      // The float: `up` of every `up + down` ends are raised.
      expect(raised.length).toBe(
        Array.from(
          { length: weave.w },
          (_, x) => (x + y) % (up + down) < up
        ).filter(Boolean).length
      );
    });
  });

  it("answers to the category chips' yarn ids", () => {
    const weave = logWeave(changelog);
    expect(hotIds(weave, "yarn:lang").size).toBe(1);
  });
});

describe("drawdownWeave", () => {
  const loom = loomDraft(skills, experience);
  const weave = drawdownWeave(loom);
  const total = skills.reduce((n, group) => n + group.items.length, 0);

  it("threads every skill, beyond the old 36-id cap", () => {
    expect(total).toBeGreaterThan(36);
    expect(weave.w).toBe(total);
    expect(weave.h).toBe(experience.length);
  });

  it("is the drawdown, cell for cell", () => {
    loom.drawdown.forEach((row, y) =>
      row.forEach((up, x) => expect(cellAt(weave, x, y) >= 0).toBe(up))
    );
  });

  it("lights a skill from its name and a role's pick from its entry", () => {
    expect(hotIds(weave, "skill:typescript").size).toBe(1);
    const proghit = loom.treadles.findIndex((t) => t.role.id === "proghit");
    const raised = loom.drawdown[proghit]?.filter(Boolean).length;
    expect(hotIds(weave, "role:proghit").size).toBe(raised);
  });
});

describe("questionWeave and trialWeave", () => {
  it("weaves one pick per question, answered ones in woad", () => {
    const weave = questionWeave([
      { id: "a", answered: true },
      { id: "b", answered: false },
    ]);
    expect(weave.h).toBe(2);
    expect(weave.kinds).toEqual([0, 3]);
    expect(hotIds(weave, "question:b").has(1)).toBe(true);
  });

  it("weaves the trials loose", () => {
    const weave = trialWeave(labExperiments);
    const raised = [...weave.cells].filter((c) => c !== ".").length;
    expect(raised).toBeGreaterThan(0);
    expect(raised / weave.cells.length).toBeLessThan(0.45);
  });
});

describe("the id alphabet", () => {
  it("keeps more than 36 ends of a large draft on the cloth", () => {
    const big: Project[] = [
      {
        ...projects[0],
        id: "big",
        slug: "big",
        stack: Array.from({ length: 50 }, (_, i) => `Tool ${i}`),
      },
    ].filter((p): p is Project => !!p.name);
    const weave = draftWeave(buildDraft(big));
    expect(weave.w).toBe(50);
    expect(cellAt(weave, 49, 0)).toBe(49);
    expect(MAX_IDS).toBe(ID_CHARS.length);
    expect(new Set(ID_CHARS).size).toBe(MAX_IDS);
  });
});

describe("more ids than the alphabet", () => {
  const huge = (n: number): Project[] =>
    [
      {
        ...projects[0],
        id: "huge",
        slug: "huge",
        stack: Array.from({ length: n }, (_, i) => `Tool ${i}`),
      },
    ].filter((p): p is Project => !!p.name);

  it("folds the ends past the last slot into an other thread, dropping none", () => {
    const weave = draftWeave(buildDraft(huge(90)));
    expect(weave.w).toBe(90);
    expect(weave.ids).toHaveLength(MAX_IDS);
    expect(weave.ids.at(-1)).toBe(OTHER);
    expect(weave.folded).toHaveLength(90 - (MAX_IDS - 1));
    // Every raised end still weaves: the 63rd keeps its slot, the rest share the last.
    expect(cellAt(weave, MAX_IDS - 2, 0)).toBe(MAX_IDS - 2);
    for (let x = MAX_IDS - 1; x < 90; x++) {
      expect(cellAt(weave, x, 0)).toBe(MAX_IDS - 1);
    }
    expect([...weave.cells].every((c) => c !== ".")).toBe(true);
  });

  it("lights the other thread when a folded end is pointed at", () => {
    const weave = draftWeave(buildDraft(huge(90)));
    expect([...hotIds(weave, "end:80")]).toEqual([MAX_IDS - 1]);
    expect([...hotIds(weave, "end:3")]).toEqual([3]);
    const back = decodeWeave(encodeWeave(weave));
    expect(back?.folded).toEqual(weave.folded);
  });

  it("keeps every question past 64 on the board", () => {
    const qs = Array.from({ length: 70 }, (_, i) => ({
      id: `q${i}`,
      answered: i % 2 === 0,
    }));
    const weave = questionWeave(qs);
    expect(weave.h).toBe(70);
    expect(weave.rows).toHaveLength(70);
    expect(weave.ids).toHaveLength(MAX_IDS);
    expect(hotIds(weave, "question:q69").size).toBeGreaterThan(0);
  });

  it("leaves a weave within the alphabet unfolded", () => {
    const weave = draftWeave(buildDraft(projects));
    expect(weave.folded).toEqual([]);
    expect(weave.ids).not.toContain(OTHER);
  });
});

describe("scrollWoven", () => {
  it("weaves whole picks, a tenth before reading and all of it at the foot", () => {
    expect(scrollWoven(0, 58)).toBeCloseTo(6 / 58, 6);
    expect(scrollWoven(1, 58)).toBe(1);
    const half = scrollWoven(0.5, 58) * 58;
    expect(Number.isInteger(Math.round(half * 1e6) / 1e6)).toBe(true);
    expect(scrollWoven(-1, 10)).toBe(scrollWoven(0, 10));
    expect(scrollWoven(2, 10)).toBe(1);
  });

  it("never goes backwards as the reader goes down", () => {
    let last = 0;
    for (let p = 0; p <= 1; p += 0.01) {
      const woven = scrollWoven(p, 40);
      expect(woven).toBeGreaterThanOrEqual(last);
      last = woven;
    }
  });

  it("is only the project page's way of weaving", () => {
    const scrolled = Object.entries(poses).filter(([, pose]) => pose.scrolled);
    expect(scrolled.map(([route]) => route)).toEqual(["project"]);
  });
});
