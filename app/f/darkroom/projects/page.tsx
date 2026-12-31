import type { Metadata } from "next";
import { Page } from "@/flavors/darkroom/components/site/page";
import { LightTable } from "@/flavors/darkroom/components/table/light-table";
import { Container } from "@/flavors/darkroom/components/ui/container";
import { contactSheet, development, ROLL } from "@/flavors/darkroom/lib/roll";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The light table: the whole roll on one contact sheet, read through a loupe. */
export default async function ProjectsPage() {
  const frames = contactSheet(orderProjectsForCatalog(await getProjects()));
  const selects = frames.filter((frame) => frame.select).length;
  const fixed = frames.filter(
    (frame) => frame.project.status === "maintained"
  ).length;

  return (
    <Page>
      <Container className="pt-[clamp(1.5rem,1rem+2vw,3rem)]">
        <div className="grid gap-x-10 gap-y-4 border-b border-line pb-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_11rem] lg:items-end">
          <div>
            <p className="edge">
              Roll {ROLL} <span aria-hidden>/</span> ▸01{" "}
              <span aria-hidden>/</span> On the light table
            </p>
            <h1 className="mt-3 -ml-[0.04em] text-title">{page.title}</h1>
          </div>
          <p className="max-w-[32rem] text-lead text-soft lg:pb-1">
            Every frame on the roll, printed on one sheet. Run the loupe over
            it, circle frames by how far they have come, and open one to see it
            printed up.
          </p>
          <dl className="flex gap-x-7 lg:justify-end lg:pb-1.5">
            {[
              { label: "Frames", value: frames.length },
              { label: "Marked", value: selects },
              { label: development.maintained.word, value: fixed },
            ].map((fact) => (
              <div key={fact.label}>
                <dt className="edge">{fact.label}</dt>
                <dd className="text-[1.625rem] leading-none font-bold tracking-[-0.03em]">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="mt-6">
          <LightTable frames={frames} />
        </div>
      </Container>
    </Page>
  );
}
