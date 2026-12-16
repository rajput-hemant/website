import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bench } from "@/flavors/lens/components/bench/bench";
import { Page } from "@/flavors/lens/components/site/page";
import { buttonClass } from "@/flavors/lens/components/ui/button";
import { Container } from "@/flavors/lens/components/ui/container";
import { PageHeader } from "@/flavors/lens/components/ui/page-header";
import { RichText } from "@/flavors/lens/components/ui/rich-text";
import { abbe, formName, pad2, platesOf } from "@/flavors/lens/lib/optics";
import { projectView } from "@/flavors/lens/lib/views";

import { projectStatusLabels } from "@/lib/data/labels";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectPage,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { safeHref } from "@/lib/safe-href";

export const generateStaticParams = projectStaticParams;

export async function generateMetadata({
  params,
}: PageProps<"/f/lens/projects/[slug]">): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

/** One plate under the glass: its readouts, its story and stack, and its neighbours. */
export default async function ProjectPage({
  params,
}: PageProps<"/f/lens/projects/[slug]">) {
  const { slug } = await params;
  const result = await loadProjectPage(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, index, previous: prev, next, projects } = result;
  const plates = platesOf(projects);
  const plate = plates[index];
  if (!plate) notFound();
  const of = plates.length;

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  return (
    <Page>
      <PageHeader
        plate={pad2(plate.n)}
        kicker={projectStatusLabels[project.status]}
        title={project.name}
        lede={project.tagline}
        meta={[
          { label: "Glass", value: plate.glass.name },
          {
            label: "Index, Abbe",
            value: (
              <span className="figure">
                {plate.glass.nd.toFixed(3)}, {abbe(plate.glass).toFixed(1)}
              </span>
            ),
          },
          {
            label: "Year",
            value: project.year !== null ? String(project.year) : "Undated",
          },
        ]}
        bench={
          <Bench
            route="project"
            className="size-full"
            plate={projectView(plate, of)}
          />
        }
      >
        {links.length > 0 ? (
          <div className="mt-10 flex flex-wrap gap-3">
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

      <Container className="mt-section grid gap-x-16 gap-y-14 lg:grid-cols-12">
        <section aria-labelledby="notes-heading" className="lg:col-span-7">
          <h2 id="notes-heading" className="micro">
            Notes on the plate
          </h2>
          {project.image ? (
            <figure className="sheet mt-6 overflow-hidden rounded-[14px] p-2">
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
          <RichText
            value={project.description}
            className="mt-6 text-lead leading-[1.5]"
          />
        </section>
        <section
          aria-labelledby="stack-heading"
          className="grid content-start gap-4 lg:col-span-4 lg:col-start-9"
        >
          <h2 id="stack-heading" className="micro">
            Elements · {project.stack.length} in the stack
          </h2>
          <ul className="grid border-t border-line">
            {project.stack.map((item, i) => (
              <li
                key={item}
                className="grid grid-cols-[2rem_minmax(0,1fr)] items-baseline border-b border-line py-3"
              >
                <span aria-hidden className="micro">
                  {pad2(i + 1)}
                </span>
                <span className="text-[1.0625rem]">{item}</span>
              </li>
            ))}
          </ul>
          <p className="micro">
            Cut as {/^[aeiou]/i.test(formName(plate.form)) ? "an" : "a"}{" "}
            {formName(plate.form).toLowerCase()}
          </p>
        </section>
      </Container>

      <Container
        as="nav"
        aria-label="Neighbouring plates"
        className="mt-section pb-section"
      >
        <div className="grid gap-6 border-t border-line pt-6 sm:grid-cols-3">
          {prev ? (
            <Link
              href={`/projects/${prev.slug}`}
              className="group grid min-h-11 content-start gap-1.5"
            >
              <span className="micro">Plate {pad2(index)}, previous</span>
              <span className="text-h3 font-light transition-colors duration-(--duration-ui) fine:group-hover:text-beam">
                {prev.name}
              </span>
            </Link>
          ) : (
            <span />
          )}
          <Link
            href="/projects"
            className="inline-flex min-h-11 items-center self-center micro text-ink sm:justify-self-center fine:hover:text-beam"
          >
            All {of} plates
          </Link>
          {next ? (
            <Link
              href={`/projects/${next.slug}`}
              className="group grid min-h-11 content-start gap-1.5 sm:text-right"
            >
              <span className="micro">Plate {pad2(index + 2)}, next</span>
              <span className="text-h3 font-light transition-colors duration-(--duration-ui) fine:group-hover:text-beam">
                {next.name}
              </span>
            </Link>
          ) : null}
        </div>
      </Container>
    </Page>
  );
}
