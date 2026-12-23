import type { Metadata } from "next";
import { Column } from "@/flavors/nephele/components/ascent/column";
import { AtlasDefs } from "@/flavors/nephele/components/atlas/cloud-drawing";
import { ObservedAt } from "@/flavors/nephele/components/atlas/observed-at";
import { CloudNumbers } from "@/flavors/nephele/components/atlas/sky";
import { Page } from "@/flavors/nephele/components/site/page";
import {
  airBefore,
  ascentOrder,
  boundariesBefore,
  levelOf,
  reading,
} from "@/flavors/nephele/lib/ascent";
import {
  classification,
  GENERA,
  plateOf,
  type Cloud,
} from "@/flavors/nephele/lib/atlas/cloud";
import { ascentZoom } from "@/flavors/nephele/lib/atlas/frame";
import { collection, yearSpan } from "@/flavors/nephele/lib/collection";
import { cssVars } from "@/flavors/nephele/lib/utils";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { ProjectList } from "@/components/semantic/showcase/project-list";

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
    term: "Height, from the genus",
    reading:
      "Each cloud is met halfway between its base and its summit: low layers near the ground, cirrus near the top of the weather, a cumulonimbus in the middle of its tower.",
  },
  {
    term: "A featured project",
    reading:
      "Grows a size: a layer heaps into towering cumulus, a working cloud into cumulonimbus with its anvil; cirrus, already at the top of the sky, stays as it is.",
  },
];

/** What a band carries beyond the shared list's name, line, year and status. */
function BandExtra({
  cloud,
  air,
  boundary,
}: {
  cloud: Cloud;
  air: number;
  boundary: string | null;
}) {
  return (
    <>
      <span
        aria-hidden
        className="nf-band-air"
        style={cssVars({ "--air": `${air}svh` })}
      >
        {boundary ? (
          <span className="nf-band-boundary label">{boundary}</span>
        ) : null}
      </span>
      <span className="nf-band-plate label">
        Plate {plateOf(cloud.index)} · met at {reading(levelOf(cloud))}
      </span>
      <span className="nf-band-class">
        <span className="caption italic">{classification(cloud)}</span>
      </span>
      <CloudNumbers cloud={cloud} className="nf-band-numbers" />
    </>
  );
}

/**
 * The ascent: the plates met in a climb through a column of air, from the
 * low layers by the ground to the cirrus at the top of the weather. The
 * list is the shared server-rendered one, in the order of the climb, each
 * band as deep as the air below it; the window beside it is the sky at
 * the reader's height.
 */
export default async function ProjectsPage() {
  const c = collection(await getProjects());
  const count = c.clouds.length;
  const climb = ascentOrder(c.clouds);
  const levels = climb.map(levelOf);
  const air = airBefore(levels);
  const boundaries = boundariesBefore(levels);
  const projects = climb.flatMap((cloud) => {
    const project = c.projects[cloud.index];
    return project ? [project] : [];
  });
  const bandOf = new Map(climb.map((cloud, band) => [cloud.slug, band]));
  const first = climb[0]?.index ?? -1;
  const genera = new Set(c.clouds.map((cloud) => cloud.genus)).size;
  const top = levels.at(-1);

  return (
    <Page>
      <AtlasDefs />
      <section
        aria-labelledby="ascent-title"
        data-ascent
        data-order={climb.map((cloud) => cloud.index).join(",")}
        data-levels={levels.map((l) => l.toFixed(3)).join(",")}
        data-zooms={climb
          .map((cloud) => ascentZoom(cloud).toFixed(3))
          .join(",")}
        className="nf-ascent"
      >
        <header className="nf-ascent-intro">
          <p className="label">
            The ascent ·{" "}
            {count > 0 ? `Plates I to ${plateOf(count - 1)}` : "No plates yet"}
          </p>
          <h1 id="ascent-title" className="mt-5 text-title">
            Projects
          </h1>
          <p className="mt-6 max-w-[34ch] text-lead text-soft">
            {page.description}
          </p>
          <p className="mt-6 max-w-[42ch] text-sm text-soft">
            Climb the column of air from the observer&rsquo;s station. Every
            project is a cloud, met at its own height: the low layers first, the
            cirrus near the top of the weather. Each forms in the window as you
            reach it.
          </p>
          <dl className="nf-ascent-facts">
            <div>
              <dt className="label">Plates</dt>
              <dd className="figures">{count}</dd>
            </div>
            <div>
              <dt className="label">Genera</dt>
              <dd className="figures">
                {genera} of {Object.keys(GENERA).length}
              </dd>
            </div>
            <div>
              <dt className="label">Climb</dt>
              <dd className="figures">
                {top !== undefined ? `0 to ${reading(top)}` : "None"}
              </dd>
            </div>
            <div>
              <dt className="label">Years</dt>
              <dd className="figures">{yearSpan(c)}</dd>
            </div>
          </dl>
          <p className="mt-5 text-sm text-faint">
            <ObservedAt />
          </p>
        </header>

        <Column
          sources={c.sources}
          clouds={c.clouds}
          first={first}
          className="nf-ascent-column"
        />

        {count > 0 ? (
          <ProjectList
            projects={projects}
            label="Projects, in order of altitude"
            className="nf-bands"
            classNames={{
              item: "nf-band",
              link: "nf-band-link",
              name: "nf-band-name",
              tagline: "nf-band-tagline",
              year: "nf-band-year",
              status: "nf-band-status",
            }}
            renderExtra={(project) => {
              const band = bandOf.get(project.slug) ?? 0;
              const cloud = climb[band];
              if (!cloud) return null;
              return (
                <BandExtra
                  cloud={cloud}
                  air={air[band] ?? 0}
                  boundary={boundaries[band] ?? null}
                />
              );
            }}
          />
        ) : (
          <p className="nf-bands text-soft">No plates yet: the sky is clear.</p>
        )}

        <section aria-labelledby="key-heading" className="nf-ascent-key">
          <p className="label">Above the weather</p>
          <h2 id="key-heading" className="mt-4 text-h2">
            How a cloud is classified
          </h2>
          <dl className="mt-8 grid gap-x-8 gap-y-6 border-t border-line pt-6 text-sm">
            {READING.map((row) => (
              <div key={row.term} className="print-keep">
                <dt className="text-ink">{row.term}</dt>
                <dd className="mt-1 text-soft">{row.reading}</dd>
              </div>
            ))}
          </dl>
        </section>
      </section>
    </Page>
  );
}
