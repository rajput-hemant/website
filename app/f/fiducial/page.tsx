import type { Metadata } from "next";
import Link from "next/link";
import { ChamberPlate } from "@/flavors/fiducial/components/chamber/chamber-plate";
import { EventGlyph } from "@/flavors/fiducial/components/chamber/event-glyph";
import {
  PlateReticle,
  type ReticleEvent,
} from "@/flavors/fiducial/components/chamber/plate-reticle";
import { Page } from "@/flavors/fiducial/components/site/page";
import { Container } from "@/flavors/fiducial/components/ui/container";
import {
  actionLinkClass,
  quietLinkClass,
} from "@/flavors/fiducial/components/ui/link-class";
import { Chronology } from "@/flavors/fiducial/components/work/chronology";
import { drawChamber } from "@/flavors/fiducial/lib/chamber/drawing";
import {
  chamberModel,
  eventItem,
  figureOf,
} from "@/flavors/fiducial/lib/chamber/model";
import {
  capital,
  collection,
  pad2,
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
 * project an event on one frame, read through the scanning table's
 * reticle, then every role, then the way on.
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
  // Each event's vertex in both plate shapes, for the reticle.
  const vertexAt = (shape: "wide" | "tall") => {
    const d = drawChamber(chamberModel(c.sources, shape));
    return (i: number): [number, number] => {
      const l = d.labels.find((label) => label.index === i);
      return l ? [l.vx / d.width, l.vy / d.height] : [0.5, 0.5];
    };
  };
  const wideAt = vertexAt("wide");
  const tallAt = vertexAt("tall");
  const reticle: ReticleEvent[] = c.entries.map((entry, i) => ({
    item: eventItem(i),
    figure: figureOf(i),
    name: entry.event.name || entry.event.slug || "Untitled",
    slug: entry.event.slug,
    href: entry.href,
    wide: wideAt(i),
    tall: tallAt(i),
  }));

  return (
    <Page>
      <Container className="grid gap-x-12 gap-y-8 pt-[clamp(2.5rem,1rem+5vw,6rem)] pb-[clamp(2rem,1rem+3vw,3.75rem)] lg:grid-cols-12 lg:items-end lg:pt-[clamp(2rem,4svh,3.5rem)] lg:pb-[clamp(1.25rem,2.5svh,2.25rem)]">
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

      <figure className="fd-figure fd-figure-home">
        <PlateReticle
          events={reticle}
          glyphs={c.events.map((event) => (
            <EventGlyph key={event.slug} event={event} className="size-full" />
          ))}
        >
          <ChamberPlate sources={c.sources} route="home" idPrefix="home" />
        </PlateReticle>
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
        className="fd-home-log mt-section"
      >
        <div className="fd-roll-head">
          <h2 id="chronology-heading" className="fd-runs-title">
            <span className="label">Exposure log</span>
            Experience
          </h2>
          <Link href="/work" className={actionLinkClass}>
            The run sheet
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
        aria-labelledby="next-heading"
        className="print-keep mt-section"
      >
        <h2 id="next-heading" className="fd-runs-title">
          <span className="label">Further down the roll</span>
          Where to look next
        </h2>
        <ul className="fd-onward">
          {[
            {
              href: "/projects",
              title: "The scanning table",
              text: `${capital(plural(count, "event"))} laid out to move, magnify and read under the reticle, every one reconstructed on its own sheet.`,
            },
            {
              href: "/about",
              title: "The logbook",
              text: "Who keeps it: the shifts worked, the instruments signed out, the training, and where to write.",
            },
            {
              href: "/now",
              title: "The current frame",
              text:
                profile.availability ??
                "What is in hand this month, pencilled on the frame.",
            },
          ].map((item, i) => (
            <li key={item.href} className="fd-onward-frame">
              <p aria-hidden className="fd-contact-edge">
                <span>{pad2(i + 1)}A</span>
                <span>{item.href}</span>
              </p>
              <h3 className="fd-contact-title">
                <Link href={item.href} className="fd-contact-link">
                  {item.title}
                </Link>
              </h3>
              <p className="fd-contact-note">{item.text}</p>
            </li>
          ))}
        </ul>
      </Container>
    </Page>
  );
}
