import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AtlasDefs,
  PlateDrawing,
} from "@/flavors/nephele/components/atlas/cloud-drawing";
import { CloudNumbers, Sky } from "@/flavors/nephele/components/atlas/sky";
import { Page } from "@/flavors/nephele/components/site/page";
import { buttonClass } from "@/flavors/nephele/components/ui/button";
import { Container } from "@/flavors/nephele/components/ui/container";
import { actionLinkClass } from "@/flavors/nephele/components/ui/link-class";
import { PageHeader } from "@/flavors/nephele/components/ui/page-header";
import { RichText } from "@/flavors/nephele/components/ui/rich-text";
import { cloudItem } from "@/flavors/nephele/lib/atlas/board";
import {
  abbreviation,
  classification,
  ETAGE_NAME,
  GENERA,
  km,
  noteOf,
  plateOf,
  STATUS_NAME,
  type Cloud,
} from "@/flavors/nephele/lib/atlas/cloud";
import { featureOf } from "@/flavors/nephele/lib/atlas/frame";
import { collection, projectHref } from "@/flavors/nephele/lib/collection";

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectPage,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { safeHref } from "@/lib/safe-href";

type Props = { params: Promise<{ slug: string }> };

/**
 * Every project is prerendered; one published after the build renders on its
 * first request once the `project` tag is expired, then stays cached.
 */
export const dynamicParams = true;

export const generateStaticParams = projectStaticParams;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

/** A neighbouring plate: its cloud small, its number and its name. */
function Neighbour({
  cloud,
  label,
  end,
}: {
  cloud: Cloud;
  label: string;
  end?: boolean;
}) {
  return (
    <Link
      href={projectHref(cloud.slug)}
      data-scene-item={cloudItem(cloud.index)}
      className={`nf-plate-link group grid min-h-11 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-4 ${end ? "sm:grid-cols-[minmax(0,1fr)_4.5rem] sm:text-right" : ""}`}
    >
      <span
        className={`nf-sheet relative block aspect-square ${end ? "sm:order-2" : ""}`}
      >
        <PlateDrawing
          cloud={cloud}
          id={`next-${cloud.index}`}
          className="absolute inset-[7%] block size-[86%]"
        />
      </span>
      <span className="grid gap-1">
        <span className="label">{label}</span>
        <span className="nf-plate-name text-h3">
          {cloud.name || "Untitled"}
        </span>
      </span>
    </Link>
  );
}

