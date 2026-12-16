import type { Metadata } from "next";
import { Bench } from "@/flavors/lens/components/bench/bench";
import { PlateList } from "@/flavors/lens/components/plates/plate-list";
import {
  BenchLayout,
  Kicker,
} from "@/flavors/lens/components/site/bench-layout";
import { Page } from "@/flavors/lens/components/site/page";
import { abbe, glasses, pad2, platesOf } from "@/flavors/lens/lib/optics";
import { pageView, projectView } from "@/flavors/lens/lib/views";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { projectStatusLabels } from "@/lib/data/labels";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import type { ProjectStatus } from "@/lib/data/types";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const order: ProjectStatus[] = ["active", "maintained", "wip", "archived"];

/** Every project as a plate, and the four glasses they are cut from. */
export default async function ProjectsPage() {
  const projects = orderProjectsForCatalog(await getProjects());
  const plates = platesOf(projects);
  const used = order.filter((status) =>
    projects.some((project) => project.status === status)
  );

  return (
    <Page>
      <BenchLayout
        head={
          <>
            <Kicker plate="Plate 01">Plates</Kicker>
            <h1 className="mt-6 -ml-[0.05em] text-display">{page.title}</h1>
            <p className="mt-8 max-w-[40ch] text-lead text-soft">
              {page.description}
            </p>
          </>
        }
        bench={
          <Bench
            route="projects"
            className="size-full"
            plate={pageView({
              id: "projects",
              kicker: `Plates 01 to ${pad2(plates.length)}`,
              title: page.title,
              left: `${plates.length} plates`,
              right: `${used.length} glasses`,
            })}
            plates={plates.map((plate) => projectView(plate, plates.length))}
          />
        }
      >
        <section aria-labelledby="plates-heading" className="mt-16">
          <h2 id="plates-heading" className="sr-only">
            Every project
          </h2>
          <PlateList plates={plates} projects={projects} />
        </section>

        <section aria-labelledby="glass-heading" className="mt-section">
          <h2 id="glass-heading" className="micro">
            The glasses
          </h2>
          <p className="mt-4 max-w-[46ch] text-soft">
            Each plate is cut from the glass that suits its state. Denser glass
            bends light harder and splits it into more colour; the lower the
            Abbe number V, the wider the fringe.
          </p>
          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
            {used.map((status) => (
              <div key={status} className="border-t border-line pt-3">
                <dt className="micro">{projectStatusLabels[status]}</dt>
                <dd className="mt-2">
                  <span className="block text-[1.0625rem]">
                    {glasses[status].name}
                  </span>
                  <span className="mt-1 block figure text-sm text-soft">
                    n {glasses[status].nd.toFixed(3)}, V{" "}
                    {abbe(glasses[status]).toFixed(1)}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </BenchLayout>
    </Page>
  );
}
