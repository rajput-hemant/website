import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TurnCaption } from "@/flavors/calibre/components/case/turn-caption";
import { Bezel } from "@/flavors/calibre/components/dial/bezel";
import { StatePip } from "@/flavors/calibre/components/jewels/state-pip";
import {
  Bridges,
  type BridgePart,
} from "@/flavors/calibre/components/loupe/bridges";
import { GearTrain } from "@/flavors/calibre/components/loupe/gear-train";
import { LoupeRing } from "@/flavors/calibre/components/loupe/loupe-ring";
import { Page } from "@/flavors/calibre/components/site/page";
import { SceneSlot } from "@/flavors/calibre/components/site/scene-slot";
import { buttonClass } from "@/flavors/calibre/components/ui/button";
import { RichText } from "@/flavors/calibre/components/ui/rich-text";
import { bridgeOf, sectionTitle } from "@/flavors/calibre/lib/bridges";
import {
  bezelPrints,
  calibre,
  jewels,
  jewelTags,
  roman,
  spell,
} from "@/flavors/calibre/lib/movement";
import { BRIDGES, encodeBoard } from "@/flavors/calibre/lib/scene/poses";
import { toPlainText } from "@portabletext/toolkit";

import { getProfile, getProjects, getSiteIdentity } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { pad2 } from "@/lib/pad2";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";
import { backTypes, forwardTypes } from "@/lib/showcase/view-transition";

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

/**
 * One jewel under the loupe. The case stays in view while the service
 * sheet scrolls beside it: the camera closes in on this project's jewel,
 * a loupe follows the mouse, and each section of the story sits under one
 * of the movement's bridges. Unscrew a bridge and it lifts off in the case
 * while its section reads. Then the complications as a going train, and
 * the jewels either side, a turn of the crown away.
 */
