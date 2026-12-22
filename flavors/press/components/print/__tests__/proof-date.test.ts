import { describe, expect, it } from "vitest";

import { formatProofDate } from "../../site/proof-date";

describe("formatProofDate", () => {
  it("prints day, month and year with dots", () => {
    const date = new Date(2026, 11, 17);
    expect(formatProofDate(date, "2-digit")).toBe("17.12.26");
    expect(formatProofDate(date, "numeric")).toBe("17.12.2026");
  });
});
