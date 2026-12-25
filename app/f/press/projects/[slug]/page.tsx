import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Separations } from "@/flavors/press/components/projects/separations";
import { StatusStamp } from "@/flavors/press/components/projects/status-stamp";
import { InnerSheet } from "@/flavors/press/components/sheet/inner-sheet";
import { SheetHead } from "@/flavors/press/components/sheet/sheet-head";
import { Page } from "@/flavors/press/components/site/page";
import { proofPatches, separations } from "@/flavors/press/lib/separations";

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
  // The site card gives way to the project's own (opengraph-image.tsx here).
  const { openGraph, ...rest } = await projectMetadata((await params).slug);
  if (!openGraph) return rest;
  const { images: _siteCard, ...card } = openGraph;
  return { ...rest, openGraph: card };
}

/**
 * One signature pulled for proofing: its separations on one proof you
 * operate (plates, stamp, loupe), and the neighbouring signatures at the
 * sheet's edges. Numbered in the owner's order, like the index.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectShowcase(slug);
  if (!result) notFound();
  const { project, projects, index, sections, previous: prev, next } = result;
  const sig = index + 1;
  const notes = separations(sections, project.stack);

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  return (
    <Page>
      <InnerSheet
        route="project"
        sheet={2}
        caption="Fig. 2  The press prints this signature."
        head={
          <SheetHead
            sheet={2}
            job={`Sig. ${pad2(sig)} of ${pad2(projects.length)} / Separations`}
            title={project.name}
            lede={project.tagline}
            facts={[
              {
                label: "First printed",
                value: project.year != null ? String(project.year) : "-",
              },
              {
                label: "Stamp",
                value: <StatusStamp status={project.status} />,
              },
              { label: "Inks", value: project.stack.length },
            ]}
          >
            {links.length > 0 ? (
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-1 lg:ml-[33%]">
                {links.map((link) => (
                  <li key={link.href}>
                    <a
                      href={safeHref(link.href)}
                      target="_blank"
                      rel={EXTERNAL_REL}
                      data-print-url
                      className="inline-flex min-h-11 items-center gap-1.5 text-lead font-bold underline decoration-pink decoration-2 underline-offset-[0.25em] fine:hover:decoration-blue"
                    >
                      {link.label} <span aria-hidden>↗</span>
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </SheetHead>
        }
      >
        <div className="relative mt-[clamp(2rem,1rem+3vw,4rem)]">
          <Separations
            project={project}
            sig={sig}
            notes={notes}
            patches={proofPatches(project, notes.length)}
          />
        </div>

        {/* The neighbouring signatures, peeking from the sheet's edges. */}
        <nav
          data-print="hide"
          aria-label="Other signatures"
          className="mt-12 grid gap-px bg-rule sm:grid-cols-[1fr_auto_1fr]"
        >
          {prev ? (
            <Link
              href={`/projects/${prev.slug}`}
              transitionTypes={backTypes()}
              data-cursor="Previous signature"
              className="neighbour group"
            >
              <span className="slug">← Sig. {pad2(sig - 1)}</span>
              <span className="neighbour-name">{prev.name}</span>
            </Link>
          ) : (
            <span className="bg-paper max-sm:hidden" />
          )}
          <Link
            href="/projects"
            transitionTypes={backTypes()}
            className="flex min-h-14 items-center justify-center bg-paper px-6 font-bold underline decoration-pink decoration-2 underline-offset-[0.3em]"
          >
            The imposed sheet
          </Link>
          {next ? (
            <Link
              href={`/projects/${next.slug}`}
              transitionTypes={forwardTypes()}
              data-cursor="Next signature"
              className="neighbour group sm:text-right"
            >
              <span className="slug">Sig. {pad2(sig + 1)} →</span>
              <span className="neighbour-name">{next.name}</span>
            </Link>
          ) : (
            <span className="bg-paper max-sm:hidden" />
          )}
        </nav>
      </InnerSheet>
    </Page>
  );
}
