import type { Metadata } from "next";
import { AtlasDefs } from "@/flavors/nephele/components/atlas/cloud-drawing";
import { Plates } from "@/flavors/nephele/components/atlas/plates";
import { Sky } from "@/flavors/nephele/components/atlas/sky";
import { Page } from "@/flavors/nephele/components/site/page";
import { Container } from "@/flavors/nephele/components/ui/container";
import { PageHeader } from "@/flavors/nephele/components/ui/page-header";
import { GENERA } from "@/flavors/nephele/lib/atlas/cloud";
import { collection, yearSpan } from "@/flavors/nephele/lib/collection";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const READING: { term: string; reading: string }[] = [
  {
    term: "Genus, from the status",
    reading:
      "Active work is cumulus, still building; work in progress, altocumulus forming in the middle sky; maintained work, a settled layer of stratocumulus; archived work, cirrus, high and thinning.",
  },
  {
    term: "Species, from the tools",
    reading:
      "Few tools make the plainest species (humilis, stratiformis, fibratus); more make it heap, lens or hook; the most raise turrets, towers and fibres.",
  },
  {
    term: "Extent, from the years",
    reading:
      "A cloud spreads further across the sky for every year the project has run, to the newest in the register.",
  },
  {
    term: "Form, from the name",
    reading:
      "Where each mass of the cloud sits is read from the project's name, so a plate is always drawn the same.",
  },
  {
    term: "A featured project",
    reading:
      "Grows a size: a layer heaps into towering cumulus, a working cloud into cumulonimbus with its anvil; cirrus, already at the top of the sky, stays as it is.",
  },
];

/** Every plate, with the sky beside them forming the one pointed at. */
export default async function ProjectsPage() {
  const c = collection(await getProjects());
  const count = c.clouds.length;
  const genera = new Set(c.clouds.map((cloud) => cloud.genus)).size;
  return (
    <Page>
      <AtlasDefs />
      <PageHeader
        part="The plates"
        title="Projects"
        lede={page.description}
        meta={[
          { label: "Plates", value: count },
          {
            label: "Genera",
            value: `${genera} of ${Object.keys(GENERA).length}`,
          },
          { label: "Years", value: yearSpan(c) },
        ]}
        aside={
          <section aria-labelledby="reading-heading" className="lg:pt-1">
            <p className="label">Key to the plates</p>
            <h2 id="reading-heading" className="mt-3 text-h3">
              How a cloud is classified
            </h2>
            <dl className="mt-6 grid gap-x-8 gap-y-5 border-t border-line pt-5 text-sm sm:grid-cols-2">
              {READING.map((row) => (
                <div key={row.term} className="print-keep">
                  <dt className="text-ink">{row.term}</dt>
                  <dd className="mt-1 text-soft">{row.reading}</dd>
                </div>
              ))}
            </dl>
          </section>
        }
      />

      <Container
        as="section"
        aria-label="The plates"
        className="mt-[clamp(3rem,1.5rem+4vw,5rem)] grid gap-x-14 gap-y-12 lg:grid-cols-12 print:block"
      >
        <div className="lg:col-span-5">
          <Sky
            sources={c.sources}
            clouds={c.clouds}
            focus={count > 0 ? 0 : -1}
            route="projects"
            idPrefix="index"
            number={2}
            shape="tall"
            className="nf-pinned lg:sticky lg:top-6"
          />
        </div>
        <div className="lg:col-span-7 print:mt-10">
          {count > 0 ? (
            <Plates
              plates={c.plates}
              idPrefix="index"
              className="grid-cols-2 gap-x-5 gap-y-12 lg:gap-x-10 lg:gap-y-16"
            />
          ) : (
            <p className="text-soft">No plates yet: the sky is clear.</p>
          )}
        </div>
      </Container>
    </Page>
  );
}
