import type { Metadata } from "next";
import Link from "next/link";
import { SleeveCard } from "@/flavors/runout/components/catalogue/sleeve-card";
import { Disc } from "@/flavors/runout/components/discography/disc";
import { SideBand } from "@/flavors/runout/components/home/side-band";
import { Page } from "@/flavors/runout/components/site/page";
import { Stage } from "@/flavors/runout/components/stage/stage";
import { Container } from "@/flavors/runout/components/ui/container";
import {
  actionLinkClass,
  linkClass,
} from "@/flavors/runout/components/ui/link-class";
import { boardOf, getCatalogue } from "@/flavors/runout/lib/catalogue";
import { roleYears, yearsSpan } from "@/flavors/runout/lib/release";

import { getExperience, getNow, getProfile } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getCatalogue();
  return pageMetadata({ description: site.description, path: "/" });
}

/**
 * The label's front page: the name and the record on the turntable, then
 * the new releases (the featured projects), the discography and what is
 * playing now. Wide, side A sits under the name, beside the turntable,
 * which stays in view while it scrolls past.
 */
export default async function HomePage() {
  const [{ site, label, releases }, profile, experience, now] =
    await Promise.all([
      getCatalogue(),
      getProfile(),
      getExperience(),
      getNow(),
    ]);
  const featured = releases.filter((r) => r.featured);
  const shown = (featured.length > 0 ? featured : releases).slice(0, 4);
  const board = boardOf(
    releases,
    Math.max(
      0,
      releases.findIndex((r) => r.key === shown[0]?.key)
    ),
    site.name,
    site.initials
  );
  const years = releases
    .map((r) => r.year)
    .filter((y): y is number => y !== null);
  const today = new Date();
  const roles = experience.slice(0, 4).map((role) => ({
    role,
    ...roleYears(role, today),
  }));

  return (
    <Page>
      <Container className="home-top grid gap-x-12 gap-y-10 pt-[clamp(2rem,1rem+4vw,5.5rem)] lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5 lg:row-start-1">
          <p className="mono">
            <span className="text-ink">{label}</span> <span aria-hidden>/</span>{" "}
            Catalogue{" "}
            {years.length > 0
              ? yearsSpan(Math.min(...years), Math.max(...years))
              : null}
          </p>
          <h1 className="mt-6 -ml-[0.05em] text-display [overflow-wrap:anywhere]">
            {site.name}
          </h1>
          <p className="mt-8 max-w-[34ch] text-lead text-soft">
            {profile.headline}
          </p>
          <dl className="mt-10 grid max-w-md grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-4">
            <div>
              <dt className="mono">Releases</dt>
              <dd className="mt-1 text-sm">
                {releases.length} in the catalogue
              </dd>
            </div>
            <div>
              <dt className="mono">Recorded in</dt>
              <dd className="mt-1 text-sm">{profile.location}</dd>
            </div>
            {profile.availability ? (
              <div className="col-span-2">
                <dt className="mono">Bookings</dt>
                <dd className="mt-1 text-sm">{profile.availability}</dd>
              </div>
            ) : null}
          </dl>
        </div>
        {/*
         * Wide, the turntable stands beside side A and stays while it
         * scrolls, so hovering a sleeve puts its record on in view.
         */}
        <Stage
          route="home"
          board={board}
          className="home-stage lg:sticky lg:top-[max(1rem,calc(50svh-17rem))] lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1 lg:self-start"
        />
        <section
          aria-labelledby="new-heading"
          className="home-new mt-section min-w-0 lg:col-span-5 lg:row-start-2 lg:mt-14"
        >
          <SideBand
            id="new-heading"
            side="A"
            title="New releases"
            action={
              <Link href="/projects" className={actionLinkClass}>
                The full catalogue, {releases.length} releases
              </Link>
            }
          />
          <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-12 sm:gap-x-8">
            {shown.map((release) => {
              const spec = board.releases.find((r) => r.key === release.key);
              return spec ? (
                <li key={release.key}>
                  <SleeveCard release={release} spec={spec} />
                </li>
              ) : null;
            })}
          </ul>
        </section>
      </Container>

      {roles.length > 0 ? (
        <Container
          as="section"
          aria-labelledby="disc-heading"
          className="home-singles mt-section"
        >
          <SideBand
            id="disc-heading"
            side="B"
            title="Singles"
            action={
              <Link href="/work" className={actionLinkClass}>
                Every single
              </Link>
            }
          />
          <ol>
            {roles.map(({ role, from, to, current }) => (
              <li
                key={role.id}
                className="grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-x-5 border-b border-line py-5 sm:grid-cols-[3.5rem_7rem_minmax(0,1fr)_minmax(0,1fr)] sm:gap-x-8"
              >
                <Disc
                  id={role.id}
                  from={from}
                  to={to}
                  current={current}
                  className="size-12 sm:size-14"
                />
                <span className="hidden mono sm:block">
                  {yearsSpan(from, current ? null : to)}
                </span>
                <span className="min-w-0">
                  <span className="block text-h3">{role.company}</span>
                  <span className="mt-1 block mono sm:hidden">
                    {yearsSpan(from, current ? null : to)}
                  </span>
                </span>
                <span className="col-start-2 text-sm text-soft sm:col-start-auto">
                  {role.title}
                </span>
              </li>
            ))}
          </ol>
        </Container>
      ) : null}

      {now.items.length > 0 ? (
        <Container
          as="section"
          aria-labelledby="now-heading"
          className="home-now mt-section grid gap-x-12 gap-y-6 lg:grid-cols-12"
        >
          <div className="lg:col-span-4">
            <p className="mono">Run-out</p>
            <h2 id="now-heading" className="mt-4 text-h2">
              Now playing
            </h2>
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            <ul className="grid gap-4 text-lead">
              {now.items.slice(0, 3).map((item) => (
                <li key={item.text} className="border-t border-line pt-4">
                  {item.text}
                </li>
              ))}
            </ul>
            <p className="mt-6">
              <Link href="/now" className={linkClass}>
                Everything on the turntable now
              </Link>
            </p>
          </div>
        </Container>
      ) : null}
    </Page>
  );
}
