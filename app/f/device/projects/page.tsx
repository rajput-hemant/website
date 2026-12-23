import type { Metadata } from "next";
import { ProgramMemory } from "@/flavors/device/components/configurator/memory";
import {
  Readout,
  StageReadout,
} from "@/flavors/device/components/configurator/readout";
import { Page } from "@/flavors/device/components/site/page";
import { ControlPanel } from "@/flavors/device/components/unit/control-panel";
import { UnitProvider } from "@/flavors/device/components/unit/unit-provider";
import { UnitSlot } from "@/flavors/device/components/unit/unit-slot";
import {
  pad2,
  productionStates,
  programLabel,
  programsOf,
  stateOrder,
} from "@/flavors/device/lib/product";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";
import { ProjectList } from "@/components/semantic/showcase/project-list";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The configurator: the unit is the browser. It fills the middle of the
 * page; turn its dial, press a preset or point at a row of its memory and
 * the readout on the left says which program is loaded, with the key that
 * opens it. The memory on the right is the plain list of every program,
 * server rendered, and every row is a link.
 */
export default async function ProjectsPage() {
  const projects = orderProjectsForCatalog(await getProjects());
  const programs = programsOf(projects);
  const count = (status: (typeof stateOrder)[number]) =>
    programs.filter((program) => program.status === status).length;

  return (
    <Page>
      <UnitProvider programs={programs}>
        <section
          aria-labelledby="page-title"
          className="mx-auto grid max-w-[96rem] gap-x-8 gap-y-8 px-gutter pt-6 pb-section lg:min-h-[calc(100svh-4.5rem)] lg:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_minmax(0,18rem)] lg:pt-8 xl:gap-x-12"
        >
          <header className="grid content-start gap-6 lg:col-start-1 lg:row-start-1">
            <div>
              <p className="flex items-center gap-3 label">
                <span className="figure text-ink">01</span> Programs
              </p>
              <h1
                id="page-title"
                className="mt-3 text-title leading-none tracking-[-0.04em] narrow"
              >
                {page.title}
              </h1>
              <p className="mt-4 max-w-[34ch] text-sm text-soft">
                {page.description}
              </p>
            </div>
          </header>

          <div className="grid content-start gap-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <figure className="relative m-0 -mx-gutter aspect-square sm:mx-0 sm:aspect-auto sm:h-[min(64svh,30rem)] lg:h-[min(72svh,48rem)]">
              <UnitSlot route="projects" fill />
              <StageReadout className="lg:hidden" />
              <figcaption className="sr-only">
                The unit loaded with the selected program. Its dial, keys and
                presets are the controls under it.
              </figcaption>
            </figure>
            <ControlPanel variant="strip" />
          </div>

          <div className="lg:col-start-1 lg:row-start-2 lg:self-end">
            <h2 className="sr-only">Loaded program</h2>
            <Readout />
          </div>

          <section
            aria-labelledby="memory-heading"
            className="lg:col-start-3 lg:row-span-2 lg:row-start-1"
          >
            <h2
              id="memory-heading"
              className="flex items-center justify-between border-b border-line-strong pb-2 label"
            >
              <span>Memory</span>
              <span className="figure">{pad2(programs.length)} programs</span>
            </h2>
            <ProjectList
              projects={projects}
              label="Every program"
              className="memory mt-1"
              classNames={{
                item: "memory-row",
                link: "memory-link",
                name: "memory-name",
                tagline: "sr-only",
                year: "memory-year",
                status: "sr-only",
              }}
              renderExtra={(_, index) => (
                <span aria-hidden className="memory-no">
                  {programLabel(index + 1)}
                </span>
              )}
            />
            <ProgramMemory />
            <ul aria-label="Production states" className="mt-8 grid gap-1.5">
              {stateOrder.map((status) => (
                <li
                  key={status}
                  className="flex items-center justify-between gap-3 border-b border-line pb-1.5 text-sm"
                >
                  <span className="flex items-center gap-2 text-soft">
                    <span
                      aria-hidden
                      className="led"
                      data-on={status === "active" ? "" : undefined}
                    />
                    {productionStates[status].word}
                    <span className="text-faint lowercase">
                      {productionStates[status].meaning}
                    </span>
                  </span>
                  <span className="figure">{pad2(count(status))}</span>
                </li>
              ))}
            </ul>
          </section>
        </section>
      </UnitProvider>
    </Page>
  );
}
