import type { Metadata } from "next";
import Link from "next/link";
import {
  ChamberPlate,
  PlateLoupe,
} from "@/flavors/fiducial/components/chamber/chamber-plate";
import { EventKey } from "@/flavors/fiducial/components/chamber/event-key";
import { Page } from "@/flavors/fiducial/components/site/page";
import { Container } from "@/flavors/fiducial/components/ui/container";
import {
  actionLinkClass,
  quietLinkClass,
} from "@/flavors/fiducial/components/ui/link-class";
import { SectionHead } from "@/flavors/fiducial/components/ui/section-head";
import { Chronology } from "@/flavors/fiducial/components/work/chronology";
import {
  capital,
  collection,
  plural,
  yearSpan,
} from "@/flavors/fiducial/lib/collection";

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
 * The name and the work in a few lines, then the plate itself, every
 * project an event on one frame, then every role, then the scanning log.
 */
export default async function HomePage() {
  const [site, profile, experience, projects] = await Promise.all([
    getSiteIdentity(),
    getProfile(),
    getExperience(),
    getProjects(),
  ]);
  const c = collection(projects);
  const count = c.events.length;

  return (
    <Page>
      <Container className="grid gap-x-12 gap-y-8 pt-[clamp(2.5rem,1rem+5vw,6rem)] pb-[clamp(2rem,1rem+3vw,3.75rem)] lg:grid-cols-12 lg:items-end">
        <div className="min-w-0 lg:col-span-8">
          <p className="label">Fiducial · Plates from a working life</p>
          <h1 className="mt-7 -ml-[0.04em] text-name [overflow-wrap:anywhere]">
            {site.name}
          </h1>
        </div>
        <div className="min-w-0 lg:col-span-4 lg:pb-3">
          <p className="max-w-[34ch] text-lead text-soft">{profile.headline}</p>
          <div className="mt-6 flex flex-wrap gap-x-7 gap-y-1">
            <Link href="/projects" className={actionLinkClass}>
              The events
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

      <figure className="fd-figure">
        <ChamberPlate sources={c.sources} route="home" idPrefix="home" />
        <div className="mt-5 grid gap-x-12 gap-y-2 text-sm text-soft lg:grid-cols-12">
          <figcaption className="lg:col-span-7">
            <span className="text-ink">Plate I.</span>{" "}
            {capital(plural(count, "event"))} on one frame, {yearSpan(c)}, one
            for each project, set in the order they happened along the beam. A
            project&rsquo;s tools set how many tracks leave its vertex; its
            status, how fast they run.
          </figcaption>
          <p
            data-print="hide"
            className="fd-live-hint label lg:col-span-4 lg:col-start-9 lg:text-right"
          >
            <span className="fine:hidden">
              Drag across the plate to bend the field
            </span>
            <span className="hidden fine:inline">
              Move across the plate to bend the field; hold to loosen it
            </span>
          </p>
        </div>
      </figure>

      <Container
        as="section"
        aria-labelledby="chronology-heading"
        className="print-keep mt-section"
      >
        <SectionHead
          id="chronology-heading"
          kicker="Exposure log"
          title="Experience"
          action={
            <Link href="/work" className={actionLinkClass}>
              Every role in full
            </Link>
          }
        />
        <Chronology
          roles={experience}
          today={new Date()}
          className="border-t-0"
        />
      </Container>

      <Container
        as="section"
        aria-labelledby="key-heading"
        className="mt-section grid gap-x-12 gap-y-10 lg:grid-cols-12"
      >
        <div className="print-keep lg:col-span-4">
          <p className="label">Scanning log</p>
          <h2 id="key-heading" className="mt-5 text-h2">
            The events
          </h2>
          <p className="mt-6 max-w-[32ch] text-soft">
            Numbered as they were logged. The tracks are read from the work: a
            pair for every three tools, and a V where the project was featured.
            Point at a name and the scanner rings its vertex.
          </p>
          {profile.availability ? (
            <p className="print-keep mt-10 border-t border-line pt-4 text-sm">
              <span className="block label">Now</span>
              <span className="mt-1.5 block">{profile.availability}</span>
            </p>
          ) : null}
          <PlateLoupe
            sources={c.sources}
            idPrefix="home"
            view={4}
            className="sticky top-8 mt-10"
          />
        </div>
        <EventKey entries={c.entries} className="lg:col-span-8" />
      </Container>
    </Page>
  );
}
