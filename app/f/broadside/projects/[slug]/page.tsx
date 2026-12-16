import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Page } from "@/flavors/broadside/components/site/page";
import { SceneSlot } from "@/flavors/broadside/components/site/scene-slot";
import { buttonClass } from "@/flavors/broadside/components/ui/button";
import { Container } from "@/flavors/broadside/components/ui/container";
import { PageHeader } from "@/flavors/broadside/components/ui/page-header";
import { RichText } from "@/flavors/broadside/components/ui/rich-text";
import { SectionHead } from "@/flavors/broadside/components/ui/section-head";
import { SiblingLink } from "@/flavors/broadside/components/work/sibling-link";
import { coverPlate, pad2, platesOf } from "@/flavors/broadside/lib/plates";

import { getProfile } from "@/lib/data";
import { projectStatusLabels } from "@/lib/data/labels";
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

/**
 * One project as a case study: its sheet beside the title, a rail of facts that
 * stays with you down the brief, the stack set as an index, and the next project
 * as the foot of the page.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectPage(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index, previous, next } = result;
  const profile = await getProfile();
  const n = pad2(index + 1);
  const plates = platesOf(coverPlate(profile.name, profile.location), projects);

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const sections = [
    { href: "#brief-heading", label: "The brief" },
    ...(project.stack.length > 0
      ? [{ href: "#stack-heading", label: "The stack" }]
      : []),
    { href: "#more-projects", label: "Next project" },
  ];
  const tools = `${project.stack.length} ${project.stack.length === 1 ? "tool" : "tools"}`;

  return (
    <Page>
      <PageHeader
        n={n}
        kicker={`Project ${n} of ${pad2(projects.length)}`}
        title={project.name}
        lede={project.tagline}
        meta={[
          { label: "Year", value: project.year ?? "Undated" },
          { label: "State", value: projectStatusLabels[project.status] },
          { label: "Stack", value: tools },
        ]}
        side={
          <SceneSlot
            route="project"
            lit={project.slug}
            plates={plates}
            className="mx-auto aspect-[4/5] w-full max-w-[34rem] lg:h-[min(42rem,calc(100svh-9rem))] lg:max-w-none"
          />
        }
      >
        {links.length > 0 ? (
          <div className="mt-8 flex flex-wrap gap-3">
            {links.map((link, i) => (
              <a
                key={link.href}
                href={safeHref(link.href)}
                target="_blank"
                rel="noopener noreferrer"
                data-magnetic
                data-cursor="Visit"
                className={buttonClass({
                  variant: i === 0 ? "signal" : "outline",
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
        <nav
          aria-labelledby="rail-heading"
          className="lg:sticky lg:top-24 lg:col-span-3 lg:self-start"
        >
          <h2 id="rail-heading" className="border-t-2 border-ink pt-4 meta">
            On this sheet
          </h2>
          <ol className="mt-3">
            {sections.map((section, i) => (
              <li key={section.href}>
                <a
                  href={section.href}
                  className="group flex min-h-11 items-baseline gap-4 border-b border-line py-2.5 text-lead font-semibold transition-colors duration-(--duration-ui) fine:hover:text-signal-ink"
                >
                  <span aria-hidden className="w-6 meta">
                    {pad2(i + 1)}
                  </span>
                  {section.label}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <div className="min-w-0 lg:col-span-8 lg:col-start-5">
          {project.image ? (
            <figure className="m-0 mb-12">
              <Image
                src={project.image.url}
                alt={project.image.alt}
                width={project.image.width}
                height={project.image.height}
                placeholder={project.image.blurDataUrl ? "blur" : "empty"}
                {...(project.image.blurDataUrl !== undefined && {
                  blurDataURL: project.image.blurDataUrl,
                })}
                sizes="(min-width: 64rem) 66vw, 100vw"
                className="h-auto w-full"
              />
              <figcaption className="mt-3 meta">
                {project.name}, {project.year ?? "undated"}
              </figcaption>
            </figure>
          ) : null}
          <section aria-labelledby="brief-heading">
            <h2 id="brief-heading" className="scroll-mt-24 meta">
              The brief
            </h2>
            <RichText
              value={project.description}
              className="mt-5 max-w-[34ch] text-[clamp(1.375rem,1rem+1.2vw,2.125rem)] leading-[1.22] font-medium tracking-[-0.015em] [&_p+p]:mt-6"
            />
          </section>
        </div>
      </Container>

      {project.stack.length > 0 ? (
        <Container
          as="section"
          aria-labelledby="stack-heading"
          className="mt-section"
        >
          <SectionHead
            id="stack-heading"
            n="Built with"
            title="The stack"
            aside={tools}
          />
          <ol className="grid sm:grid-cols-2">
            {project.stack.map((item, i) => (
              <li
                key={item}
                className="flex items-baseline gap-5 border-b border-line-strong py-4 sm:odd:pr-8 sm:even:border-l sm:even:pl-8"
              >
                <span aria-hidden className="w-6 shrink-0 meta">
                  {pad2(i + 1)}
                </span>
                <span className="font-display text-h3 leading-none font-extrabold tracking-[-0.03em]">
                  {item}
                </span>
              </li>
            ))}
          </ol>
        </Container>
      ) : null}

      <Container
        as="nav"
        id="more-projects"
        aria-label="More projects"
        className="mt-section scroll-mt-20"
      >
        <div className="grid gap-px border-y-2 border-ink sm:grid-cols-2">
          <SiblingLink
            direction="previous"
            href={previous ? `/projects/${previous.slug}` : "/projects"}
            kicker={previous ? `Project ${pad2(index)}` : "The index"}
            title={previous ? previous.name : "All projects"}
          />
          <SiblingLink
            direction="next"
            href={next ? `/projects/${next.slug}` : "/projects"}
            kicker={next ? `Project ${pad2(index + 2)}` : "The index"}
            title={next ? next.name : "All projects"}
          />
        </div>
      </Container>
    </Page>
  );
}
