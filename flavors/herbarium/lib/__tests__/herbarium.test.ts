import {
  accession,
  authority,
  barcode,
  catalogue,
  epithetOf,
  floraOf,
  genusOf,
  phenologiesIn,
  roman,
  sheetOf,
} from "@/flavors/herbarium/lib/herbarium";
import { decodeGrowth } from "@/flavors/herbarium/lib/specimen/grow";
import { describe, expect, it } from "vitest";

import type { Project } from "@/lib/data/types";

const project = (patch: Partial<Project>): Project => ({
  id: "p",
  slug: "p",
  name: "Project",
  tagline: "",
  description: [],
  stack: [],
  featured: false,
  status: "maintained",
  year: 2022,
  ...patch,
});

describe("the herbarium's labels", () => {
  it("numbers accessions with the herbarium's code", () => {
    expect(accession("HR", 3)).toBe("HR 00003");
    expect(authority("HR")).toBe("H.R.");
    expect(roman(14)).toBe("XIV");
    expect(roman(2026)).toBe("MMXXVI");
  });

  it("takes the genus from the name and the epithet from the plant that grew", () => {
    expect(genusOf("JioSaavn API (Rust)")).toBe("Jiosaavn");
    expect(genusOf("Three.js Journey")).toBe("Threejs");
    expect(genusOf("!!!")).toBe("Incerta");
    const [entry] = catalogue([project({ status: "wip" })], "HR", 2026);
    expect(entry?.epithet).toBe("nascens");
    expect(entry && epithetOf(entry.params)).toBe("nascens");
  });

  it("names the flora after the town", () => {
    expect(floraOf("Mathura, India")).toBe("Flora of Mathura");
  });

  it("catalogues in the order given, with boards the scene can decode", () => {
    const entries = catalogue(
      [
        project({ slug: "a", name: "Alpha" }),
        project({ slug: "b", name: "Beta", status: "active" }),
      ],
      "HR",
      2026
    );
    expect(entries.map((e) => e.accession)).toEqual(["HR 00001", "HR 00002"]);
    expect(entries.every((e) => decodeGrowth(e.board) !== null)).toBe(true);
    expect(phenologiesIn(entries)).toEqual(["flowering", "leafing"]);
    const sheet = entries[1] && sheetOf(entries[1]);
    expect(sheet).toMatchObject({
      slug: "b",
      n: 2,
      genus: "Beta",
      phenology: "flowering",
    });
  });

  it("prints a stable decorative barcode", () => {
    expect(barcode("HR 00001")).toEqual(barcode("HR 00001"));
    expect(barcode("HR 00001")).not.toEqual(barcode("HR 00002"));
    expect(barcode("HR 00001").every((w) => w >= 1 && w <= 3)).toBe(true);
  });
});
