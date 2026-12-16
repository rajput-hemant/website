import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/flavors/herbarium/components/site/page";
import { SpecimenSheet } from "@/flavors/herbarium/components/specimen/specimen-sheet";
import { buttonClass } from "@/flavors/herbarium/components/ui/button";
import { Container } from "@/flavors/herbarium/components/ui/container";
import { actionLinkClass } from "@/flavors/herbarium/components/ui/link-class";
import { PageHeader } from "@/flavors/herbarium/components/ui/page-header";
import { RichText } from "@/flavors/herbarium/components/ui/rich-text";
import { loadCollection } from "@/flavors/herbarium/lib/collection";
import {
  authority,
  epithetMeaning,
  phenologyWords,
  roman,
  seasons,
} from "@/flavors/herbarium/lib/herbarium";

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectPage,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { safeHref } from "@/lib/safe-href";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = projectStaticParams;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

/** One specimen's full sheet: the plant and its label, the collector's notes, its habitat and its neighbours in the drawer. */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectPage(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, previous: prev, next } = result;
  const { sheets, flora, site } = await loadCollection();
  const sheet = sheets.find((s) => s.slug === project.slug);
  if (!sheet) notFound();
  const words = phenologyWords[sheet.phenology];
  const neighbour = (other: { slug: string } | null | undefined) =>
    other ? sheets.find((s) => s.slug === other.slug) : undefined;
  const before = neighbour(prev);
  const after = neighbour(next);

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  return (
    <Page>
      <PageHeader
        label={
          <>
            Tab. {roman(sheet.n)} &middot; {sheet.accession}
          </>
        }
        title={project.name}
        lede={
          <>
            <span className="binomial text-ink">
              {sheet.genus} {sheet.epithet}
            </span>{" "}
            <span className="text-faint">{authority(site.initials)}</span>
            <span className="mt-3 block">{project.tagline}</span>
          </>
        }
        meta={[
          {
            label: "Collected",
            value: project.year != null ? String(project.year) : "Undated",
          },
          {
            label: "Phenology",
            value: `${words.word} (${words.meaning.toLowerCase()})`,
          },
          { label: "Growth", value: seasons(sheet.age) },
          { label: "Habit", value: epithetMeaning(sheet.epithet) },
        ]}
        aside={<SpecimenSheet sheet={sheet} flora={flora} route="project" />}
      >
        {links.length > 0 ? (
          <div className="mt-8 flex flex-wrap gap-3">
            {links.map((link, i) => (
              <a
                key={link.href}
                href={safeHref(link.href)}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass({
                  variant: i === 0 ? "ink" : "outline",
                })}
              >
                {link.label} <span aria-hidden>↗</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ))}
          </div>
        ) : null}
      </PageHeader>

      <Container className="mt-section grid gap-x-10 gap-y-14 lg:grid-cols-12">
        <section aria-labelledby="notes-heading" className="lg:col-span-7">
          <h2 id="notes-heading" className="label">
            Collector&rsquo;s notes
          </h2>
          <RichText value={project.description} className="mt-5 text-lead" />
          {project.image ? (
            <figure className="sheet mt-10 p-[clamp(0.75rem,0.4rem+1.6vw,1.5rem)]">
              <Image
                src={project.image.url}
                alt={project.image.alt}
                width={project.image.width}
                height={project.image.height}
                placeholder={project.image.blurDataUrl ? "blur" : "empty"}
                {...(project.image.blurDataUrl !== undefined && {
                  blurDataURL: project.image.blurDataUrl,
                })}
                sizes="(min-width: 64rem) 55vw, 100vw"
                className="h-auto w-full"
              />
              <figcaption className="mt-3 label">
                Field photograph &middot; {sheet.accession}
              </figcaption>
            </figure>
          ) : null}
        </section>
        <section
          aria-labelledby="habitat-heading"
          className="grid content-start gap-4 lg:col-span-4 lg:col-start-9"
        >
          <h2 id="habitat-heading" className="label">
            Habitat &middot; {project.stack.length} associated species
          </h2>
          <ul className="grid border-t border-line-strong">
            {project.stack.map((item, i) => (
              <li
                key={item}
                className="grid grid-cols-[2rem_minmax(0,1fr)] items-baseline border-b border-line py-3"
              >
                <span aria-hidden className="label figures">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="text-lead">{item}</span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-soft">
            Their count sets the nodes on the stem of the plant above.
          </p>
        </section>
      </Container>

      <Container
        as="nav"
        aria-label="Neighbouring sheets"
        className="mt-section"
      >
        <div className="grid gap-4 border-t border-line-strong pt-5 sm:grid-cols-3">
          {before ? (
            <Link
              href={`/projects/${before.slug}`}
              className="group grid min-h-11 content-start gap-1"
            >
              <span className="label">&larr; Tab. {roman(before.n)}</span>
              <span className="text-lead fine:group-hover:text-accent">
                {before.name}
              </span>
              <span className="binomial text-sm text-soft">
                {before.genus} {before.epithet}
              </span>
            </Link>
          ) : (
            <span />
          )}
          <Link
            href="/projects"
            className={`${actionLinkClass} self-center sm:justify-self-center`}
          >
            The accessions register
          </Link>
          {after ? (
            <Link
              href={`/projects/${after.slug}`}
              className="group grid min-h-11 content-start gap-1 sm:text-right"
            >
              <span className="label">Tab. {roman(after.n)} &rarr;</span>
              <span className="text-lead fine:group-hover:text-accent">
                {after.name}
              </span>
              <span className="binomial text-sm text-soft">
                {after.genus} {after.epithet}
              </span>
            </Link>
          ) : null}
        </div>
      </Container>
    </Page>
  );
}
