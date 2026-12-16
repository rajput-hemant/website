import type { Metadata } from "next";
import { Page } from "@/flavors/device/components/site/page";
import { PageHeader } from "@/flavors/device/components/site/page-header";
import { Container } from "@/flavors/device/components/ui/container";
import { ControlPanel } from "@/flavors/device/components/unit/control-panel";
import { ProgramTable } from "@/flavors/device/components/unit/program-table";
import { UnitProvider } from "@/flavors/device/components/unit/unit-provider";
import { UnitSlot } from "@/flavors/device/components/unit/unit-slot";
import {
  pad2,
  productionStates,
  programsOf,
  stateOrder,
} from "@/flavors/device/lib/product";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** Every program the unit holds: the unit to play them on, then the full table. */
export default async function ProjectsPage() {
  const projects = orderProjectsForCatalog(await getProjects());
  const programs = programsOf(projects);
  const count = (status: (typeof stateOrder)[number]) =>
    programs.filter((program) => program.status === status).length;

  return (
    <Page>
      <UnitProvider programs={programs}>
        <PageHeader
          href="/projects"
          title={page.title}
          lede={page.description}
          meta={stateOrder.map((status) => ({
            label: productionStates[status].word,
            value: pad2(count(status)),
          }))}
        />
        <Container className="mt-10 grid gap-x-10 gap-y-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <UnitSlot route="projects" />
          </div>
          <ControlPanel className="lg:col-span-5" />
        </Container>
        <Container
          as="section"
          aria-labelledby="table-heading"
          className="mt-section"
        >
          <h2
            id="table-heading"
            className="border-b border-line-strong pb-3 label"
          >
            Program table, {pad2(programs.length)} entries
          </h2>
          <ProgramTable programs={programs} />
        </Container>
      </UnitProvider>
    </Page>
  );
}
