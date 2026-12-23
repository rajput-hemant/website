import type { Metadata } from "next";
import Link from "next/link";
import { GardenPlate } from "@/flavors/raking/components/garden/garden-plate";
import { LightCaption } from "@/flavors/raking/components/garden/light-caption";
import { LightDial } from "@/flavors/raking/components/garden/light-dial";
import { StoneKey } from "@/flavors/raking/components/garden/stone-key";
import { Page } from "@/flavors/raking/components/site/page";
import { Container } from "@/flavors/raking/components/ui/container";
import {
  actionLinkClass,
  quietLinkClass,
} from "@/flavors/raking/components/ui/link-class";
import { Chronology } from "@/flavors/raking/components/work/chronology";
import { capital, collection, plural } from "@/flavors/raking/lib/collection";
import { groupsInWords } from "@/flavors/raking/lib/garden/layout";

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
 * The name and the work in a few lines, then the garden seen from the
 * veranda, then every role, then the key to the stones.
 */
export default async function HomePage() {
  const [site, profile, experience, projects] = await Promise.all([
    getSiteIdentity(),
    getProfile(),
    getExperience(),
    getProjects(),
  ]);
  const c = collection(projects);
  const count = c.stones.length;

  return (
    <Page>
      <Container className="grid gap-x-12 gap-y-8 pt-[clamp(2.5rem,1rem+5vw,6.5rem)] pb-[clamp(2rem,1rem+3vw,4rem)] lg:grid-cols-12 lg:items-end">
        <div className="min-w-0 lg:col-span-7">
          <p className="label">Raking Light · A garden of work</p>
          <h1 className="mt-7 -ml-[0.04em] text-name [overflow-wrap:anywhere]">
            {site.name}
          </h1>
        </div>
        <div className="min-w-0 lg:col-span-4 lg:col-start-9 lg:pb-3">
          <p className="max-w-[34ch] text-lead text-soft">{profile.headline}</p>
          <div className="mt-6 flex flex-wrap gap-x-7 gap-y-1">
            <Link href="/projects" className={actionLinkClass}>
              The stones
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

      <figure className="mx-auto max-w-[110rem]">
        <GardenPlate sources={c.sources} route="home" idPrefix="home" />
        <Container
          as="div"
          className="mt-5 grid gap-x-12 gap-y-2 text-sm text-soft lg:grid-cols-12"
        >
          <figcaption className="lg:col-span-7">
            <span className="text-ink">Plate I.</span>{" "}
            {capital(plural(count, "stone"))}
            {count > 3 ? `, set in groups of ${groupsInWords(count)}` : ""}, one
            for each project, ringed by the rake. <LightCaption />
          </figcaption>
          <div className="grid gap-3 lg:col-span-4 lg:col-start-9">
            <p className="label" data-print="hide">
              <span className="fine:hidden">
                Drag across the gravel to rake it
              </span>
              <span className="hidden fine:inline">
                Draw the pointer through the gravel to rake it
              </span>
            </p>
            <LightDial id="home-light" className="max-w-[20rem]" />
          </div>
        </Container>
      </figure>

      <Container
        as="section"
        aria-labelledby="chronology-heading"
        className="rl-home-chrono mt-section"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 pb-6">
          <div>
            <p className="label">Chronology</p>
            <h2 id="chronology-heading" className="mt-4 text-h2">
              Experience
            </h2>
          </div>
          <Link href="/work" className={actionLinkClass}>
            The raked bed, every role in full
          </Link>
        </div>
        <Chronology
          roles={experience}
          today={new Date()}
          className="border-t-0"
        />
      </Container>

      <Container
        as="section"
        aria-labelledby="key-heading"
        className="rl-home-key mt-section grid gap-x-12 gap-y-10 lg:grid-cols-12"
      >
        <div className="lg:col-span-4">
          <p className="label">Key to the plate</p>
          <h2 id="key-heading" className="mt-5 text-h2">
            The stones
          </h2>
          <p className="mt-6 max-w-[32ch] text-soft">
            Numbered as they are listed. A stone&rsquo;s size follows the tools
            it was made with, its form how the project stands today. Point at a
            name and its stone is ringed in red.
          </p>
          {profile.availability ? (
            <p className="print-keep mt-10 border-t border-line pt-4 text-sm">
              <span className="block label">Now</span>
              <span className="mt-1.5 block">{profile.availability}</span>
            </p>
          ) : null}
        </div>
        <StoneKey entries={c.entries} className="lg:col-span-8" />
      </Container>
    </Page>
  );
}
