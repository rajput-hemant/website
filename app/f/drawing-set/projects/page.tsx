import type { Metadata } from "next";
import { ChestSync } from "@/flavors/drawing-set/components/projects/chest-sync";
import { PlanChest } from "@/flavors/drawing-set/components/projects/plan-chest";
import { sheetOf } from "@/flavors/drawing-set/components/projects/sheet";
import { sharedStacks } from "@/flavors/drawing-set/components/projects/stack-count";
import { StackFilter } from "@/flavors/drawing-set/components/projects/stack-filter";
import { stampWord } from "@/flavors/drawing-set/components/projects/status-stamp";
import { SheetHead } from "@/flavors/drawing-set/components/sheet/sheet-head";
import { Page } from "@/flavors/drawing-set/components/site";
import { Container } from "@/flavors/drawing-set/components/ui";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { forwardTypes } from "@/lib/showcase/view-transition";
import { ProjectList } from "@/components/semantic/showcase/project-list";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The projects index (SHOWCASE 6.1): the drawing list, the one semantic list
 * of every project in register order, beside the plan chest that files the
 * same drawings by status. The list is the keyboard and screen reader path;
 * the chest is the object.
 */
export default async function ProjectsPage() {
  const projects = await getProjects();
  const featured = projects.filter((project) => project.featured);

  return (
    <Page>
      <Container className="pb-section">
        <SheetHead
          sheet={sheetOf("/projects")}
          kind="Plan chest and drawing list"
          title={page.title}
          note={page.description}
          facts={[
            { label: "Drawings", value: String(projects.length) },
            { label: "Selected", value: String(featured.length) },
          ]}
        />
        <div className="mt-16 grid grid-cols-1 gap-x-10 gap-y-14 md:mt-24 lg:grid-cols-12">
          <section aria-labelledby="drawing-list" className="lg:col-span-3">
            <h2
              id="drawing-list"
              className="flex items-baseline justify-between border-b border-line-strong pb-3 font-mono text-mono-xs tracking-[0.08em] text-ink-soft uppercase"
            >
              Drawing list
              <span className="text-ink-faint tabular-nums">
                {projects.length}
              </span>
            </h2>
            <StackFilter
              stacks={sharedStacks(projects)}
              stackBySlug={Object.fromEntries(
                projects.map((project) => [project.slug, project.stack])
              )}
            />
            <ProjectList
              projects={projects}
              label="Drawing list"
              className="drawing-list mt-4"
              classNames={{
                item: "drawing-list-item",
                link: "drawing-list-link",
                name: "drawing-list-name",
                tagline: "sr-only",
                year: "drawing-list-year",
                status: "drawing-list-status",
              }}
              statusLabel={stampWord}
              transitionTypes={forwardTypes()}
            />
            <ChestSync />
          </section>
          <PlanChest projects={projects} className="lg:col-span-9" />
        </div>
      </Container>
    </Page>
  );
}
