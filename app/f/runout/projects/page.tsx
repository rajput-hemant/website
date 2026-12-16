import type { Metadata } from "next";
import { CatalogueList } from "@/flavors/runout/components/catalogue/catalogue-list";
import { Page } from "@/flavors/runout/components/site/page";
import { Stage } from "@/flavors/runout/components/stage/stage";
import { Container } from "@/flavors/runout/components/ui/container";
import { PageHeader } from "@/flavors/runout/components/ui/page-header";
import { boardOf, getCatalogue } from "@/flavors/runout/lib/catalogue";
import { pressingOrder, yearsSpan } from "@/flavors/runout/lib/release";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The catalogue: every release in number order, the turntable beside it. */
export default async function ProjectsPage() {
  const { site, label, releases } = await getCatalogue();
  const board = boardOf(releases, 0, site.name, site.initials);
  const years = releases
    .map((r) => r.year)
    .filter((y): y is number => y !== null);
  const inPrint = releases.filter((r) => r.pressing.live).length;
  const kinds = pressingOrder.filter((status) =>
    releases.some((r) => r.status === status)
  ).length;

  return (
    <Page>
      <PageHeader
        number={1}
        kicker={`${label} / Catalogue`}
        title="Catalogue"
        lede={page.description}
        meta={[
          { label: "Releases", value: String(releases.length) },
          { label: "In print", value: String(inPrint) },
          {
            label: "Years",
            value:
              years.length > 0
                ? yearsSpan(Math.min(...years), Math.max(...years))
                : "Undated",
          },
        ]}
      />
      <Container className="mt-[clamp(3rem,2rem+3vw,5rem)] grid gap-x-12 gap-y-10 lg:grid-cols-12 lg:items-start">
        <div className="lg:sticky lg:top-6 lg:col-span-6">
          <Stage route="projects" board={board} />
          <p className="mt-4 hidden max-w-[52ch] mono lg:block">
            Point at a release to put it on the turntable.{" "}
            {kinds > 1
              ? "Each one is marked in print, kept in print, a test pressing or out of print."
              : null}
          </p>
        </div>
        <section aria-label="Releases" className="min-w-0 lg:col-span-6">
          <CatalogueList releases={releases} specs={board.releases} />
        </section>
      </Container>
    </Page>
  );
}
