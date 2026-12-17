import type { Metadata } from "next";
import Link from "next/link";
import { AtlasDefs } from "@/flavors/nephele/components/atlas/cloud-drawing";
import { Plates } from "@/flavors/nephele/components/atlas/plates";
import { Sky } from "@/flavors/nephele/components/atlas/sky";
import { Page } from "@/flavors/nephele/components/site/page";
import { Container } from "@/flavors/nephele/components/ui/container";
import {
  actionLinkClass,
  quietLinkClass,
} from "@/flavors/nephele/components/ui/link-class";
import { SectionHead } from "@/flavors/nephele/components/ui/section-head";
import { Chronology } from "@/flavors/nephele/components/work/chronology";
import { roman } from "@/flavors/nephele/lib/atlas/cloud";
import {
  capital,
  collection,
  plural,
  yearSpan,
} from "@/flavors/nephele/lib/collection";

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
 * The title page of the register, then the sky over it with the first
 * plate's cloud, then every plate, then every role.
 */
export default async function HomePage() {
  const [site, profile, experience, projects] = await Promise.all([
    getSiteIdentity(),
    getProfile(),
    getExperience(),
    getProjects(),
  ]);
  const c = collection(projects);
  const count = c.clouds.length;
  // The title plate is the register's first towering cloud, if it has one.
  const hero = Math.max(
    0,
    c.clouds.findIndex((cloud) => cloud.featured)
  );

  return (
    <Page>
      <AtlasDefs />
      <Container className="grid gap-x-12 gap-y-8 pt-[clamp(2.5rem,1rem+5vw,6rem)] pb-[clamp(2rem,1rem+3vw,3.5rem)] lg:grid-cols-12 lg:items-end">
        <div className="min-w-0 lg:col-span-8">
          <p className="label">Nephele · A register of clouds</p>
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

      <div className="nf-figure">
        <Sky
          sources={c.sources}
          clouds={c.clouds}
          focus={count > 0 ? hero : -1}
          route="home"
          idPrefix="home"
          number={1}
        />
      </div>

      <Container
        as="section"
        aria-labelledby="plates-heading"
        className="mt-section"
      >
        <SectionHead
          id="plates-heading"
          kicker={count > 0 ? `Plates I to ${roman(count)}` : "No plates yet"}
          title="The register"
          aside={<span>{yearSpan(c)}</span>}
          action={
            <Link href="/projects" className={actionLinkClass}>
              How a cloud is classified
            </Link>
          }
        />
        <p className="mt-6 max-w-[58ch] text-soft">
          {capital(plural(count, "cloud"))}, one for every project, each
          observed and classified as the old registers did. A project&rsquo;s
          status sets its genus, its tools the species, its years how far it
          spreads across the sky; a featured project towers. Point at a plate
          and its cloud forms over the register.
        </p>
        <Plates
          plates={c.plates}
          idPrefix="home"
          className="mt-12 grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 lg:gap-x-12 lg:gap-y-20"
        />
      </Container>

      <Container
        as="section"
        aria-labelledby="chronology-heading"
        className="print-keep mt-section"
      >
        <SectionHead
          id="chronology-heading"
          kicker="The observer"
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
