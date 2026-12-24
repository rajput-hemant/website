import {
  billAt,
  billings,
  distinctBills,
  monthAtShare,
  monthIso,
  monthLabel,
  runIn,
  sayBill,
} from "@/flavors/broadside/lib/season";
import { describe, expect, it } from "vitest";

import type { Experience } from "@/lib/data/types";
import { monthIndex } from "@/lib/format";

const role = (
  id: string,
  startDate: string,
  endDate?: string,
  title = "Engineer"
): Experience => ({
  id,
  company: id.toUpperCase(),
  title,
  location: "Remote",
  remote: true,
  employmentType: "full-time",
  startDate,
  ...(endDate !== undefined && { endDate }),
  body: [],
  highlights: [],
});

const now = new Date(2026, 5, 15);
const list = billings(
  [
    role("c", "2024-03-01", undefined, "Lead"),
    role("b", "2023-01-01", "2024-06-01"),
    role("a", "2021-05-01", "2022-08-01"),
  ],
  now
);

describe("billings", () => {
  it("runs a role from its first month to the month after its last", () => {
    const b = list.find((x) => x.id === "b");
    expect(b?.from).toBe(monthIndex("2023-01-01"));
    expect(b?.to).toBe(monthIndex("2024-06-01") + 1);
    expect(b?.current).toBe(false);
  });

  it("runs an ongoing role through this month", () => {
    const c = list.find((x) => x.id === "c");
    expect(c?.to).toBe(monthIndex(now) + 1);
    expect(c?.current).toBe(true);
  });
});

describe("billAt", () => {
  it("names who was playing, the latest to open first", () => {
    expect(billAt(list, monthIndex("2024-04-01")).map((b) => b.id)).toEqual([
      "c",
      "b",
    ]);
  });

  it("counts a role's last month and not the month after", () => {
    expect(billAt(list, monthIndex("2022-08-01")).map((b) => b.id)).toEqual([
      "a",
    ]);
    expect(billAt(list, monthIndex("2022-09-01"))).toEqual([]);
  });
});

describe("months", () => {
  it("writes a month index back as its first day", () => {
    expect(monthIso(monthIndex("2023-03-01"))).toBe("2023-03-01");
    expect(monthIso(monthIndex("2023-12-01"))).toBe("2023-12-01");
    expect(monthLabel(monthIndex("2023-03-01"))).toMatch(/2023/);
  });

  it("finds the month under a share of the axis, never past its ends", () => {
    expect(monthAtShare(0, 100, 10)).toBe(100);
    expect(monthAtShare(0.55, 100, 10)).toBe(105);
    expect(monthAtShare(1, 100, 10)).toBe(109);
    expect(monthAtShare(-3, 100, 10)).toBe(100);
    expect(monthAtShare(Number.NaN, 100, 10)).toBe(100);
    expect(monthAtShare(0.5, 100, 0)).toBe(100);
  });
});

describe("what the bill says", () => {
  it("says how long a role had run by then", () => {
    const a = list.find((x) => x.id === "a");
    if (!a) throw new Error("no a");
    expect(runIn(a, a.from)).toBe("its first month");
    expect(runIn(a, a.from + 13)).toBe("1 yr 2 mos in");
  });

  it("names the month and the parts, or a dark house", () => {
    const m = monthIndex("2024-04-01");
    expect(sayBill(list, m)).toBe(`${monthLabel(m)}: C, Lead; B, Engineer`);
    const gap = monthIndex("2022-10-01");
    expect(sayBill(list, gap)).toBe(
      `${monthLabel(gap)}: no engagement on the bill`
    );
  });
});

describe("distinctBills", () => {
  it("picks one month for each different company on the bill", () => {
    const from = monthIndex("2021-05-01");
    const months = monthIndex(now) - from + 1;
    const keys = distinctBills(list, from, months).map((m) =>
      billAt(list, m)
        .map((b) => b.id)
        .join(" ")
    );
    expect(new Set(keys).size).toBe(keys.length);
    expect([...keys].sort()).toEqual(["", "a", "b", "c", "c b"]);
  });
});
