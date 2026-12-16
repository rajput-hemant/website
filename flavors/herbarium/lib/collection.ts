import "server-only";

import { getProfile, getProjects, getSiteIdentity } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";

import { catalogue, floraOf, sheetOf, yearNow } from "./herbarium";

/**
 * The collection as every page sees it: projects in the order they were
 * collected (oldest first), each with its accession, binomial and growth
 * parameters, plus the flora they were collected in. Ages are counted from
 * this year, read once here on the server.
 */
export async function loadCollection() {
  const [projects, profile, site] = await Promise.all([
    getProjects(),
    getProfile(),
    getSiteIdentity(),
  ]);
  const entries = catalogue(
    orderProjectsForCatalog(projects),
    site.initials,
    yearNow()
  );
  return {
    entries,
    sheets: entries.map(sheetOf),
    flora: floraOf(profile.location),
    profile,
    site,
  };
}
