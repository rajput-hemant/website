import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusStamp } from "@/flavors/press/components/projects/status-stamp";
import {
  PinsPoster,
  PlatesPoster,
} from "@/flavors/press/components/scene/view-posters";
import { ViewSlot } from "@/flavors/press/components/scene/view-slot";
import { Page } from "@/flavors/press/components/site/page";
import { buttonClass } from "@/flavors/press/components/ui/button";
import { Container } from "@/flavors/press/components/ui/container";
import { PageHeader } from "@/flavors/press/components/ui/page-header";
import { RichText } from "@/flavors/press/components/ui/rich-text";
import { separate, type Ink } from "@/flavors/press/lib/proof";
import { ITEM, VIEW } from "@/flavors/press/lib/scene/views";
import { cn } from "@/flavors/press/lib/utils";

import {
  loadProjectPage,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { pad2 } from "@/lib/pad2";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";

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

function Plate({
  name,
  swatch,
  items,
  plate,
}: {
  name: string;
  swatch: string;
  items: string[];
  /** The plate the press view pulls forward while this list is pointed at. */
  plate: Ink;
}) {
  return (
    <div
      data-scene-item={`${ITEM.plate}:${plate}`}
      className="border-t border-rule pt-3"
    >
      <h3 className="flex items-center gap-2.5 text-sm font-bold tracking-normal">
        <i aria-hidden className={cn("size-3.5", swatch)} />
        {name}
      </h3>
      {items.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {items.map((item) => (
            <li key={item} className="text-lead font-semibold">
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-ink-soft">Nothing on this plate.</p>
      )}
    </div>
  );
}

/** One signature, proofed plate by plate: its story, then the stack split into separations. */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  // The owner's order, the one the index and the home page number by.
  const result = await loadProjectPage(slug);
  if (!result) notFound();
  const { project, index, previous: prev, next } = result;

  const plates = separate(project.stack);
  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  return (
    <Page>
      <PageHeader
        sheet={2}
        kicker={`Sig. ${pad2(index + 1)} / Progressive proof`}
        title={project.name}
        lede={project.tagline}
        meta={[
          {
            label: "First printed",
            value: project.year != null ? String(project.year) : "-",
          },
          { label: "Stamp", value: <StatusStamp status={project.status} /> },
          { label: "Plates", value: `${project.stack.length} inks` },
        ]}
        scene="project"
      >
        {links.length > 0 ? (
          <div className="mt-8 flex flex-wrap gap-3">
            {links.map((link, i) => (
              <a
                key={link.href}
                href={safeHref(link.href)}
                target="_blank"
                rel={EXTERNAL_REL}
                data-magnetic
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

      <Container className="mt-section grid gap-x-6 gap-y-14 lg:grid-cols-12">
        <section aria-labelledby="about-heading" className="lg:col-span-7">
          <h2 id="about-heading" className="slug">
            The job
          </h2>
          {project.image ? (
            <div className="relative mt-6">
              {/* Two register pins hold the image; clicking it seats them. */}
              <ViewSlot
                id={VIEW.pins}
                className="absolute inset-x-0 -top-5 z-10 h-8"
                poster={<PinsPoster />}
              />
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
                className="crop-marks h-auto w-full"
              />
            </div>
          ) : null}
          <RichText value={project.description} className="mt-6 text-lead" />
        </section>
        <section
          aria-labelledby="plates-heading"
          data-scene-section
          className="grid content-start gap-5 lg:col-span-4 lg:col-start-9"
        >
          <h2 id="plates-heading" className="slug">
            Separations &nbsp;/&nbsp; {project.stack.length} inks
          </h2>
          {/* The plates apart until the section is read, then in register. */}
          <ViewSlot
            id={VIEW.plates}
            className="h-40 w-full"
            poster={<PlatesPoster />}
          />
          <Plate
            name="P1 Interface"
            swatch="bg-pink"
            items={plates.p1}
            plate="p1"
          />
          <Plate
            name="P2 Systems"
            swatch="bg-blue"
            items={plates.p2}
            plate="p2"
          />
          {plates.both.length > 0 ? (
            <Plate
              name="P1 + P2 Both sides"
              swatch="overprint"
              items={plates.both}
              plate="both"
            />
          ) : null}
        </section>
      </Container>

      <Container as="nav" aria-label="Other signatures" className="mt-section">
        <div className="grid gap-4 border-t-2 border-ink pt-5 sm:grid-cols-3">
          {prev ? (
            <Link
              href={`/projects/${prev.slug}`}
              className="group grid min-h-11 content-start gap-1"
            >
              <span className="slug">← Sig. {pad2(index)}</span>
              <span className="text-lead font-extrabold fine:group-hover:underline fine:group-hover:decoration-pink">
                {prev.name}
              </span>
            </Link>
          ) : (
            <span className="max-sm:hidden" />
          )}
          <Link
            href="/projects"
            className="inline-flex min-h-11 items-center self-center font-bold underline decoration-pink decoration-2 underline-offset-[0.3em] sm:justify-self-center"
          >
            All signatures
          </Link>
          {next ? (
            <Link
              href={`/projects/${next.slug}`}
              className="group grid min-h-11 content-start gap-1 sm:text-right"
            >
              <span className="slug">Sig. {pad2(index + 2)} →</span>
              <span className="text-lead font-extrabold fine:group-hover:underline fine:group-hover:decoration-pink">
                {next.name}
              </span>
            </Link>
          ) : null}
        </div>
      </Container>
    </Page>
  );
}
