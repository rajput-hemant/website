import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/flavors/device/components/site/page";
import { PageHeader } from "@/flavors/device/components/site/page-header";
import { SpecTable } from "@/flavors/device/components/site/spec-table";
import { buttonClass } from "@/flavors/device/components/ui/button";
import { Container } from "@/flavors/device/components/ui/container";
import { actionLinkClass } from "@/flavors/device/components/ui/link-class";
import { RichText } from "@/flavors/device/components/ui/rich-text";
import { UnitProvider } from "@/flavors/device/components/unit/unit-provider";
import { UnitSlot } from "@/flavors/device/components/unit/unit-slot";
import {
  pad2,
  productionStates,
  programLabel,
  programsOf,
} from "@/flavors/device/lib/product";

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

/** One program: the unit tuned to it, its notes, its parts list and its neighbours. */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectPage(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index, previous: prev, next } = result;
  const programs = programsOf(projects);
  const n = index + 1;
  const state = productionStates[project.status];

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  return (
    <Page>
      <UnitProvider programs={programs} selected={index}>
        <PageHeader
          href="/projects"
          title={project.name}
          lede={project.tagline}
          meta={[
            {
              label: "Program",
              value: `${programLabel(n)} / ${pad2(projects.length)}`,
            },
            {
              label: "Year",
              value: project.year !== null ? String(project.year) : "Undated",
            },
            { label: "State", value: state.word },
            { label: "Stack", value: `${pad2(project.stack.length)} parts` },
          ]}
        >
          <UnitSlot route="project" />
        </PageHeader>

        {links.length > 0 ? (
          <Container className="mt-8 flex flex-wrap gap-3">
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
          </Container>
        ) : null}

        <Container className="mt-section grid gap-x-10 gap-y-14 lg:grid-cols-12">
          <section aria-labelledby="notes-heading" className="lg:col-span-7">
            <h2
              id="notes-heading"
              className="border-b border-line-strong pb-3 label"
            >
              Program notes
            </h2>
            {project.image ? (
              <figure className="module mt-6 overflow-hidden rounded-[12px] p-2">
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
                  className="h-auto w-full rounded-[8px]"
                />
              </figure>
            ) : null}
            <RichText value={project.description} className="mt-6 text-lead" />
          </section>
          <section
            aria-labelledby="parts-heading"
            className="grid content-start gap-8 lg:col-span-4 lg:col-start-9"
          >
            <SpecTable
              caption="Specifications"
              rows={[
                { label: "Program", value: programLabel(n) },
                { label: "Released", value: project.year ?? "Undated" },
                { label: "Production", value: state.word },
                { label: "Status", value: state.meaning },
                {
                  label: "Featured",
                  value: project.featured ? "On a preset" : "No",
                },
              ]}
            />
            <div>
              <h2
                id="parts-heading"
                className="border-b border-line-strong pb-3 label"
              >
                Parts list, {pad2(project.stack.length)} items
              </h2>
              <ol>
                {project.stack.map((item, i) => (
                  <li
                    key={item}
                    className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline border-b border-line py-2.5"
                  >
                    <span className="figure text-label text-faint">
                      {pad2(i + 1)}
                    </span>
                    <span className="font-medium">{item}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </Container>

        <Container
          as="nav"
          aria-label="Neighbouring programs"
          className="mt-section"
        >
          <div className="grid gap-4 border-t border-line-strong pt-5 sm:grid-cols-3">
            {prev ? (
              <Link
                href={`/projects/${prev.slug}`}
                className="group grid min-h-11 content-start gap-1"
              >
                <span className="label">Previous, {programLabel(n - 1)}</span>
                <span className="text-lead font-medium fine:group-hover:underline fine:group-hover:decoration-signal">
                  {prev.name}
                </span>
              </Link>
            ) : (
              <span />
            )}
            <Link
              href="/projects"
              className={`${actionLinkClass} self-center sm:justify-self-center`}
            >
              Program table
            </Link>
            {next ? (
              <Link
                href={`/projects/${next.slug}`}
                className="group grid min-h-11 content-start gap-1 sm:text-right"
              >
                <span className="label">Next, {programLabel(n + 1)}</span>
                <span className="text-lead font-medium fine:group-hover:underline fine:group-hover:decoration-signal">
                  {next.name}
                </span>
              </Link>
            ) : null}
          </div>
        </Container>
      </UnitProvider>
    </Page>
  );
}
