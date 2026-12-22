import type { Metadata } from "next";
import { Glasses } from "@/flavors/lens/components/rack/glasses";
import { Rack } from "@/flavors/lens/components/rack/rack";
import { Page } from "@/flavors/lens/components/site/page";
import { pad2, platesOf } from "@/flavors/lens/lib/optics";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import type { ProjectStatus } from "@/lib/data/types";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const order: ProjectStatus[] = ["active", "maintained", "wip", "archived"];

/**
 * Rack focus: every project a plate standing on the optical axis, focus
 * pulled from one to the next as you scroll; then the four glasses they
 * are cut from, each drawn as the spectrum it throws.
 */
export default async function ProjectsPage() {
  const projects = orderProjectsForCatalog(await getProjects());
  const plates = platesOf(projects);
  const used = order.filter((status) =>
    projects.some((project) => project.status === status)
  );

  return (
    <Page>
      <Rack
        projects={projects}
        plates={plates}
        head={
          <>
            <p className="micro">
              <span className="text-ink">Plate 01</span> · Plates 01 to{" "}
              {pad2(plates.length)} on the axis
            </p>
            <h1 className="mt-5 -ml-[0.05em] text-title">{page.title}</h1>
            <p className="mt-5 max-w-[34ch] text-soft">{page.description}</p>
            <p className="rack-hint mt-6 micro">
              Scroll to pull focus through the plates
            </p>
          </>
        }
      />
      <Glasses statuses={used} />
    </Page>
  );
}
