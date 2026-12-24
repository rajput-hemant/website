import type { Metadata } from "next";
import { GardenPlate } from "@/flavors/raking/components/garden/garden-plate";
import { LightDial } from "@/flavors/raking/components/garden/light-dial";
import { Page } from "@/flavors/raking/components/site/page";
import { Bay } from "@/flavors/raking/components/veranda/bay";
import { Veranda } from "@/flavors/raking/components/veranda/veranda";
import {
  capital,
  collection,
  openingLine,
  plural,
  spell,
  yearSpan,
} from "@/flavors/raking/lib/collection";
import { FORM_NAME, type StoneForm } from "@/flavors/raking/lib/garden/stones";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { ProjectList } from "@/components/semantic/showcase/project-list";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const FORMS: StoneForm[] = ["standing", "arching", "flat", "reclining"];

const FORM_READING: Record<StoneForm, string> = {
  standing: "featured and kept, or in active work",
  arching: "in progress, or featured and now retired",
  flat: "kept and maintained",
  reclining: "archived, at rest",
};

/**
 * The veranda: a run of paper screens, one per project, each hiding its
 * stone. Slide a screen aside and the stone stands in its raked ground;
 * the project's name, line and year are under the sill. Past the screens,
 * the whole garden as one plate.
 */
export default async function ProjectsPage() {
  const c = collection(await getProjects());
  const count = c.stones.length;
  return (
    <Page>
      <header className="rl-room-head">
        <div className="min-w-0">
          <p className="label">The stones · {yearSpan(c)}</p>
          <h1 id="veranda-heading" className="mt-6 text-title">
            Projects
          </h1>
        </div>
        <div className="grid content-end">
          <p className="max-w-[38ch] text-lead text-soft">
            {capital(plural(count, "screen"))} along the veranda, a stone behind
            each. Slide one aside to see what stands there; the work is named
            under the sill.
          </p>
        </div>
      </header>

      {count === 0 ? (
        <p className="mt-12 px-gutter text-lead text-soft">
          The screens are drawn back on raked gravel. No stone has been set yet.
        </p>
      ) : (
        <Veranda
          labelledBy="veranda-heading"
          screens={count}
          aside={<LightDial id="veranda-light" className="rl-veranda-dial" />}
          className="mt-[clamp(2.5rem,1rem+4vw,4.5rem)]"
        >
          <ProjectList
            projects={c.projects}
            label="Projects"
            className="rl-veranda-run"
            classNames={{
              item: "rl-bay",
              link: "rl-bay-link",
              name: "rl-bay-name",
              tagline: "rl-bay-tagline",
              year: "rl-bay-year",
              status: "rl-bay-status",
            }}
            renderExtra={(project, i) => {
              const stone = c.stones[i];
              return stone ? (
                <Bay
                  stone={stone}
                  stack={c.sources[i]?.stack ?? 0}
                  tools={project.stack}
                  name={project.name}
                  excerpt={openingLine(project)}
                  first={i === 0}
                />
              ) : null;
            }}
          />
        </Veranda>
      )}

      <figure className="mx-auto mt-section max-w-[110rem]">
        <div className="mb-8 grid gap-x-12 gap-y-4 px-gutter lg:grid-cols-12 lg:items-end">
          <h2 className="text-h2 lg:col-span-5">Beyond the screens</h2>
          <figcaption className="text-sm text-soft lg:col-span-6 lg:col-start-7">
            The same {spell(count)} stones as they lie together, numbered as the
            bays are. Point at a bay and its stone is ringed here; draw across
            the gravel to rake it.
          </figcaption>
        </div>
        <GardenPlate sources={c.sources} route="projects" idPrefix="index" />
        <dl className="mt-8 grid gap-x-10 gap-y-4 px-gutter text-sm sm:grid-cols-2 lg:grid-cols-4">
          {FORMS.map((form) => (
            <div key={form} className="border-t border-line pt-3">
              <dt className="label text-ink">{capital(FORM_NAME[form])}</dt>
              <dd className="mt-1 text-soft">{FORM_READING[form]}</dd>
            </div>
          ))}
        </dl>
      </figure>
    </Page>
  );
}
