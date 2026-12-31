import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/herbarium/components/site/page";
import { CollectionGrid } from "@/flavors/herbarium/components/specimen/collection-grid";
import { PhenologyChart } from "@/flavors/herbarium/components/specimen/phenology-chart";
import { SpecimenIndex } from "@/flavors/herbarium/components/specimen/specimen-index";
import { Container } from "@/flavors/herbarium/components/ui/container";
import {
  actionLinkClass,
  linkClass,
} from "@/flavors/herbarium/components/ui/link-class";
import { loadCollection } from "@/flavors/herbarium/lib/collection";
import {
  phenologiesIn,
  phenologyWords,
} from "@/flavors/herbarium/lib/herbarium";

import { getExperience, getNow, getSiteIdentity } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { hrefProps } from "@/lib/safe-href";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return pageMetadata({
    description: site.description,
    path: "/",
  });
}

/**
 * The herbarium's front room: the collector and the sheets on the bench,
 * the field record as a phenology chart, the whole collection as a drawer
 * of small plates, and this season's notes.
 */
export default async function HomePage() {
  const [{ entries, sheets, flora, profile }, experience, now] =
    await Promise.all([loadCollection(), getExperience(), getNow()]);
  const featured = sheets.filter((_, i) => entries[i]?.project.featured);
  const onBench = featured.length > 0 ? featured : sheets.slice(0, 4);
  const firstYear = sheets.find((s) => s.year !== null)?.year ?? null;

  return (
    <Page>
      <Container className="pt-[clamp(2rem,1rem+3vw,4.5rem)]">
        <SpecimenIndex
          sheets={onBench}
          flora={flora}
          intro={
            <div>
              <p className="label">
                {flora}
                {firstYear ? <> &middot; collected since {firstYear}</> : null}
              </p>
              <h1 className="mt-6 text-display">{profile.name}</h1>
              <p className="mt-6 max-w-[34ch] text-lead text-soft">
                {profile.headline}
              </p>
              <p className="mt-6 max-w-[42ch] text-soft">
                Every project kept here is a pressed specimen, grown from its
                own data: the seasons since it was started give the plant its
                height, the size of its stack the nodes on its stem, and whether
                it still ships decides if it is in flower, in leaf, a seedling
                or gone to seed.
              </p>
              {profile.availability ? (
                <p className="mt-6 flex items-baseline gap-2.5 text-sm">
                  <span
                    aria-hidden
                    className="size-2 shrink-0 translate-y-[-1px] rounded-full bg-accent"
                  />
                  {profile.availability}
                </p>
              ) : null}
            </div>
          }
        />
      </Container>

      <Container
        as="section"
        aria-labelledby="record-heading"
        className="mt-section print:mt-6"
      >
        <div className="flora-head">
          <p className="flora-head__no figures" aria-hidden>
            II
          </p>
          <div>
            <p className="label">Field record</p>
            <h2 id="record-heading" className="mt-2 text-h2">
              Where the work <em>grew</em>
            </h2>
          </div>
          <Link href="/work" className={actionLinkClass}>
            The full field record
          </Link>
        </div>
        <div className="sheet mt-8 px-[clamp(1rem,0.5rem+2vw,2.5rem)] py-6">
          <PhenologyChart roles={experience} today={new Date()} />
        </div>
      </Container>

      <Container
        as="section"
        aria-labelledby="collection-heading"
        className="mt-section print:mt-6"
      >
        <div className="flora-head">
          <p className="flora-head__no figures" aria-hidden>
            III
          </p>
          <div>
            <p className="label">The collection, {sheets.length} sheets</p>
            <h2 id="collection-heading" className="mt-2 text-h2">
              Every specimen, <em>in the order collected</em>
            </h2>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-soft">
              {phenologiesIn(entries).map((p) => (
                <li key={p}>
                  {phenologyWords[p].word}:{" "}
                  {phenologyWords[p].meaning.toLowerCase()}
                </li>
              ))}
            </ul>
          </div>
          <Link href="/projects" className={actionLinkClass}>
            Work the key
          </Link>
        </div>
        <CollectionGrid sheets={sheets} className="mt-10 print:mt-4" />
      </Container>

      <Container
        as="section"
        aria-labelledby="season-heading"
        className="mt-section grid gap-x-10 gap-y-8 lg:grid-cols-12 print:mt-4 print:grid-cols-12 print:gap-x-4 print:gap-y-3"
      >
        <div className="lg:col-span-4 print:col-span-4">
          <p className="label">This season</p>
          <h2 id="season-heading" className="mt-4 text-h2">
            Notes from the <em>bench</em>
          </h2>
          <p className="mt-4 text-soft">
            Updated {formatDate(now.updatedAt)}.{" "}
            <Link href="/now" className={`text-ink ${linkClass}`}>
              The season&rsquo;s log
            </Link>
          </p>
        </div>
        <ol className="lg:col-span-7 lg:col-start-6 print:col-span-8">
          {now.items.map((item, i) => (
            <li
              key={item.text}
              className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline gap-3 border-b border-line py-4 first:border-t first:border-t-line-strong print:py-1"
            >
              <span aria-hidden className="label figures">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className="text-lead print:text-sm">
                {item.link ? (
                  <a {...hrefProps(item.link)} className={linkClass}>
                    {item.text}
                  </a>
                ) : (
                  item.text
                )}
              </p>
            </li>
          ))}
        </ol>
      </Container>
    </Page>
  );
}
