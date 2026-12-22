import {
  buildKey,
  walkKey,
  type KeySpecimen,
} from "@/flavors/herbarium/lib/key";
import { describe, expect, it } from "vitest";

const specimen = (
  patch: Partial<KeySpecimen> & { slug: string }
): KeySpecimen => ({
  name: patch.slug,
  phenology: "leafing",
  year: 2022,
  stack: [],
  live: false,
  ...patch,
});

const bed: KeySpecimen[] = [
  specimen({
    slug: "a",
    phenology: "flowering",
    year: 2020,
    stack: ["TypeScript", "React"],
    live: true,
  }),
  specimen({ slug: "b", phenology: "leafing", year: 2021, stack: ["Go"] }),
  specimen({
    slug: "c",
    phenology: "seeding",
    year: 2019,
    stack: ["TypeScript"],
  }),
  specimen({
    slug: "d",
    phenology: "seedling",
    year: 2024,
    stack: ["Rust", "Wasm", "TypeScript"],
    live: true,
  }),
  specimen({
    slug: "e",
    phenology: "flowering",
    year: 2023,
    stack: ["Kotlin"],
  }),
];

/** Every specimen a couplet's leads reach. */
const reach = (key: ReturnType<typeof buildKey>, n: number): string[] => {
  const c = key[n - 1];
  if (!c) return [];
  return [...c.a.slugs, ...c.b.slugs];
};

describe("buildKey", () => {
  it("ends every specimen at exactly one lead", () => {
    const key = buildKey(bed);
    const ends = key.flatMap((c) =>
      [c.a, c.b]
        .filter((lead) => lead.to === null)
        .flatMap((lead) => lead.slugs)
    );
    expect(ends.sort()).toEqual(["a", "b", "c", "d", "e"]);
    for (const c of key) {
      for (const lead of [c.a, c.b]) {
        if (lead.to === null) expect(lead.slugs).toHaveLength(1);
      }
    }
  });

  it("splits each couplet into two non-empty halves of its parent", () => {
    const key = buildKey(bed);
    expect(reach(key, 1).sort()).toEqual(["a", "b", "c", "d", "e"]);
    for (const c of key) {
      expect(c.a.slugs.length).toBeGreaterThan(0);
      expect(c.b.slugs.length).toBeGreaterThan(0);
      for (const lead of [c.a, c.b]) {
        if (lead.to !== null) {
          expect(reach(key, lead.to).sort()).toEqual([...lead.slugs].sort());
          expect(key[lead.to - 1]?.from).toBe(c.n);
        }
      }
    }
  });

  it("numbers couplets depth first, lead a's branch before lead b's", () => {
    const key = buildKey(bed);
    key.forEach((c, i) => expect(c.n).toBe(i + 1));
    const first = key[0];
    if (first?.a.to && first.b.to) expect(first.a.to).toBeLessThan(first.b.to);
  });

  it("is deterministic and never prints a lead that is false", () => {
    expect(buildKey(bed)).toEqual(buildKey(bed));
    const shipping = buildKey(bed)[0];
    expect(shipping?.a.text).toBeTruthy();
  });

  it("splits identical data by name rather than looping", () => {
    const twins = [
      specimen({ slug: "x", name: "Xylo" }),
      specimen({ slug: "y", name: "Yarrow" }),
    ];
    const key = buildKey(twins);
    expect(key).toHaveLength(1);
    expect(key[0]?.a.slugs).toEqual(["x"]);
    expect(key[0]?.a.text).toContain("Yarrow");
  });

  it("has no couplets for one specimen or none", () => {
    expect(buildKey([])).toEqual([]);
    expect(buildKey([specimen({ slug: "solo" })])).toEqual([]);
  });

  it("does not split by year when a specimen is undated", () => {
    const key = buildKey([
      specimen({ slug: "p", year: null, stack: ["A"] }),
      specimen({ slug: "q", year: 2020 }),
    ]);
    expect(key[0]?.a.text).not.toMatch(/Collected/);
  });
});

describe("walkKey", () => {
  it("follows a path to one specimen and ignores a path that does not fit", () => {
    const key = buildKey(bed);
    const all = bed.map((s) => s.slug);
    expect(walkKey(key, [], all).couplet?.n).toBe(1);
    let path: { couplet: number; lead: "a" | "b" }[] = [];
    let state = walkKey(key, path, all);
    while (state.couplet) {
      path = [...path, { couplet: state.couplet.n, lead: "b" }];
      state = walkKey(key, path, all);
    }
    expect(state.slugs).toHaveLength(1);
    expect(walkKey(key, [{ couplet: 99, lead: "a" }], all).slugs).toEqual(all);
  });
});
