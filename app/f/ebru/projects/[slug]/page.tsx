import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bath } from "@/flavors/ebru/components/book/bath";
import { TippedSheet } from "@/flavors/ebru/components/book/plates";
import { Swatches } from "@/flavors/ebru/components/book/swatches";
import { Page } from "@/flavors/ebru/components/site/page";
import { buttonClass } from "@/flavors/ebru/components/ui/button";
import { Container } from "@/flavors/ebru/components/ui/container";
import { actionLinkClass } from "@/flavors/ebru/components/ui/link-class";
import { PageHeader } from "@/flavors/ebru/components/ui/page-header";
import { RichText } from "@/flavors/ebru/components/ui/rich-text";
import { collection, type Plate } from "@/flavors/ebru/lib/collection";
import { sheetItem } from "@/flavors/ebru/lib/marbling/board";
import {
  FAMILIES,
  noteOf,
  patternName,
  recipeLine,
  sampleNo,
  STATUS_NAME,
} from "@/flavors/ebru/lib/marbling/sheet";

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

/** A neighbouring sample: its sheet small, its number and its name. */
function Neighbour({
  plate,
  label,
  end,
}: {
  plate: Plate;
  label: string;
  end?: boolean;
}) {
  const { sheet } = plate;
  return (
    <Link
      href={plate.href}
      data-scene-item={sheetItem(sheet.index)}
      className={`eb-plate-link group grid min-h-11 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-4 ${end ? "sm:grid-cols-[minmax(0,1fr)_4.5rem] sm:text-right" : ""}`}
    >
      <TippedSheet
        plate={plate}
        ticket={false}
        className={end ? "sm:order-2" : undefined}
      />
      <span className="grid gap-1">
        <span className="label">{label}</span>
        <span className="eb-plate-name text-h3">
          {sheet.name || "Untitled"}
        </span>
      </span>
    </Link>
  );
}

/** One sample: its sheet made in the bath, its story, how it was made, and its neighbours. */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectPage(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index } = result;
  const c = collection(projects);
  const plate = c.plates[index];
  if (!plate) notFound();
  const { sheet } = plate;
  const prev = c.plates[index - 1];
  const next = c.plates[index + 1];
  const count = c.sheets.length;

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const facts: { term: string; value: string }[] = [
    { term: "Pattern", value: patternName(sheet) },
    { term: "Paper", value: sheet.paper.name },
    { term: "Pots", value: String(sheet.inks.length) },
    { term: "Drops", value: String(sheet.drops) },
    {
      term:
        sheet.family === "suminagashi" || sheet.family === "nest"
          ? "Stirs"
          : "Rakes",
      value: String(sheet.passes),
    },
    {
      term: "Tines",
      value: sheet.pitch === null ? "None" : `${sheet.pitch} mm`,
    },
  ];

  return (
    <Page>
      <PageHeader
        part={`Sample ${sampleNo(index)} of ${sampleNo(count - 1)}`}
        title={project.name}
        lede={project.tagline}
        meta={[
          { label: "Made", value: sheet.year ?? "Undated" },
          {
            label: "Status",
            value: STATUS_NAME[sheet.status] ?? sheet.status,
          },
          { label: "Tools", value: String(sheet.stack) },
        ]}
        aside={
          <section aria-labelledby="note-heading" className="lg:pt-1">
            <h2 id="note-heading" className="label">
              Marbler&apos;s note
            </h2>
            <p className="mt-3 text-h3">
              <span className="italic">{patternName(sheet)}</span> on{" "}
              {sheet.paper.name.toLowerCase()}
            </p>
            <p className="mt-2 max-w-[52ch] text-sm text-soft">
              {FAMILIES[sheet.family].gloss}
            </p>
            <p className="mt-3 max-w-[52ch] text-sm text-soft">
              {noteOf(sheet)}
            </p>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 border-t border-line sm:grid-cols-3 print:grid-cols-3">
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

      <div className="eb-figure mt-[clamp(2.5rem,1rem+4vw,5rem)] print:mt-8">
        <Bath
          sources={c.sources}
          plates={c.plates}
          focus={index}
          route="project"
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
          aria-labelledby="sheet-heading"
          className="print-keep lg:col-span-5 lg:col-start-8"
        >
          <h2 id="sheet-heading" className="label">
            The pulled sheet, No. {sampleNo(index)}
          </h2>
          <figure className="mt-4">
            <TippedSheet plate={plate} />
            <figcaption className="mt-4 grid gap-3 text-sm text-soft">
              <span>
                <span className="caption text-ink italic">
                  {patternName(sheet)}
                </span>{" "}
                on {sheet.paper.name.toLowerCase()}. {recipeLine(sheet)}.
              </span>
              <Swatches sheet={sheet} named />
            </figcaption>
          </figure>
        </aside>
      </Container>

      <Container
        as="nav"
        aria-label="Neighbouring samples"
        data-print="hide"
        className="mt-section"
      >
        <div className="grid items-center gap-6 border-t border-line-strong pt-6 sm:grid-cols-3">
          {prev ? (
            <Neighbour plate={prev} label={`← No. ${sampleNo(index - 1)}`} />
          ) : (
            <span />
          )}
          <Link
            href="/projects"
            className={`${actionLinkClass} self-center sm:justify-self-center`}
          >
            Every sample
          </Link>
          {next ? (
            <Neighbour
              plate={next}
              label={`No. ${sampleNo(index + 1)} →`}
              end
            />
          ) : null}
        </div>
      </Container>
    </Page>
  );
}
