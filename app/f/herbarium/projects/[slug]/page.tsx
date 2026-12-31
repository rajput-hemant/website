import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeepSheet } from "@/flavors/herbarium/components/sheet/deep-sheet";
import { FragmentPacket } from "@/flavors/herbarium/components/sheet/fragment-packet";
import { PlainImage } from "@/flavors/herbarium/components/sheet/plain-image";
import { Page } from "@/flavors/herbarium/components/site/page";
import { buttonClass } from "@/flavors/herbarium/components/ui/button";
import { RichText } from "@/flavors/herbarium/components/ui/rich-text";
import { cdnSrcSet } from "@/flavors/herbarium/lib/cdn-image";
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
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { blockText } from "@/lib/data/sections";
import type { ProjectSection } from "@/lib/data/types";
import { safeHref } from "@/lib/safe-href";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = projectStaticParams;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

/** A slip's tag on the sheet: its heading, or its first few words. */
function slipTag(section: ProjectSection): string {
  if (section.heading) return section.heading;
  const words = section.body
    .map(blockText)
    .join(" ")
    .split(/\s+/)
    .filter(Boolean);
  return words.length > 5 ? `${words.slice(0, 5).join(" ")}…` : words.join(" ");
}

/**
 * One specimen, its sheet at full height under a hand lens. The case study
 * is the determination slips pinned around the plant, read beside it; the
 * label, stamp and barcode on the sheet are the facts; the fragment packet
 * glued to it holds the habitat and the links. Neighbouring sheets in the
 * cabinet are at the foot.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectShowcase(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, previous: prev, next, sections, figures } = result;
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
  const photos = [
    ...(project.image
      ? [{ id: "image", image: project.image, caption: undefined }]
      : []),
    ...figures,
  ];

  return (
    <Page>
      <div className="mx-auto grid w-full max-w-[96rem] gap-x-[clamp(1.5rem,0.5rem+3vw,4rem)] gap-y-10 px-gutter pt-[clamp(1rem,0.5rem+1.5vw,2rem)] lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="lg:sticky lg:top-4">
            <DeepSheet
              sheet={sheet}
              flora={flora}
              pins={sections.map((section) => ({
                id: section.id,
                text: slipTag(section),
              }))}
              packet={<FragmentPacket stack={project.stack} links={links} />}
              mark={project.stack[0]}
            />
          </div>
        </div>

        <div className="min-w-0 lg:col-span-5 lg:pt-6">
          <p className="label">
            Tab. {roman(sheet.n)} &middot; {sheet.accession} &middot;{" "}
            {sections.length} {sections.length === 1 ? "slip" : "slips"}
          </p>
          <h1 className="mt-4 text-title">{project.name}</h1>
          <p className="mt-4 text-lead">
            <span className="binomial">
              {sheet.genus} {sheet.epithet}
            </span>{" "}
            <span className="text-faint">{authority(site.initials)}</span>
          </p>
          <p className="mt-2 max-w-[40ch] text-lead text-soft">
            {project.tagline}
          </p>

          <dl className="mt-6 grid grid-cols-2 border-t border-line-strong">
            {[
              [
                "Collected",
                project.year !== null ? String(project.year) : "Undated",
              ],
              ["Phenology", `${words.word} (${words.meaning.toLowerCase()})`],
              ["Growth", seasons(sheet.age)],
              ["Habit", epithetMeaning(sheet.epithet)],
            ].map(([term, value]) => (
              <div key={term} className="border-b border-line py-2.5 pr-3">
                <dt className="label">{term}</dt>
                <dd className="mt-0.5">{value}</dd>
              </div>
            ))}
          </dl>

          {links.length > 0 ? (
            <div className="mt-6 flex flex-wrap gap-3">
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

          <section aria-labelledby="det-heading" className="mt-12">
            <h2 id="det-heading" className="label text-ink">
              Determination slips
            </h2>
            <ol className="mt-4 grid gap-4">
              {sections.map((section, i) => (
                <li key={section.id}>
                  <article
                    id={section.id}
                    aria-labelledby={`${section.id}-h`}
                    className="det-slip"
                  >
                    <h3 id={`${section.id}-h`} className="det-slip__head">
                      <span className="label text-accent figures">
                        Det. {roman(i + 1)}
                      </span>
                      {section.heading ? (
                        <span className="det-slip__title">
                          {section.heading}
                        </span>
                      ) : null}
                    </h3>
                    <RichText value={section.body} className="mt-2" />
                  </article>
                </li>
              ))}
            </ol>
          </section>

          {photos.length > 0 ? (
            <section aria-labelledby="photo-heading" className="mt-12">
              <h2 id="photo-heading" className="label text-ink">
                Field photographs
              </h2>
              <div className="mt-4 grid gap-6">
                {photos.map((photo) => (
                  <figure key={photo.id} className="sheet m-0 p-3">
                    {/* The CDN's own widths, no image runtime: the route
                        is at its budget. */}
                    <PlainImage
                      src={photo.image.url}
                      {...cdnSrcSet(photo.image.url)}
                      sizes="(min-width: 64rem) 38vw, 100vw"
                      alt={photo.image.alt}
                      width={photo.image.width}
                      height={photo.image.height}
                      loading="lazy"
                      decoding="async"
                      className="h-auto w-full"
                      style={
                        photo.image.blurDataUrl
                          ? {
                              backgroundImage: `url(${photo.image.blurDataUrl})`,
                              backgroundSize: "cover",
                            }
                          : undefined
                      }
                    />
                    <figcaption className="mt-2 label">
                      {photo.caption ??
                        `Field photograph \u00b7 ${sheet.accession}`}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          ) : null}

          <nav
            aria-label="Neighbouring sheets"
            className="mt-14 border-t border-line-strong pt-4"
          >
            <p className="label">In the same cabinet</p>
            <ul className="mt-2 grid gap-1">
              {before ? (
                <li>
                  <Link
                    href={`/projects/${before.slug}`}
                    className="folder-link"
                  >
                    <span className="label">&larr; Tab. {roman(before.n)}</span>
                    <span>{before.name}</span>
                    <span className="binomial text-sm text-soft">
                      {before.genus} {before.epithet}
                    </span>
                  </Link>
                </li>
              ) : null}
              {after ? (
                <li>
                  <Link
                    href={`/projects/${after.slug}`}
                    className="folder-link"
                  >
                    <span className="label">Tab. {roman(after.n)} &rarr;</span>
                    <span>{after.name}</span>
                    <span className="binomial text-sm text-soft">
                      {after.genus} {after.epithet}
                    </span>
                  </Link>
                </li>
              ) : null}
              <li>
                <Link href="/projects" className="folder-link">
                  <span className="label">Key</span>
                  <span>Back to the key to the collection</span>
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </Page>
  );
}
