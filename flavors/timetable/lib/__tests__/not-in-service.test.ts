import {
  notInService,
  orNotInService,
} from "@/flavors/timetable/lib/not-in-service";
import { expect, test } from "vitest";

test("a missing record is titled like the 404", () => {
  expect(orNotInService({})).toBe(notInService);
  expect(orNotInService({ title: "Lipi" })).toEqual({ title: "Lipi" });
});
