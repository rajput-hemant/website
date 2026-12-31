import type { Metadata } from "next";
import Link from "next/link";
import { Bath } from "@/flavors/ebru/components/book/bath";
import { Plates } from "@/flavors/ebru/components/book/plates";
import { Page } from "@/flavors/ebru/components/site/page";
import { Container } from "@/flavors/ebru/components/ui/container";
import {
  actionLinkClass,
  quietLinkClass,
} from "@/flavors/ebru/components/ui/link-class";
import { Chronology } from "@/flavors/ebru/components/work/chronology";
import {
  capital,
  collection,
  pad2,
  plural,
  yearSpan,
} from "@/flavors/ebru/lib/collection";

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
 * The title leaf of the sample book, then the bath with the first
 * featured sheet in it, then every sample, then the marbler's years.
 */
export default async function HomePage() {
  const [site, profile, experience, projects] = await Promise.all([
    getSiteIdentity(),
    getProfile(),
    getExperience(),
    getProjects(),
  ]);
  const c = collection(projects);
  const count = c.sheets.length;
  // The bath opens on the book's first featured sheet, if it has one.
  const hero = Math.max(
    0,
    c.sheets.findIndex((sheet) => sheet.featured)
  );

  return (
    <Page>
      <Container className="grid gap-x-12 gap-y-8 pt-[clamp(2.25rem,1rem+4vw,5rem)] pb-[clamp(1.75rem,1rem+2.5vw,3rem)] lg:grid-cols-12 lg:items-end">
        <div className="min-w-0 lg:col-span-8">
          <p className="label">
            Ebru · A marbler&rsquo;s sample book ·{" "}
            {count > 0 ? `Nos. 01 to ${pad2(count)}` : "No samples yet"}
          </p>
          <h1 className="eb-name mt-6 -ml-[0.04em] text-name [overflow-wrap:anywhere]">
            {site.name}
          </h1>
        </div>
        <div className="min-w-0 lg:col-span-4 lg:pb-3">
          <p className="max-w-[34ch] text-lead text-soft">{profile.headline}</p>
          <div className="mt-6 flex flex-wrap gap-x-7 gap-y-1">
            <Link href="/projects" className={actionLinkClass}>
              The samples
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

      <div className="eb-figure">
        <Bath
          sources={c.sources}
          plates={c.plates}
          focus={count > 0 ? hero : -1}
          route="home"
          number={1}
          tools
        />
      </div>

      <Container
        as="section"
        aria-labelledby="samples-heading"
        className="mt-section"
      >
        <div className="eb-shelf-head">
          <p className="label">
            {count > 0 ? `Samples 01 to ${pad2(count)}` : "No samples yet"} ·{" "}
            {yearSpan(c)}
          </p>
          <h2 id="samples-heading" className="text-h2">
            The samples
          </h2>
          <Link
            href="/projects"
            data-print="hide"
            className={actionLinkClass}
          >
            Spread them as a fan
          </Link>
        </div>
        <p className="mt-6 max-w-[60ch] text-soft">
          {capital(plural(count, "sheet"))}, one for every project, each pulled
          from the size and pasted into the book with its pots beside it. A
          project&rsquo;s status chooses the pattern, its tools the comb, its
          years how fine the stone is thrown; a featured project is carried one
          step further. Point at a sample and its sheet is made in the bath.
        </p>
        <Plates
          plates={c.plates}
          className="mt-12 grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-12 lg:gap-y-20"
        />
      </Container>

      <Container
        as="section"
        aria-labelledby="chronology-heading"
        className="print-keep mt-section"
      >
        <div className="eb-shelf-head">
          <p className="label">The marbler</p>
          <h2 id="chronology-heading" className="text-h2">
            Experience
          </h2>
          <Link href="/work" className={actionLinkClass}>
            The drying line, in full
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