export default async function ProjectPage({ params }: Props) {
  const site = await getSiteIdentity();
  const { slug } = await params;
  const result = await loadProjectShowcase(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, index, previous: prev, next, sections } = result;
  const [profile, projects] = await Promise.all([getProfile(), getProjects()]);
  const n = index + 1;
  const of = projects.length;

  // One bridge per section; past the movement's three, sections share them
  // out in order. A section without a heading is titled by its first words.
  const parts: BridgePart[] = sections.map((section, i) => {
    const bridge = bridgeOf(i, sections.length);
    const sharing = sections.filter(
      (_, j) => bridgeOf(j, sections.length) === bridge
    ).length;
    return {
      id: section.id,
      label: `Bridge ${roman(bridge + 1)}${sharing > 1 ? ` · one of ${spell(sharing).toLowerCase()} under it` : ""}`,
      title: sectionTitle(section.heading, toPlainText(section.body)),
      derived: !section.heading?.trim(),
      body: <RichText value={section.body} className="text-lead" />,
    };
  });

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  return (
    <Page>
      <div className="mx-auto grid max-w-[96rem] gap-x-14 gap-y-12 px-gutter pt-[clamp(1.5rem,1rem+2vw,3rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0 lg:col-start-2 lg:row-start-1">
          <p className="spec">
            Calibre {calibre(site.initials)} ·{" "}
            <span className="numeral-italic text-[1.0625rem] normal-case">
              {roman(0)}
            </span>{" "}
            · Jewel {pad2(n)} of {of}
          </p>
          <h1
            id="jewel-title"
            className="mt-4 text-display [overflow-wrap:anywhere]"
          >
            {project.name}
          </h1>
          <p className="mt-5 max-w-[34ch] text-[clamp(1.25rem,1rem+0.7vw,1.5rem)] leading-[1.3] font-medium">
            {project.tagline}
          </p>
          <dl className="mt-8 grid grid-cols-3 gap-x-4 border-t border-line-strong pt-4">
            <div>
              <dt className="spec">Set</dt>
              <dd className="mt-1 font-medium">
                {project.year != null ? project.year : "Undated"}
              </dd>
            </div>
            <div>
              <dt className="spec">State</dt>
              <dd className="mt-1 font-medium">
                <StatePip status={project.status} />
              </dd>
            </div>
            <div>
              <dt className="spec">Sections</dt>
              <dd className="mt-1 font-medium">
                {parts.length} under {Math.min(BRIDGES, parts.length)}{" "}
                {Math.min(BRIDGES, parts.length) === 1 ? "bridge" : "bridges"}
              </dd>
            </div>
          </dl>
          {links.length > 0 ? (
            <div className="mt-8 flex flex-wrap gap-3">
              {links.map((link, i) => (
                <a
                  key={link.href}
                  href={safeHref(link.href)}
                  target="_blank"
                  rel={EXTERNAL_REL}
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
        </div>
        <figure
          data-print="hide"
          className="m-0 lg:sticky lg:top-24 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start"
        >
          <Bezel
            prints={bezelPrints(of, profile.location, site.initials)}
            className="mx-auto max-w-[min(36rem,calc(100svh-10rem))]"
          >
            <SceneSlot
              route="project"
              board={encodeBoard({ jewels: of, lit: n, open: 1, focus: true })}
              tags={jewelTags(jewels(orderProjectsForCatalog(projects)))}
            />
            <LoupeRing />
          </Bezel>
          <TurnCaption
            lead={`Jewel ${pad2(n)} under the loupe`}
            loupe
            className="mt-4"
          />
        </figure>
        <div className="min-w-0 lg:col-start-2 lg:row-start-2">
          {project.image ? (
            <div className="engraving mt-12 rounded-[3px] p-3">
              <Image
                src={project.image.url}
                alt={project.image.alt}
                width={project.image.width}
                height={project.image.height}
                placeholder={project.image.blurDataUrl ? "blur" : "empty"}
                {...(project.image.blurDataUrl !== undefined && {
                  blurDataURL: project.image.blurDataUrl,
                })}
                sizes="(min-width: 64rem) 45vw, 100vw"
                className="h-auto w-full"
              />
            </div>
          ) : null}

          <section aria-labelledby="sheet-heading" className="mt-14 print:mt-4">
            <h2 id="sheet-heading" className="text-h3 print:mb-4">
              The service <em>sheet</em>
            </h2>
            <p data-print="hide" className="mt-2 mb-6 max-w-[44ch] text-soft">
              Each part of the story sits under a bridge. Unscrew one and it
              lifts off the movement beside you.
            </p>
            <Bridges parts={parts} jewels={of} lit={n} />
          </section>

          <section aria-labelledby="stack-heading" className="mt-14">
            <h2 id="stack-heading" className="text-h3">
              Complications{" "}
              <span className="numeral-italic text-soft">
                {project.stack.length}
              </span>
            </h2>
            <p className="mt-2 mb-4 text-soft">The stack, as a going train.</p>
            <GearTrain stack={project.stack} />
          </section>
        </div>
      </div>

      <nav
        aria-label="Neighbouring jewels"
        className="mx-auto mt-section max-w-[96rem] px-gutter"
      >
        <div className="crown-nav grid items-center gap-4 border-t border-line-strong pt-6 sm:grid-cols-[1fr_auto_1fr]">
          {prev ? (
            <Link
              href={`/projects/${prev.slug}`}
              transitionTypes={backTypes()}
              className="group grid min-h-11 content-start gap-1"
            >
              <span className="spec">↺ Jewel {pad2(n - 1)}</span>
              <span className="font-display text-h3 fine:group-hover:text-steel">
                {prev.name}
              </span>
            </Link>
          ) : (
            <span className="max-sm:hidden" />
          )}
          <Link
            href="/projects"
            transitionTypes={backTypes()}
            className="group grid min-h-11 justify-items-center gap-2 sm:px-6"
          >
            <span aria-hidden className="crown-mark" />
            <span className="spec text-steel fine:group-hover:text-ink">
              The register
            </span>
          </Link>
          {next ? (
            <Link
              href={`/projects/${next.slug}`}
              transitionTypes={forwardTypes()}
              className="group grid min-h-11 content-start gap-1 sm:text-right"
            >
              <span className="spec">Jewel {pad2(n + 1)} ↻</span>
              <span className="font-display text-h3 fine:group-hover:text-steel">
                {next.name}
              </span>
            </Link>
          ) : null}
        </div>
      </nav>
    </Page>
  );
}
