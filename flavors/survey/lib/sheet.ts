import "server-only";

import * as React from "react";
import { buildRelief } from "@/flavors/survey/lib/relief";

import { getExperience, getProjects } from "@/lib/data";
import { pad2 } from "@/lib/format";

/** The sheet, laid out once per render from the real roles and projects. */
export const getRelief = React.cache(async () => {
  const [experience, projects] = await Promise.all([
    getExperience(),
    getProjects(),
  ]);
  return buildRelief(experience, projects);
});

/** "Sheet 26": this edition's sheet number is the year it was revised. */
export const sheetNumber = () =>
  `Sheet ${pad2(new Date().getFullYear() % 100)}`;
