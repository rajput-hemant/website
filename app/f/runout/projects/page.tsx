import type { Metadata } from "next";
import { Crate } from "@/flavors/runout/components/crate/crate";
import { Page } from "@/flavors/runout/components/site/page";
import { boardOf, getCatalogue } from "@/flavors/runout/lib/catalogue";
import { pressingOrder, yearsSpan } from "@/flavors/runout/lib/release";

import { sitePage } from "@/content/site";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The crate: every release stands in it as a sleeve, in catalogue order.
 * Above it, the divider card a shop files at the front of a crate: the
 * label, the section and what is in it.
 */
export default async function ProjectsPage() {
  const { site, label, releases, projects } = await getCatalogue();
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
      <div className="mx-auto w-full max-w-[96rem] px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)]">
        <div className="divider-card">
          <h1 className="divider-tab">Catalogue</h1>
          <div className="divider-body">
            <p className="mono">
              <span className="text-ink">{label}</span> · Crate 01
            </p>
            <p className="max-w-[46ch] text-soft">{page.description}</p>
            <dl className="divider-facts">
              <div>
                <dt className="mono">Releases</dt>
                <dd>{releases.length}</dd>
              </div>
              <div>
                <dt className="mono">In print</dt>
                <dd>{inPrint}</dd>
              </div>
              <div>
                <dt className="mono">Filed</dt>
                <dd>
                  {years.length > 0
                    ? yearsSpan(Math.min(...years), Math.max(...years))
                    : "Undated"}
                </dd>
              </div>
              {kinds > 1 ? (
                <div>
                  <dt className="mono">Pressings</dt>
                  <dd>{kinds} kinds</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>
        <div className="mt-[clamp(1.5rem,1rem+2vw,3rem)]">
          <Crate
            projects={projects}
            releases={releases}
            specs={board.releases}
          />
        </div>
      </div>
    </Page>
  );
}