/** One plate: its cloud in the sky, its story, its observation and its neighbours. */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectPage(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index } = result;
  const c = collection(projects);
  const cloud = c.clouds[index];
  if (!cloud) notFound();
  const prev = c.clouds[index - 1];
  const next = c.clouds[index + 1];
  const count = c.clouds.length;
  const genus = GENERA[cloud.genus];

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const facts: { term: string; value: string }[] = [
    { term: "Genus", value: `${genus.name} (${genus.abbr})` },
    { term: "Species", value: cloud.species },
    { term: "Étage", value: ETAGE_NAME[genus.etage] },
    { term: "Base", value: km(cloud.base) },
    { term: "Summit", value: km(cloud.top) },
    { term: "Across", value: km(cloud.extent) },
    { term: "Feature", value: featureOf(cloud) },
    { term: "Masses", value: String(cloud.puffs.length) },
  ];

  return (
    <Page>
      <AtlasDefs />
      <PageHeader
        part={`Plate ${plateOf(index)} of ${plateOf(count - 1)}`}
        title={project.name}
        lede={project.tagline}
        meta={[
          { label: "Made", value: cloud.year ?? "Undated" },
          {
            label: "Status",
            value: STATUS_NAME[cloud.status] ?? cloud.status,
          },
          { label: "Cloud", value: abbreviation(cloud) },
        ]}
        aside={
          <section aria-labelledby="note-heading" className="lg:pt-1">
            <h2 id="note-heading" className="label">
              Observer&apos;s note
            </h2>
            <p className="mt-3 text-h3">
              <span className="italic">{classification(cloud)}</span>
            </p>
            <p className="mt-3 max-w-[46ch] text-sm text-soft">
              {noteOf(cloud)}
            </p>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 border-t border-line sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 print:grid-cols-2">
              {facts.map((fact) => (
                <div key={fact.term} className="border-b border-line py-2.5">
                  <dt className="label">{fact.term}</dt>
                  <dd className="mt-1 text-sm figures">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        }
      >
        {links.length > 0 ? (
          <div data-print="hide" className="mt-9 flex flex-wrap gap-3">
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

      <div className="nf-figure mt-[clamp(2.5rem,1rem+4vw,5rem)] print:mt-8">
        <Sky
          sources={c.sources}
          clouds={c.clouds}
          focus={index}
          route="project"
          idPrefix="project"
          number={1}
        />
      </div>

      <Container className="mt-section grid gap-x-12 gap-y-14 lg:grid-cols-12 print:mt-10 print:grid-cols-2 print:gap-x-8">
        <section aria-labelledby="story-heading" className="lg:col-span-6">
          <h2 id="story-heading" className="label">
            About the work
          </h2>
          {project.image ? (
            <div className="mt-6">
              <Image
                src={project.image.url}
                alt={project.image.alt}
                width={project.image.width}
                height={project.image.height}
                placeholder={project.image.blurDataUrl ? "blur" : "empty"}
                {...(project.image.blurDataUrl !== undefined && {
                  blurDataURL: project.image.blurDataUrl,
                })}
                sizes="(min-width: 64rem) 50vw, 100vw"
                className="h-auto w-full"
              />
            </div>
          ) : null}
          <RichText value={project.description} className="mt-6 text-lead" />
          {project.stack.length > 0 ? (
            <div className="mt-12">
              <h2 className="label">Made with</h2>
              <ul className="mt-2 grid grid-cols-2 gap-x-5 border-t border-line">
                {project.stack.map((item) => (
                  <li
                    key={item}
                    className="border-b border-line py-2.5 text-sm"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
        <aside
          aria-labelledby="plate-heading"
          className="print-keep lg:col-span-5 lg:col-start-8"
        >
          <h2 id="plate-heading" className="label">
            Plate {plateOf(index)}
          </h2>
          <figure className="mt-4">
            <div className="nf-sheet relative aspect-square">
              <PlateDrawing
                cloud={cloud}
                id={`aside-${index}`}
                className="absolute inset-[6%] block size-[88%]"
              />
              <span aria-hidden className="nf-plate-number">
                Pl. {plateOf(index)}
              </span>
              <span aria-hidden className="nf-plate-genus">
                {abbreviation(cloud)}
              </span>
            </div>
            <figcaption className="mt-4 text-sm text-soft">
              <span className="caption text-ink italic">
                {classification(cloud)}
              </span>
              , {ETAGE_NAME[genus.etage].toLowerCase()}.{" "}
              <CloudNumbers cloud={cloud} className="mt-1" />
            </figcaption>
          </figure>
        </aside>
      </Container>

      <Container
        as="nav"
        aria-label="Neighbouring plates"
        data-print="hide"
        className="mt-section"
      >
        <div className="grid items-center gap-6 border-t border-line-strong pt-6 sm:grid-cols-3">
          {prev ? (
            <Neighbour cloud={prev} label={`← Plate ${plateOf(index - 1)}`} />
          ) : (
            <span />
          )}
          <Link
            href="/projects"
            className={`${actionLinkClass} self-center sm:justify-self-center`}
          >
            Every plate
          </Link>
          {next ? (
            <Neighbour
              cloud={next}
              label={`Plate ${plateOf(index + 1)} →`}
              end
            />
          ) : null}
        </div>
      </Container>
    </Page>
  );
}
