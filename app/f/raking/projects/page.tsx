import type { Metadata } from "next";
import { GardenPlate } from "@/flavors/raking/components/garden/garden-plate";
import { StoneKey } from "@/flavors/raking/components/garden/stone-key";
import { Page } from "@/flavors/raking/components/site/page";
import { Container } from "@/flavors/raking/components/ui/container";
import { PageHeader } from "@/flavors/raking/components/ui/page-header";
import { SectionHead } from "@/flavors/raking/components/ui/section-head";
import {
  capital,
  collection,
  plural,
  yearSpan,
} from "@/flavors/raking/lib/collection";
import { groupSizes } from "@/flavors/raking/lib/garden/layout";
import { FORM_NAME, type StoneForm } from "@/flavors/raking/lib/garden/stones";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const FORMS: StoneForm[] = ["standing", "arching", "flat", "reclining"];

const FORM_READING: Record<StoneForm, string> = {
  standing: "a featured project, still kept, or one in active work",
  arching: "work in progress, or a featured project now retired",
  flat: "kept and maintained",
  reclining: "archived, at rest",
};

/** Every stone in the garden, with the key that names it. */
export default async function ProjectsPage() {
  const c = collection(await getProjects());
  const count = c.stones.length;
  return (
    <Page>
      <PageHeader
        part="The stones"
        title="Projects"
        lede={page.description}
        meta={[
          { label: "Stones", value: count },
          { label: "Groups", value: groupSizes(count).length },
          { label: "Made", value: yearSpan(c) },
        ]}
      />

      <figure className="mx-auto mt-[clamp(2.5rem,1rem+4vw,5rem)] max-w-[110rem]">
        <GardenPlate sources={c.sources} route="projects" idPrefix="index" />
        <Container as="div" className="mt-5 text-sm text-soft">
          <figcaption className="max-w-[60ch]">
            <span className="text-ink">Plate II.</span>{" "}
            {capital(plural(count, "stone"))}, one per project, numbered as the
            key below lists them.
          </figcaption>
        </Container>
      </figure>

      <Container
        as="section"
        aria-labelledby="key-heading"
        className="mt-section grid gap-x-12 gap-y-10 lg:grid-cols-12"
      >
        <div className="lg:col-span-4">
          <SectionHead
            id="key-heading"
            kicker="Key"
            title="How a stone is chosen"
            size="h3"
            className="border-b-0 pb-0"
          />
          <dl className="mt-8 grid gap-4 border-t border-line pt-5 text-sm">
            {FORMS.map((form) => (
              <div key={form}>
                <dt className="label text-ink">{capital(FORM_NAME[form])}</dt>
                <dd className="mt-1 text-soft">{FORM_READING[form]}</dd>
              </div>
            ))}
            <div>
              <dt className="label text-ink">Size</dt>
              <dd className="mt-1 text-soft">
                Grows with every tool the project names; a featured project is
                set larger.
              </dd>
            </div>
          </dl>
        </div>
        <StoneKey entries={c.entries} className="lg:col-span-8" />
      </Container>
    </Page>
  );
}
