import type { Metadata } from "next";
import { StateLegend } from "@/flavors/calibre/components/jewels/state-pip";
import {
  RegisterCase,
  type RegisterJewel,
} from "@/flavors/calibre/components/register/register-case";
import { Page } from "@/flavors/calibre/components/site/page";
import { SceneSlot } from "@/flavors/calibre/components/site/scene-slot";
import {
  calibre,
  inService,
  jewels,
  legend,
  roman,
  spell,
  states,
} from "@/flavors/calibre/lib/movement";
import { encodeBoard } from "@/flavors/calibre/lib/scene/poses";

import { sitePage } from "@/content/site";
import { getProjects, getSiteIdentity } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";
import { forwardTypes } from "@/lib/showcase/view-transition";
import { ProjectList } from "@/components/semantic/showcase/project-list";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The jewel register: every project set as a stone in a gem-set bezel,
 * turned by the crown, with the movement in the window; then the same
 * register as a watchmaker's parts list, the plain links every reader gets.
 */
export default async function ProjectsPage() {
  const site = await getSiteIdentity();
  const projects = orderProjectsForCatalog(await getProjects());
  const all = jewels(projects);
  const register: RegisterJewel[] = all.map(({ project, n }) => ({
    n,
    slug: project.slug,
    name: project.name,
    tagline: project.tagline,
    year: project.year,
    state: states[project.status].word,
    pip: states[project.status].pip,
    stack: project.stack,
  }));

  return (
    <Page>
      <section
        aria-labelledby="register-heading"
        className="mx-auto grid max-w-[96rem] gap-x-12 gap-y-10 px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)] lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:grid-rows-[1fr_1fr]"
      >
        <div className="min-w-0 lg:col-start-1 lg:row-start-1 lg:self-end">
          <p className="spec">
            Calibre {calibre(site.initials)} ·{" "}
            <span className="numeral-italic text-[1.0625rem] normal-case">
              {roman(0)}
            </span>{" "}
            · Jewel register
          </p>
          <h1 id="register-heading" className="mt-5 text-title">
            {page.title}
          </h1>
          <p className="mt-5 max-w-[34ch] text-lead text-soft">
            {capital(spell(all.length))} jewels, one per project, set round the
            bezel. Turn the crown to bring one to twelve o&apos;clock.
          </p>
        </div>
        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <RegisterCase jewels={register}>
            <SceneSlot
              route="projects"
              board={encodeBoard({ jewels: all.length, lit: 1 })}
            />
          </RegisterCase>
        </div>
        <div className="min-w-0 lg:col-start-1 lg:row-start-2">
          <dl className="grid grid-cols-3 gap-x-4 border-t border-line-strong pt-4">
            <div>
              <dt className="spec">Jewels</dt>
              <dd className="mt-1 numeral text-[2rem] leading-none">
                {all.length}
              </dd>
            </div>
            <div>
              <dt className="spec">In service</dt>
              <dd className="mt-1 numeral text-[2rem] leading-none">
                {inService(projects)}
              </dd>
            </div>
            <div>
              <dt className="spec">In view</dt>
              <dd className="mt-1 numeral text-[2rem] leading-none">
                {all.filter((jewel) => jewel.inView).length}
              </dd>
            </div>
          </dl>
          <StateLegend
            statuses={legend(projects)}
            className="mt-6 grid gap-2 spec"
          />
        </div>
      </section>

      <section
        aria-labelledby="parts-heading"
        className="mx-auto mt-section max-w-[96rem] px-gutter"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line-strong pb-4">
          <h2 id="parts-heading" className="text-h3">
            Parts <em>list</em>
          </h2>
          <p className="spec">
            Part · name and line · set · state · complications
          </p>
        </div>
        <ProjectList
          projects={projects}
          label="Every project"
          transitionTypes={forwardTypes()}
          className="parts-list"
          classNames={{
            item: "parts-row",
            link: "parts-link",
            name: "parts-name",
            tagline: "parts-tagline",
            year: "parts-year",
            status: "parts-status",
          }}
          statusLabel={(status) => states[status].word}
          renderExtra={(project, i) => (
            <>
              <span aria-hidden className="parts-no">
                {pad2(i + 1)}
              </span>
              <span
                aria-hidden
                className="pip parts-pip"
                data-pip={states[project.status].pip}
              />
              <span className="parts-stack">{project.stack.join(" · ")}</span>
            </>
          )}
        />
      </section>
    </Page>
  );
}
