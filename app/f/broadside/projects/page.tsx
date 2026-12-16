import type { Metadata } from "next";
import { Page } from "@/flavors/broadside/components/site/page";
import { SceneSlot } from "@/flavors/broadside/components/site/scene-slot";
import { Container } from "@/flavors/broadside/components/ui/container";
import { PageHeader } from "@/flavors/broadside/components/ui/page-header";
import { SectionHead } from "@/flavors/broadside/components/ui/section-head";
import { ProjectRow } from "@/flavors/broadside/components/work/project-row";
import {
  COVER,
  coverPlate,
  pad2,
  platesOf,
} from "@/flavors/broadside/lib/plates";

import { sitePage } from "@/content/site";
import { getProfile, getProjects } from "@/lib/data";
import { projectStatusLabels } from "@/lib/data/labels";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import type { ProjectStatus } from "@/lib/data/types";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** Live work first, retired work last. */
const STATES: readonly ProjectStatus[] = [
  "active",
  "wip",
  "maintained",
  "archived",
];

/** Every project, grouped by where it stands, with the sheet beside the list printing each one you point at. */
export default async function ProjectsPage() {
  const [projects, profile] = await Promise.all([getProjects(), getProfile()]);
  const catalogue = orderProjectsForCatalog(projects);
  const plates = platesOf(
    coverPlate(profile.name, profile.location),
    catalogue
  );
  const groups = STATES.map((status) => ({
    status,
    rows: catalogue
      .map((project, index) => ({ project, index }))
      .filter(({ project }) => project.status === status),
  })).filter((group) => group.rows.length > 0);

  return (
    <Page>
      <PageHeader
        n="01"
        kicker="Projects"
        title={page.title}
        lede={page.description}
        meta={[
          { label: "Projects", value: pad2(catalogue.length) },
          {
            label: "In service",
            value: pad2(
              catalogue.filter((project) => project.status !== "archived")
                .length
            ),
          },
          {
            label: "Retired",
            value: pad2(
              catalogue.filter((project) => project.status === "archived")
                .length
            ),
          },
        ]}
      />
      <Container className="mt-section lg:grid lg:grid-cols-12 lg:gap-x-10">
        <div className="grid gap-section lg:col-span-7">
          {groups.map((group) => (
            <section
              key={group.status}
              aria-labelledby={`state-${group.status}`}
            >
              <SectionHead
                id={`state-${group.status}`}
                title={projectStatusLabels[group.status]}
                size="h3"
                aside={`${pad2(group.rows.length)} ${group.rows.length === 1 ? "project" : "projects"}`}
              />
              <ol>
                {group.rows.map(({ project, index }) => (
                  <ProjectRow
                    key={project.id}
                    project={project}
                    index={index}
                  />
                ))}
              </ol>
            </section>
          ))}
        </div>
        <div className="mt-12 lg:col-span-5 lg:col-start-8 lg:mt-0">
          <SceneSlot
            route="projects"
            lit={COVER}
            plates={plates}
            className="aspect-[4/5] w-full lg:sticky lg:top-20 lg:aspect-auto lg:h-[min(48rem,calc(100svh-6rem))]"
          />
        </div>
      </Container>
    </Page>
  );
}
