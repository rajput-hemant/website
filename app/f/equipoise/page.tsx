import type { Metadata } from "next";
import Link from "next/link";
import { ElementKey } from "@/flavors/equipoise/components/mobile/element-key";
import { MobileFrame } from "@/flavors/equipoise/components/mobile/mobile-frame";
import { Page } from "@/flavors/equipoise/components/site/page";
import { Container } from "@/flavors/equipoise/components/ui/container";
import {
  actionLinkClass,
  quietLinkClass,
} from "@/flavors/equipoise/components/ui/link-class";
import { Chronology } from "@/flavors/equipoise/components/work/chronology";
import {
  collection,
  newestMoving,
  plural,
  yearSpan,
} from "@/flavors/equipoise/lib/collection";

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
 * The frame's width cap: it never grows taller than the screen, and on
 * paper it shares the first leaf with the name.
 */
const frameWidth =
  "mx-auto w-full max-w-[min(100%,calc((100svh-8rem)*7/10))] print:max-w-[52%]";

/**
 * Home hangs its own mobile: the same sheets balanced for a tall, narrow
 * frame (7:10), so the cascade falls in one long spine instead of the
 * hall's wide spread, with the newest work still moving turned to you.
 */
const HOME_ASPECT = 0.7;

/**
 * The mobile on the wall with its label, the chronology straight after,
 * then the key: every element's sheet and name, the legend to the piece
 * (the projects index keeps the full checklist).
 */
export default async function HomePage() {
  const [site, profile, experience, projects] = await Promise.all([
    getSiteIdentity(),
    getProfile(),
    getExperience(),
    getProjects(),
  ]);
  const c = collection(projects);
  const count = c.elements.length;
  // Home hangs the same mobile with one sheet turned to you: the newest
  // still moving, so the front page leads with the latest work.
  const facing = newestMoving(c);
  const turned = c.elements[facing];

  return (
    <Page>
      <Container className="grid gap-x-12 gap-y-10 pt-[clamp(2rem,1rem+4vw,4.5rem)] lg:grid-cols-12">
        <div className="flex min-w-0 flex-col lg:col-span-5 lg:pb-6">
          <p className="label">The mobile</p>
          <h1 className="mt-6 -ml-[0.06em] text-name [overflow-wrap:anywhere]">
            {site.name}
          </h1>
          <p className="mt-8 max-w-[30ch] text-lead text-soft">
            {profile.headline}
          </p>
          {profile.availability ? (
            <p className="mt-6 flex items-center gap-2.5 text-sm font-medium">
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full bg-paint-yellow"
              />
              {profile.availability}
            </p>
          ) : null}
          <div className="mt-9 flex flex-wrap gap-x-7 gap-y-2">
            <Link href="/projects" className={actionLinkClass}>
              The elements
            </Link>
            <Link href="/work" className={quietLinkClass}>
              Experience
            </Link>
            <Link href="/resume" className={quietLinkClass}>
              Resume
            </Link>
          </div>
          <dl className="mt-16 hidden grid-cols-[auto_1fr] gap-x-8 gap-y-1.5 border-t border-line pt-4 text-sm lg:mt-20 lg:grid">
            <dt className="pt-0.5 label">Based in</dt>
            <dd>{profile.location}</dd>
            <dt className="pt-0.5 label">Elements</dt>
            <dd className="figures">{count}</dd>
            <dt className="pt-0.5 label">Roles</dt>
            <dd className="figures">{experience.length}</dd>
          </dl>
        </div>
        <figure className="min-w-0 lg:col-span-7">
          <MobileFrame
            sources={c.sources}
            route="home"
            aspects={[HOME_ASPECT]}
            facing={facing}
            links={c.entries.map((entry) => entry.href)}
            className={frameWidth}
          />
          <figcaption className={`${frameWidth} mt-4 text-sm text-soft`}>
            <span className="font-semibold text-ink">{site.name}</span>,{" "}
            <span className="caption">Equipoise</span>, {yearSpan(c)}. Painted
            sheet and steel wire, {plural(count, "element")}, each arm balanced
            against what it carries. Colour by status, area by years in the
            collection, shape cut from the name.
            {turned ? (
              <>
                {" "}
                Turned to face you:{" "}
                <span className="text-ink">{turned.name}</span>, the newest
                {turned.status === "active" || turned.status === "maintained"
                  ? " still moving"
                  : ""}
                .
              </>
            ) : null}
          </figcaption>
        </figure>
      </Container>

      <Container
        as="section"
        aria-labelledby="chronology-heading"
        className="mt-section"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-line-strong pb-4">
          <h2 id="chronology-heading" className="text-h2">
            Experience{" "}
            <span className="caption font-normal text-soft">in rods</span>
          </h2>
          <Link href="/work" className={actionLinkClass}>
            The hung register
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
        className="mt-section grid gap-x-12 gap-y-8 lg:grid-cols-12 print:mt-10 print:break-inside-avoid print:grid-cols-12 print:gap-x-6"
      >
        <div className="lg:col-span-4 print:col-span-3">
          <p className="label">Key</p>
          <h2 id="key-heading" className="mt-4 text-h2">
            The elements
          </h2>
          <p className="mt-5 max-w-[32ch] text-soft">
            One sheet per project, numbered as it hangs, oldest at the top.{" "}
            <span data-print="hide" className="eq-live-only hidden fine:inline">
              Point at a name and its sheet turns to face you; take hold of a
              sheet to swing it on its wire.
            </span>
          </p>
          <p className="mt-5">
            <Link href="/projects" className={quietLinkClass}>
              The full checklist
            </Link>
          </p>
        </div>
        <ElementKey
          entries={c.entries}
          className="lg:col-span-8 print:col-span-9 print:break-inside-avoid"
        />
      </Container>
    </Page>
  );
}
