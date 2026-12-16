import * as React from "react";

import { getProjects, getSiteIdentity } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";

import { imprint, releasesOf, type Release } from "./release";
import { stageRelease, type StageBoard } from "./stage";

/** Every project as a release, in catalogue order, with the label's name. */
export const getCatalogue = React.cache(async () => {
  const [projects, site] = await Promise.all([
    getProjects(),
    getSiteIdentity(),
  ]);
  const ordered = orderProjectsForCatalog(projects);
  const releases = releasesOf(ordered, site.initials);
  return {
    site,
    label: `${imprint(site.initials)} Records`,
    releases,
    projects: ordered,
  };
});

/** The stage's board for a list of releases, showing `current`. */
export function boardOf(
  releases: readonly Release[],
  current: number,
  artist: string,
  initials: string
): StageBoard {
  const letters = imprint(initials);
  return {
    current: Math.max(0, Math.min(releases.length - 1, current)),
    releases: releases.map((r) => stageRelease(r, artist, letters)),
  };
}
