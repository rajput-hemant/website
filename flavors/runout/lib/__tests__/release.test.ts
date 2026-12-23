import {
  allTracks,
  bandsFor,
  cleanStack,
  cleanYear,
  hash,
  imprint,
  labelName,
  pressing,
  publicHost,
  RECORD,
  releaseBySlug,
  releasesOf,
  roleYears,
  tracksOf,
  yearsSpan,
} from "@/flavors/runout/lib/release";
import { describe, expect, it } from "vitest";

import type { Project } from "@/lib/data/types";

const project = (patch: Partial<Project> = {}): Project => ({
  id: "p1",
  slug: "lipi",
  name: "Lipi",
  tagline: "A script converter",
  description: [],
  stack: ["TypeScript", "React", "Rust"],
  featured: true,
  status: "wip",
  year: 2024,
  ...patch,
});

/** Data from a CMS can carry a status this edition never heard of. */
function unknownStatus(p: Project): Project {
  Reflect.set(p, "status", "retired");
  return p;
}

describe("releases", () => {
  it("numbers the catalogue from 1001 under the owner's imprint", () => {
    const [a, b] = releasesOf([project(), project({ slug: "b" })], "HR");
    expect(a?.catalogue).toBe("HR 1001");
    expect(b?.catalogue).toBe("HR 1002");
    expect(a?.key).toBe("r1001");
    expect(a?.matrix.A).toMatch(/^HR 1001 A /);
    expect(a?.matrix.B).toMatch(/^HR 1001 B /);
  });

  it("is deterministic: the same project presses the same record", () => {
    const one = releasesOf([project()], "HR");
    const two = releasesOf([project()], "HR");
    expect(one).toEqual(two);
    const [r] = one;
    if (!r) throw new Error("no release");
    expect(bandsFor(r.tracks.A, r.seed)).toEqual(bandsFor(r.tracks.A, r.seed));
  });

  it("splits the stack into two sides, A taking the odd one", () => {
    const sides = tracksOf(["a", "b", "c"]);
    expect(sides.A.map((t) => t.code)).toEqual(["A1", "A2"]);
    expect(sides.B.map((t) => t.code)).toEqual(["B1"]);
    expect(allTracks({ tracks: sides })).toHaveLength(3);
  });

  it("survives odd data: empty stack, unknown status, bad year, blank and unicode slugs", () => {
    const odd = releasesOf(
      [
        unknownStatus(
          project({ slug: "", name: "  ", stack: [], year: Number.NaN })
        ),
        project({ slug: "日本語-🎛️", name: "Ünïcødé 🎛️", year: null }),
      ],
      ""
    );
    const [blank, unicode] = odd;
    expect(blank?.title).toBe("Untitled");
    expect(blank?.catalogue).toBe("RO 1001");
    expect(blank?.pressing.word).toBe("Unlisted");
    expect(blank?.year).toBeNull();
    expect(blank?.tracks).toEqual({ A: [], B: [] });
    expect(unicode?.slug).toBe("日本語-🎛️");
    expect(unicode?.key).toBe("r1002");
    expect(releaseBySlug(odd, "日本語-🎛️")).toBe(unicode);
    expect(releaseBySlug(odd, "missing")).toBeNull();
  });

  it("cleans stacks and years", () => {
    expect(cleanStack(["a", " a ", "", "  ", "b"])).toEqual(["a", "b"]);
    expect(cleanStack("nope")).toEqual([]);
    expect(cleanYear("2021")).toBe(2021);
    expect(cleanYear("MMXXI")).toBeNull();
    expect(cleanYear(0)).toBeNull();
    expect(cleanYear(2021.5)).toBeNull();
  });

  it("names every pressing state and falls back for unknown ones", () => {
    expect(pressing("active").word).toBe("In print");
    expect(pressing("archived").live).toBe(false);
    expect(pressing(undefined).word).toBe("Unlisted");
    expect(pressing("toString").word).toBe("Unlisted");
  });

  it("takes imprint letters from initials, unicode included", () => {
    expect(imprint("hr")).toBe("HR");
    expect(imprint("  ")).toBe("RO");
    expect(imprint("É.")).toBe("É");
    expect(labelName("ab")).toBe("AB Records");
    expect(labelName("")).toBe("RO Records");
  });

  it("hashes stably", () => {
    expect(hash("lipi")).toBe(hash("lipi"));
    expect(hash("lipi")).not.toBe(hash("lipl"));
  });
});

describe("bands", () => {
  it("fills the program area inside out, without overlap", () => {
    const tracks = tracksOf(["TypeScript", "React", "Go", "a"]).A;
    const bands = bandsFor(tracks, 7);
    expect(bands).toHaveLength(2);
    const [outer, inner] = bands;
    expect(outer?.outer).toBeCloseTo(RECORD.programOuter);
    expect(inner?.inner).toBeCloseTo(RECORD.programInner);
    expect((outer?.inner ?? 0) - (inner?.outer ?? 0)).toBeCloseTo(RECORD.land);
  });

  it("cuts a blank side as one smooth band", () => {
    const [band] = bandsFor([], 1);
    expect(band?.level).toBe(0);
    expect(band?.track).toBe(-1);
  });

  it("caps a long stack and merges the rest into the last band", () => {
    const names = Array.from({ length: 40 }, (_, i) => `tool-${i}`);
    const bands = bandsFor(tracksOf(names).A, 3);
    expect(bands).toHaveLength(RECORD.maxBands);
    for (const band of bands) expect(band.outer).toBeGreaterThan(band.inner);
  });
});

describe("discography years", () => {
  const today = new Date("2026-06-01");

  it("spans a finished role and a current one", () => {
    expect(
      roleYears({ startDate: "2019-03-01", endDate: "2021-12-01" }, today)
    ).toEqual({ from: 2019, to: 2021, current: false });
    expect(roleYears({ startDate: "2024-01-01" }, today)).toEqual({
      from: 2024,
      to: 2026,
      current: true,
    });
  });

  it("gives one year for zero duration or unreadable dates", () => {
    expect(
      roleYears({ startDate: "2020-05-01", endDate: "2020-05-01" }, today)
    ).toEqual({ from: 2020, to: 2020, current: false });
    expect(roleYears({ startDate: "soon", endDate: "later" }, today).from).toBe(
      2026
    );
    expect(
      roleYears({ startDate: "2022-01-01", endDate: "2020-01-01" }, today)
    ).toEqual({ from: 2022, to: 2022, current: false });
  });

  it("spells spans", () => {
    expect(yearsSpan(2020, 2020)).toBe("2020");
    expect(yearsSpan(2020, null)).toBe("2020 to now");
    expect(yearsSpan(2019, 2021)).toBe("2019 to 2021");
  });
});

describe("publicHost", () => {
  it("gives a public host without the scheme or www", () => {
    expect(publicHost("https://www.example.com/path")).toBe("example.com");
    expect(publicHost("https://example.dev")).toBe("example.dev");
  });

  it("is null for local, bare IP and broken URLs", () => {
    expect(publicHost("http://localhost:3000")).toBeNull();
    expect(publicHost("http://127.0.0.1:3000")).toBeNull();
    expect(publicHost("http://[::1]:3000")).toBeNull();
    expect(publicHost("http://studio.local")).toBeNull();
    expect(publicHost("http://intranet")).toBeNull();
    expect(publicHost("not a url")).toBeNull();
  });
});
