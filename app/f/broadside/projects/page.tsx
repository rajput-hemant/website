import type { Metadata } from "next";
import { TypeIndex } from "@/flavors/broadside/components/index/type-index";
import { Page } from "@/flavors/broadside/components/site/page";
import { caseSorts } from "@/flavors/broadside/lib/case";
import { coverPlate, pad2, platesOf } from "@/flavors/broadside/lib/plates";

import { sitePage } from "@/content/site";
import { getProfile, getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * Sheet 01: the work set as a sheet of type, one name to a line, and the
 * paper plate that travels with the pointer printing the line it is over;
 * the case above it resets the sheet to the lines set in one sort.
 */
export default async function ProjectsPage() {
  const [projects, profile] = await Promise.all([getProjects(), getProfile()]);
  const catalogue = orderProjectsForCatalog(projects);
  const plates = platesOf(
    coverPlate(profile.name, profile.location),
    catalogue
  );
  const live = catalogue.filter((p) => p.status !== "archived").length;

  return (
    <Page>
      <div className="mx-auto max-w-[110rem] px-gutter">
        <header className="grid gap-x-10 gap-y-3 border-b-[6px] border-double border-ink pt-[clamp(1.5rem,1rem+2vw,3rem)] pb-5 md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-end">
          <p className="meta text-ink">
            Sheet <span className="figure text-[1.0625rem]">01</span>
          </p>
          <div className="min-w-0">
            <h1 className="text-h3 leading-none">
              {page.title} <em className="text-soft">set in type</em>
            </h1>
            <p className="mt-2 max-w-[52ch] text-soft">{page.description}</p>
          </div>
          <p className="meta md:text-right">
            {pad2(catalogue.length)} lines · {pad2(live)} in service ·{" "}
            {pad2(catalogue.length - live)} retired
          </p>
        </header>
        <TypeIndex
          projects={catalogue}
          plates={plates}
          sorts={caseSorts(catalogue)}
        />
      </div>
    </Page>
  );
}
