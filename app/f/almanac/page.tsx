import type { Metadata } from "next";
import Link from "next/link";
import { EphemerisTable } from "@/flavors/almanac/components/almanac/ephemeris-table";
import { FigureCard } from "@/flavors/almanac/components/almanac/figure-card";
import { CarriedSky } from "@/flavors/almanac/components/plate/carried-sky";
import { PageWidth } from "@/flavors/almanac/components/plate/page-width";
import { Plate } from "@/flavors/almanac/components/plate/plate";
import { StateLegend } from "@/flavors/almanac/components/plate/state-mark";
import { Page } from "@/flavors/almanac/components/site/page";
import { Container } from "@/flavors/almanac/components/ui/container";
import {
  actionLinkClass,
  quietLinkClass,
} from "@/flavors/almanac/components/ui/link-class";
import { catalogue, ephemeris, spell } from "@/flavors/almanac/lib/almanac";
import { epoch, generateSky } from "@/flavors/almanac/lib/sky";

import {
  getExperience,
  getProfile,
  getProjects,
  getSiteIdentity,
} from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return pageMetadata({
    description: site.description,
    path: "/",
  });
}

/**
 * The frontispiece: the observer and a plate of the sky, then the
 * ephemeris of roles, then the figures in view (the featured projects).
 */
export default async function HomePage() {
  const [site, profile, experience, projects] = await Promise.all([
    getSiteIdentity(),
    getProfile(),
    getExperience(),
    getProjects(),
  ]);
  const cat = catalogue(projects);
  const sky = generateSky(cat);
  const now = new Date();
  const rows = ephemeris(experience, now);
  const featured = new Set(
    projects.filter((p) => p.featured).map((p) => p.slug)
  );
  const inView = sky.constellations.filter((c) => featured.has(c.slug));
  const aim = inView.at(-1)?.slug ?? sky.constellations.at(-1)?.slug ?? null;
  const stars = sky.constellations.reduce((n, c) => n + c.stars.length, 0);
  const rest = site.name.slice(site.firstName.length).trim();
  const taglines = new Map(projects.map((p) => [p.slug, p.tagline]));
  const span = sky.span
    ? sky.span.from === sky.span.to
      ? String(sky.span.from)
      : `${sky.span.from} to ${sky.span.to}`
    : "Undated";

  return (
    <Page>
      <PageWidth />
      <Container className="frontispiece grid gap-x-14 gap-y-10 pt-[clamp(1.75rem,1rem+2.4vw,3.25rem)] lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <p className="caps">
            Frontispiece <span aria-hidden>·</span> Epoch {epoch(now)}
          </p>
          <h1 className="rule-double mt-3 text-name [overflow-wrap:anywhere]">
            {site.firstName}
            {rest ? (
              <>
                {" "}
                <em>{rest}</em>
              </>
            ) : null}
          </h1>
          <p className="mt-6 max-w-[30ch] italic-serif text-[clamp(1.375rem,1.1rem+0.8vw,1.75rem)] leading-[1.28] text-soft">
            {profile.headline}
          </p>
          <dl className="mt-8 grid max-w-md grid-cols-2 border-t border-line-strong figures">
            {[
              {
                label: "Figures charted",
                value: String(sky.constellations.length),
              },
              { label: "Stars in them", value: String(stars) },
              { label: "Bodies in the ephemeris", value: String(rows.length) },
              { label: "Epoch of the sky", value: span },
            ].map((item) => (
              <div key={item.label} className="border-b border-line py-2 pr-4">
                <dt className="caps">{item.label}</dt>
                <dd className="text-[1.5rem] leading-tight">{item.value}</dd>
              </div>
            ))}
          </dl>
          {profile.availability ? (
            <p className="mt-6 flex items-baseline gap-2 text-soft">
              <span aria-hidden className="text-accent">
                ✦
              </span>
              {profile.availability}
            </p>
          ) : null}
          <div className="mt-6 flex flex-wrap gap-x-7 gap-y-1">
            <Link href="/projects" className={actionLinkClass}>
              The catalogue of figures
            </Link>
            <Link href="/work" className={quietLinkClass}>
              The ephemeris
            </Link>
          </div>
        </div>
        <Plate
          projects={cat}
          route="home"
          slug={aim}
          plate="I"
          epoch={epoch(now)}
          finder
          look
          outside
          // On paper the plate shares the first leaf with the name.
          className="min-w-0 lg:col-span-7 print:mx-auto print:w-[91%]"
        />
        <CarriedSky
          figures={sky.constellations.map((c) => ({
            slug: c.slug,
            name: c.name,
            year: c.year,
          }))}
          aim={aim}
          className="-mt-8 lg:col-span-7 lg:col-start-6"
        />
      </Container>

      <Container
        as="section"
        id="figures"
        aria-labelledby="figures-heading"
        className="mt-section scroll-mt-6"
      >
        <div className="grid gap-x-14 gap-y-3 border-t-2 border-ink pt-4 lg:grid-cols-12 lg:items-baseline">
          <p className="caps lg:col-span-3">Figures in view</p>
          <h2 id="figures-heading" className="text-h2 lg:col-span-6">
            Selected <em>projects</em>,{" "}
            <span className="text-soft">
              {spell(inView.length)} of {spell(sky.constellations.length)}{" "}
              figures
            </span>
          </h2>
          <p className="lg:col-span-3 lg:text-right">
            <Link href="/projects" className={actionLinkClass}>
              The planisphere
            </Link>
          </p>
        </div>
        <StateLegend
          statuses={inView.map((c) => c.status)}
          className="flex flex-wrap gap-x-8 gap-y-1 py-4 text-[1rem]"
        />
        <ul className="mt-6 grid gap-x-8 gap-y-14 sm:grid-cols-2 xl:grid-cols-4">
          {inView.map((figure) => (
            <li key={figure.index} className="flex">
              <FigureCard
                figure={figure}
                tagline={taglines.get(figure.slug) ?? ""}
                className="w-full"
              />
            </li>
          ))}
        </ul>
      </Container>
      <Container
        as="section"
        aria-labelledby="ephemeris-heading"
        className="mt-section"
      >
        <div className="grid gap-x-14 gap-y-3 border-t-2 border-ink pt-4 lg:grid-cols-12 lg:items-baseline">
          <p className="caps lg:col-span-3">Plate II · The ephemeris</p>
          <h2 id="ephemeris-heading" className="text-h2 lg:col-span-6">
            Bodies above <em>the horizon</em>
          </h2>
          <p className="lg:col-span-3 lg:text-right">
            <Link href="/work" className={actionLinkClass}>
              Every role in full
            </Link>
          </p>
        </div>
        <EphemerisTable
          rows={rows}
          caption="Roles, newest first: when each began, when it ended, and how long it ran"
          className="mt-6"
        />
      </Container>
    </Page>
  );
}
