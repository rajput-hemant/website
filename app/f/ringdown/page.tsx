import type { Metadata } from "next";
import Link from "next/link";
import { FigureDefs } from "@/flavors/ringdown/components/harmonograph/figure-defs";
import { Instrument } from "@/flavors/ringdown/components/harmonograph/instrument";
import { Plates } from "@/flavors/ringdown/components/harmonograph/plates";
import { Page } from "@/flavors/ringdown/components/site/page";
import { Container } from "@/flavors/ringdown/components/ui/container";
import {
  actionLinkClass,
  quietLinkClass,
} from "@/flavors/ringdown/components/ui/link-class";
import { Chronology } from "@/flavors/ringdown/components/work/chronology";
import {
  capital,
  collection,
  plural,
  yearSpan,
} from "@/flavors/ringdown/lib/collection";
import { roman } from "@/flavors/ringdown/lib/harmonograph/figure";

import {
  getExperience,
  getProfile,
  getProjects,
  getSiteIdentity,
} from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return pageMetadata({ description: site.description, path: "/" });
}

/**
 * The title page of the catalogue, then the instrument itself drawing the
 * first plate, then every plate, then every role.
 */
export default async function HomePage() {
  const [site, profile, experience, projects] = await Promise.all([
    getSiteIdentity(),
    getProfile(),
    getExperience(),
    getProjects(),
  ]);
  const c = collection(projects);
  const count = c.figures.length;

  return (
    <Page>
      <FigureDefs figures={c.figures} />
      <Container className="grid gap-x-12 gap-y-8 pt-[clamp(2.5rem,1rem+5vw,6rem)] pb-[clamp(2rem,1rem+3vw,3.5rem)] lg:grid-cols-12 lg:items-end">
        <div className="min-w-0 lg:col-span-8">
          <p className="label">Ringdown · Figures drawn at rest</p>
          <h1 className="mt-7 -ml-[0.04em] text-name [overflow-wrap:anywhere]">
            {site.name}
          </h1>
        </div>
        <div className="min-w-0 lg:col-span-4 lg:pb-3">
          <p className="max-w-[34ch] text-lead text-soft">{profile.headline}</p>
          <div className="mt-6 flex flex-wrap gap-x-7 gap-y-1">
            <Link href="/projects" className={actionLinkClass}>
              The plates
            </Link>
            <Link href="/work" className={quietLinkClass}>
              Experience
            </Link>
            <Link href="/resume" className={quietLinkClass}>
              Resume
            </Link>
          </div>
        </div>
      </Container>

      <div className="rd-figure">
        <Instrument
          sources={c.sources}
          figures={c.figures}
          focus={count > 0 ? 0 : -1}
          route="home"
          idPrefix="home"
          number={1}
        />
      </div>

      <Container
        as="section"
        aria-labelledby="plates-heading"
        className="rd-home-plates mt-section"
      >
        <div className="rd-home-head">
          <p className="label">
            Part II ·{" "}
            {count > 0 ? `Plates I to ${roman(count)}` : "No plates yet"} ·{" "}
            {yearSpan(c)}
          </p>
          <h2 id="plates-heading" className="rd-home-h2">
            The figures
          </h2>
          <Link href="/projects" className={actionLinkClass}>
            Find them on the plot
          </Link>
        </div>
        <p className="mt-6 max-w-[58ch] text-soft">
          {capital(plural(count, "figure"))}, one for every project, each drawn
          by the pendulums as they swung down to rest. The tools a project names
          set the ratio of the swings, its status how far they died before the
          pen lifted, its years how long the pen stayed down. Point at a plate
          and the instrument draws it.
        </p>
        <Plates
          plates={c.plates}
          className="mt-12 grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 lg:gap-x-12 lg:gap-y-20"
        />
      </Container>

      <Container
        as="section"
        aria-labelledby="chronology-heading"
        className="print-keep rd-home-roles mt-section"
      >
        <div className="rd-home-head">
          <p className="label">Part III · Particulars</p>
          <h2 id="chronology-heading" className="rd-home-h2">
            Experience
          </h2>
          <Link href="/work" className={actionLinkClass}>
            The weights, role by role
          </Link>
        </div>
        <Chronology
          roles={experience}
          today={new Date()}
          className="border-t-0"
        />
        {profile.availability ? (
          <p className="print-keep mt-10 max-w-[48ch] border-t border-line pt-4 text-sm">
            <span className="block label">Now</span>
            <span className="mt-1.5 block">{profile.availability}</span>
          </p>
        ) : null}
      </Container>
    </Page>
  );
}
