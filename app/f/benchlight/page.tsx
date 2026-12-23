import type { Metadata } from "next";
import Link from "next/link";
import { Bench } from "@/flavors/benchlight/components/bench/bench";
import { SignCards } from "@/flavors/benchlight/components/bench/cards";
import { Strip } from "@/flavors/benchlight/components/shop/strip";
import { Page } from "@/flavors/benchlight/components/site/page";
import { Container } from "@/flavors/benchlight/components/ui/container";
import {
  actionLinkClass,
  quietLinkClass,
} from "@/flavors/benchlight/components/ui/link-class";
import { Chronology } from "@/flavors/benchlight/components/work/chronology";
import {
  capital,
  collection,
  pad2,
  plural,
  yearSpan,
} from "@/flavors/benchlight/lib/collection";
import { phoneSign } from "@/flavors/benchlight/lib/neon/view";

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
 * The shop's front: the name, then the bench with the first featured sign
 * on it, then every job, then the bender's years.
 */
export default async function HomePage() {
  const [site, profile, experience, projects] = await Promise.all([
    getSiteIdentity(),
    getProfile(),
    getExperience(),
    getProjects(),
  ]);
  const c = collection(projects);
  const count = c.signs.length;
  // The bench opens on the shop's first featured sign, if it has one.
  const hero = Math.max(
    0,
    c.signs.findIndex((sign) => sign.featured)
  );
  // A phone's bench opens on the featured sign bent largest on a narrow
  // stage (a short legend), so its letters read at a glance.
  const featured = c.signs.some((sign) => sign.featured);
  const phone = phoneSign(c.signs, (sign) => !featured || sign.featured);

  return (
    <Page>
      <Container className="grid gap-x-12 gap-y-8 pt-[clamp(2.25rem,1rem+4vw,5rem)] pb-[clamp(1.75rem,1rem+2.5vw,3rem)] lg:grid-cols-12 lg:items-end">
        <div className="min-w-0 lg:col-span-8">
          <p className="label">
            Benchlight · Glass bent by hand ·{" "}
            {count > 0 ? `Jobs 01 to ${pad2(count)}` : "No jobs yet"}
          </p>
          <h1 className="bn-name mt-6 -ml-[0.04em] text-name [overflow-wrap:anywhere]">
            {site.name}
          </h1>
        </div>
        <div className="min-w-0 lg:col-span-4 lg:pb-3">
          <p className="max-w-[34ch] text-lead text-soft">{profile.headline}</p>
          <div className="mt-6 flex flex-wrap gap-x-7 gap-y-1">
            <Link href="/projects" className={actionLinkClass}>
              The signs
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

      <div className="bn-figure">
        <Bench
          sources={c.sources}
          signs={c.signs}
          focus={count > 0 ? hero : -1}
          phone={count > 0 ? phone : -1}
          route="home"
          number={1}
        />
      </div>

      <Container
        as="section"
        aria-labelledby="signs-heading"
        className="mt-section"
      >
        <Strip
          id="signs-heading"
          no="A"
          title="The signs"
          note={`${count > 0 ? `Jobs 01 to ${pad2(count)}` : "No jobs yet"} · ${yearSpan(c)}`}
          action={
            <Link href="/projects" className={actionLinkClass}>
              See them on the wall
            </Link>
          }
        />
        <p className="mt-6 max-w-[60ch] text-soft">
          {capital(plural(count, "sign"))}, one for every project, each bent
          from a single run of tube over its paper pattern. A project&rsquo;s
          status chooses the gas and the glass, its tools the bore of the tube,
          and a featured project carries a swash beneath its name in a second
          gas. Point at a sign and it is fired up on the bench; on the wall they
          hang in the dark.
        </p>
        <SignCards
          cards={c.cards}
          className="mt-12 grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-12 lg:gap-y-20"
        />
      </Container>

      <Container
        as="section"
        aria-labelledby="chronology-heading"
        className="print-keep mt-section"
      >
        <Strip
          id="chronology-heading"
          no="B"
          title="Experience"
          note="The bender's years"
          action={
            <Link href="/work" className={actionLinkClass}>
              Every time card
            </Link>
          }
        />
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
