import { describe, expect, it } from "vitest";

import type { SearchEntry } from "@/lib/command/types";

import { inSheetOrder } from "../sheet-order";

const page = (href: string, title: string): SearchEntry => ({
  id: `page:${href}`,
  title,
  group: "Pages",
  href,
  keywords: [],
});

describe("inSheetOrder", () => {
  it("lists the pages in sheet order, named as the header names them", () => {
    const items = inSheetOrder([
      page("/", "Home"),
      page("/work", "Work"),
      page("/projects", "Projects"),
      page("/now", "Now"),
      page("/changelog", "Changelog"),
      page("/about", "About"),
      page("/resume", "Resume"),
      page("/ask", "Ask"),
      page("/lab", "Lab"),
    ]);
    expect(items.map((item) => item.title)).toEqual([
      "Home",
      "Projects",
      "Experience",
      "Lab",
      "About",
      "Now",
      "Log",
      "Ask",
      "Resume",
    ]);
    expect(items[2]?.subtitle).toBe("Sheet 03 / Press log");
    expect(items[0]?.subtitle).toBe("Sheet 01 / Title sheet");
  });
});
