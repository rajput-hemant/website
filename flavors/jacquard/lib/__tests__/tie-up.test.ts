import { loomDraft, names } from "@/flavors/jacquard/lib/tie-up";
import { describe, expect, it } from "vitest";

import { experience } from "@/content/fallback/experience";
import { skills } from "@/content/fallback/skills";

describe("names", () => {
  it("matches whole words and whole names only", () => {
    expect(names("Built with Next.js and React", "Next.js")).toBe(true);
    expect(names("Built with React Native", "React")).toBe(true);
    expect(names("Going places", "Go")).toBe(false);
    expect(names("Rusty", "Rust")).toBe(false);
    expect(names("anything", "")).toBe(false);
  });
});

describe("loomDraft", () => {
  const draft = loomDraft(skills, experience);

  it("threads every skill on its group's shaft", () => {
    const total = skills.reduce((n, group) => n + group.items.length, 0);
    expect(draft.ends).toHaveLength(total);
    expect(draft.shafts).toHaveLength(skills.length);
    expect(draft.ends[0]?.shaft).toBe(0);
    expect(draft.ends.at(-1)?.shaft).toBe(skills.length - 1);
  });

  it("presses the treadles oldest role first", () => {
    const starts = draft.treadles.map((t) => t.role.startDate);
    expect(starts).toEqual([...starts].sort());
    expect(draft.treadles).toHaveLength(experience.length);
  });

  it("ties a role only to the groups its own words name", () => {
    const zunta = draft.treadles.find((t) => t.role.id === "zunta");
    const frontend = skills.findIndex((g) => g.id === "frontend");
    const backend = skills.findIndex((g) => g.id === "backend");
    // "spans the frontend and the backend systems behind it"
    expect(zunta?.lifts).toEqual(expect.arrayContaining([frontend, backend]));
  });

  it("weaves the drawdown from the tie-up: a lifted shaft lifts all its ends", () => {
    draft.treadles.forEach((treadle, row) => {
      draft.ends.forEach((end, i) => {
        expect(draft.drawdown[row]?.[i]).toBe(
          treadle.lifts.includes(end.shaft)
        );
      });
    });
  });
});
