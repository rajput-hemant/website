import type { Metadata } from "next";
import Link from "next/link";
import { Bench } from "@/flavors/lens/components/bench/bench";
import { LensDrawing } from "@/flavors/lens/components/bench/lens-drawing";
import { Spectrum } from "@/flavors/lens/components/bench/spectrum";
import { OpticalPath } from "@/flavors/lens/components/path/optical-path";
import { Page } from "@/flavors/lens/components/site/page";
import {
  actionLinkClass,
  quietLinkClass,
} from "@/flavors/lens/components/ui/link-class";
import { Ray } from "@/flavors/lens/components/ui/ray";
import {
  pad2,
  plateItem,
  platesOf,
  prescription,
  yearsOn,
} from "@/flavors/lens/lib/optics";
import { spectrumLines } from "@/flavors/lens/lib/spectrum";
import { pageView, projectView } from "@/flavors/lens/lib/views";

import {
  getExperience,
  getProfile,
  getProjects,
  getSiteIdentity,
} from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { formatMonthYear } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return pageMetadata({
    description: site.description,
    path: "/",
  });
}

/**
 * The bench itself: the whole first view is the plate with the glass over
 * it, the name set on the plate. Along its foot, a tray of slides, the
 * selected work: point at or focus one and its plate goes under the glass.
 * Then the optical path, and three ways on.
 */
export default async function HomePage() {
  const [site, profile, experience, projects] = await Promise.all([
    getSiteIdentity(),
    getProfile(),
    getExperience(),
    getProjects(),
  ]);
  const ordered = orderProjectsForCatalog(projects);
  const featured = ordered.filter((project) => project.featured);
  const shown = featured.length >= 3 ? featured : ordered.slice(0, 6);
  const plates = platesOf(ordered);
  const shownPlates = plates.filter((plate) =>
    shown.some((project) => project.id === plate.id)
  );
  const path = prescription(experience, new Date());
  const years = yearsOn(path);
  const recent = [...experience]
    .sort((a, b) => b.startDate.localeCompare(a.startDate))
    .slice(0, 4);

  return (
    <Page>
      <section aria-labelledby="name-heading" className="home-hero">
        <div className="home-bench">
          <Bench
            route="index"
            className="size-full"
            plate={pageView({
              id: "index",
              kicker: `Plate 00 / ${pad2(plates.length)}`,
              title: site.name,
              left: profile.location,
              right: `${years} years on the bench`,
            })}
            plates={plates.map((plate) => projectView(plate, plates.length))}
          />
        </div>
        <div className="home-caption">
          <h1 id="name-heading" className="text-h3 font-normal">
            {site.name}
          </h1>
          <p className="mt-2 max-w-[30ch] text-lead text-soft">
            {profile.headline}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-1">
            <Link href="/projects" className={actionLinkClass}>
              Pull focus through the work
              <Ray />
            </Link>
            <Link href="/about" className={quietLinkClass}>
              About
            </Link>
          </div>
        </div>
        <div className="home-tray">
          <p id="tray-heading" className="micro">
            <span className="text-ink">The slide tray</span> ·{" "}
            {pad2(shownPlates.length)} of {pad2(plates.length)} plates
            {/* The glass, live or drawn, follows a pointer; a finger opens
                the plate, so a touch screen is told that instead. */}
            <span className="hidden fine:inline">
              {" "}
              · point at one to see it through the glass
            </span>
            <span className="fine:hidden"> · tap one to open its plate</span>
          </p>
          <ol
            aria-labelledby="tray-heading"
            className="tray"
            data-glass-keepout
          >
            {shownPlates.map((plate) => {
              const project = shown.find((p) => p.id === plate.id);
              return (
                <li key={plate.id}>
                  <Link
                    href={`/projects/${plate.slug}`}
                    data-scene-item={plateItem(plate.slug)}
                    data-scene-label={plate.title}
                    className="slide"
                  >
                    <span aria-hidden className="slide-window">
                      <LensDrawing
                        form={plate.form}
                        kind={plate.kind}
                        className="size-[62%] overflow-visible"
                      />
                      <Spectrum
                        lines={spectrumLines(plate.stack)}
                        className="slide-spectrum spectrum-strip"
                      />
                    </span>
                    <span className="slide-label">
                      <span aria-hidden className="micro">
                        {pad2(plate.n)}
                      </span>
                      <span className="slide-name">{plate.title}</span>
                      {project ? (
                        <span className="sr-only">, {project.tagline}</span>
                      ) : null}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section
        aria-labelledby="path-heading"
        className="mx-auto mt-section max-w-[100rem] px-gutter"
      >
        <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
          <div>
            <p className="micro">
              <span className="text-ink">Prescription</span> ·{" "}
              {path.elements.length} elements, {path.from} to now
            </p>
            <h2 id="path-heading" className="mt-4 text-h2">
              The optical <em>path</em>
            </h2>
            <p className="mt-4 text-soft">
              Light enters at the first role and comes to focus today.
            </p>
          </div>
          <OpticalPath path={path} className="lg:mt-8" />
        </div>
        <ol className="mt-12 grid gap-x-8 border-t border-ink sm:grid-cols-2 lg:grid-cols-4">
          {recent.map((role) => (
            <li key={role.id} className="border-b border-line py-5">
              <span className="micro">
                {formatMonthYear(role.startDate)}
                {role.endDate ? "" : " · now"}
              </span>
              <span className="mt-2 block text-lead">{role.company}</span>
              <span className="block text-sm text-soft">{role.title}</span>
            </li>
          ))}
        </ol>
        <p className="mt-6">
          <Link href="/about" className={actionLinkClass}>
            Trace the beam yourself
            <Ray />
          </Link>
        </p>
      </section>
    </Page>
  );
}
