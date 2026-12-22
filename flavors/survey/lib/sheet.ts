import "server-only";

import * as React from "react";
import { buildRelief } from "@/flavors/survey/lib/relief";

import { getChangelog, getExperience, getNow, getProjects } from "@/lib/data";
import type { IsoDate } from "@/lib/data/types";
import { parseIsoDate } from "@/lib/format";
import { pad2 } from "@/lib/pad2";

/** The sheet, laid out once per render from the real roles and projects. */
export const getRelief = React.cache(async () => {
  const [experience, projects] = await Promise.all([
    getExperience(),
    getProjects(),
  ]);
  return buildRelief(experience, projects);
});

/**
 * When the sheet was last revised: the newest date among the now page and
 * the revision log, never today's date, so "revised" is a fact.
 */
export const getRevised = React.cache(async (): Promise<IsoDate> => {
  const [now, changelog] = await Promise.all([getNow(), getChangelog()]);
  return [now.updatedAt, ...changelog.map((entry) => entry.date)].reduce(
    (a, b) => (b > a ? b : a)
  );
});

/** "Sheet 26": this edition's sheet number is the year it was revised. */
export const sheetNumber = (revised?: IsoDate) =>
  `Sheet ${pad2((revised ? parseIsoDate(revised).year : new Date().getFullYear()) % 100)}`;
