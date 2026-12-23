import type { Metadata } from "next";
import { Planisphere } from "@/flavors/almanac/components/planisphere/planisphere";
import { StateLegend } from "@/flavors/almanac/components/plate/state-mark";
import { Page } from "@/flavors/almanac/components/site/page";
import { RunningHead } from "@/flavors/almanac/components/site/running-head";
import {
  capital,
  catalogue,
  spell,
  stateOf,
} from "@/flavors/almanac/lib/almanac";
import {
  defaultLst,
  figuresUp,
  LATITUDE,
} from "@/flavors/almanac/lib/planisphere";
import { formatDec, formatRa, generateSky } from "@/flavors/almanac/lib/sky";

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
 * The catalogue of figures as a planisphere: the star finder on the left,
 * turned by its date ring, and the catalogue list on the right, which is
 * the page at first paint and without the disc. A row's mark shows whether
 * its figure is above the horizon at the ring's setting.
 */
export default async function ProjectsPage() {
  const projects = orderProjectsForCatalog(await getProjects());
  const cat = catalogue(projects);
  const sky = generateSky(cat);
  const lst = defaultLst(sky);
  const up = new Set(figuresUp(sky, lst));
  const bySlug = new Map(sky.constellations.map((c) => [c.slug, c]));
  const count = sky.constellations.length;

  return (
    <Page>
      <div className="mx-auto w-full max-w-[90rem] px-gutter pt-[clamp(1.25rem,0.8rem+1.6vw,2.5rem)]">
        <RunningHead href="/projects" />
        <div className="mt-6 grid gap-x-12 gap-y-8 lg:grid-cols-12 lg:grid-rows-[auto_1fr]">
          <div className="min-w-0 lg:col-span-5 lg:col-start-8 lg:row-start-1">
            <h1
              id="catalogue-heading"
              className="text-title [overflow-wrap:anywhere]"
            >
              The catalogue <em>of figures</em>
            </h1>
            <p className="mt-4 max-w-[36ch] italic-serif text-lead text-soft">
              {page.description}
            </p>
          </div>

          <section
            aria-labelledby="finder-heading"
            className="min-w-0 lg:sticky lg:top-6 lg:col-span-7 lg:row-span-2 lg:row-start-1 lg:self-start"
          >
            <h2 id="finder-heading" className="sr-only">
              The planisphere
            </h2>
            {count > 0 ? <Planisphere projects={cat} initialLst={lst} /> : null}
            <p className="mx-auto mt-4 max-w-[min(100%,calc((100svh-18rem)*94/70))] text-[1rem] text-faint">
              A star finder cut for latitude {LATITUDE}° north. Each figure
              stands at the right ascension of the year it was begun, so turning
              the date ring brings each year&rsquo;s work over the meridian.
              Drag the disc, or use the ring.
            </p>
          </section>

          <section
            aria-labelledby="catalogue-heading"
            className="min-w-0 lg:col-span-5 lg:col-start-8 lg:row-start-2"
          >
            <p className="caps">
              {capital(spell(count))} figures, in order of right ascension
            </p>
            <StateLegend
              statuses={sky.constellations.map((c) => c.status)}
              className="mt-3 grid gap-1 text-[1rem]"
            />
            {count === 0 ? (
              <p className="py-10 italic-serif text-soft">
                The catalogue is empty for now: no figures have been charted.
              </p>
            ) : (
              <ProjectList
                projects={projects}
                label="The catalogue"
                className="cat-list mt-6"
                classNames={{
                  item: "cat-row",
                  link: "cat-link",
                  name: "cat-name",
                  tagline: "cat-tagline",
                  year: "cat-year",
                  status: "cat-status",
                }}
                statusLabel={(status) => stateOf(status).word}
                renderExtra={(project) => {
                  const c = bySlug.get(project.slug);
                  if (!c) return null;
                  return (
                    <>
                      <span aria-hidden className="cat-desig mono">
                        <span
                          data-horizon
                          data-up={up.has(c.index) ? "" : undefined}
                          className="cat-horizon"
                        />
                        {c.designation}
                        <span className="block">{c.abbr}</span>
                      </span>
                      <span aria-hidden className="cat-coords mono">
                        α {formatRa(c.ra)} δ {formatDec(c.dec)} ·{" "}
                        {c.stars.length}{" "}
                        {c.stars.length === 1 ? "star" : "stars"}
                      </span>
                    </>
                  );
                }}
              />
            )}
          </section>
        </div>
      </div>
    </Page>
  );
}
