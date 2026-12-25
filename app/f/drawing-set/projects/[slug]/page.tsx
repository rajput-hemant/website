import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Elevation,
  elevationLabel,
} from "@/flavors/drawing-set/components/projects/elevation";
import {
  archetypeReason,
  elevationOf,
  VIEW_H,
  VIEW_W,
} from "@/flavors/drawing-set/components/projects/elevation-model";
import {
  drawingNumber,
  dwgLabel,
  sheetOf,
} from "@/flavors/drawing-set/components/projects/sheet";
import { StatusStamp } from "@/flavors/drawing-set/components/projects/status-stamp";
import { PanZoomView } from "@/flavors/drawing-set/components/sheet-set/pan-zoom-view";
import { RedlineLayer } from "@/flavors/drawing-set/components/sheet-set/redline-layer";
import {
  Redline,
  SheetSet,
  Viewport,
  type SetSheet,
} from "@/flavors/drawing-set/components/sheet-set/sheet-set";
import { SheetHead } from "@/flavors/drawing-set/components/sheet/sheet-head";
import { Page } from "@/flavors/drawing-set/components/site";
import { InspectView } from "@/flavors/drawing-set/components/site/inspect-view";
import { StackPoster } from "@/flavors/drawing-set/components/site/scene-posters";
import {
  Container,
  ExternalLink,
  RichText,
  Schedule,
} from "@/flavors/drawing-set/components/ui";

import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import type { Project, ProjectSection } from "@/lib/data/types";
import { pad2 } from "@/lib/pad2";
import { transitionName } from "@/lib/showcase/view-transition";
import { SharedTransition } from "@/components/semantic/showcase/view-transition";

type ProjectPageProps = { params: Promise<{ slug: string }> };

const pad = (n: number) => String(n).padStart(3, "0");

/**
 * Every project is prerendered; one published after the build renders on its
 * first request once the `project` tag is expired, then stays cached.
 */
export const dynamicParams = true;

export async function generateStaticParams() {
  return projectStaticParams();
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  return projectMetadata(slug);
}

const noteLabel =
  "font-mono text-mono-xs tracking-[0.08em] text-ink-faint uppercase";

/** One general note: its number in the gutter, an optional heading, the text. */
function GeneralNote({ note, n }: { note: ProjectSection; n: number }) {
  return (
    <div
      id={n > 1 ? note.id : undefined}
      className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3"
    >
      <span className="pt-1.5 font-mono text-mono-xs text-accent tabular-nums">
        N.{n}
      </span>
      <div>
        {note.heading ? (
          <h3 className="mb-2 font-mono text-mono-xs tracking-[0.08em] text-ink-soft uppercase">
            {note.heading}
          </h3>
        ) : null}
        <RichText
          value={note.body}
          className={
            n === 1
              ? "max-w-[46ch] [&_p]:text-[1.125rem] [&_p]:leading-snug"
              : "max-w-[46ch]"
          }
        />
      </div>
    </div>
  );
}

/**
 * A-101: the general arrangement. VP-1 on the photo or the generated
 * elevation, with the redline layer marking each band of the drawing with its
 * stack item, and the general notes beside it: the summary as N.1 and, when
 * the write-up is short (under three sections), the rest as N.2 on, so no
 * sheet of the set is a near-blank page.
 */
function GeneralArrangement({
  project,
  notes,
}: {
  project: Project;
  notes: ProjectSection[];
}) {
  const elevation = project.image ? null : elevationOf(project);
  const reason = project.image ? null : archetypeReason(project);
  return (
    <div className="grid gap-x-10 gap-y-10 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <Viewport
          n={1}
          scale={project.image ? "1:1" : "NTS"}
          caption={project.image ? project.image.alt : elevationLabel(project)}
        >
          <SharedTransition
            name={transitionName("sheet", project.slug)}
            share="sheet-morph"
          >
            <div
              data-redline-target
              className="elevation-box relative aspect-[16/10]"
            >
              <PanZoomView
                label="View A"
                model={
                  project.image
                    ? {
                        width: project.image.width,
                        height: project.image.height,
                        fit: "cover",
                        unit: "px",
                      }
                    : {
                        width: VIEW_W,
                        height: VIEW_H,
                        fit: "contain",
                        inset: 0.04,
                        unit: "units",
                      }
                }
              >
                {elevation ? (
                  <>
                    <Elevation project={project} className="size-full p-[4%]" />
                    <RedlineLayer
                      anchors={elevation.anchors}
                      labels={project.stack}
                    />
                  </>
                ) : project.image ? (
                  <Image
                    src={project.image.url}
                    alt={project.image.alt}
                    width={project.image.width}
                    height={project.image.height}
                    sizes="(min-width: 64rem) 60vw, 100vw"
                    draggable={false}
                    className="size-full object-cover"
                  />
                ) : null}
              </PanZoomView>
            </div>
          </SharedTransition>
        </Viewport>
      </div>
      <div className="grid content-start gap-6 lg:col-span-4">
        <p className={noteLabel}>General notes</p>
        {notes.map((note, i) => (
          <GeneralNote key={note.id} note={note} n={i + 1} />
        ))}
        {elevation ? (
          <Redline n={1}>
            Drawn as a {elevation.label.toLowerCase()}
            {reason ? ` because ${reason}` : ""}. Each band of the drawing is
            marked on it with the stack item it stands for.
          </Redline>
        ) : null}
      </div>
    </div>
  );
}

/** A-201: the approach, the rest of the write-up as numbered general notes. */
function NotesSheet({ notes }: { notes: ProjectSection[] }) {
  return (
    <ol className="grid gap-x-12 gap-y-10 md:grid-cols-2">
      {notes.map((note, i) => (
        <li
          key={note.id}
          id={note.id}
          className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 border-t border-line pt-5"
        >
          <span className="pt-1 font-mono text-mono-xs text-accent tabular-nums">
            N.{i + 2}
          </span>
          <div>
            {note.heading ? (
              <h3 className="mb-3 font-display text-[1.375rem] leading-none font-[540] uppercase [font-stretch:66%]">
                {note.heading}
              </h3>
            ) : null}
            <RichText value={note.body} className="max-w-[60ch]" />
          </div>
        </li>
      ))}
    </ol>
  );
}

/** A-301: the stack as an exploded axonometric beside its schedule. */
function StackSheet({ project }: { project: Project }) {
  return (
    <div data-scene-section className="grid gap-x-10 gap-y-10 lg:grid-cols-12">
      {/* The axonometric is a live view; on paper the schedule beside it
          carries the stack. */}
      <Viewport
        n={2}
        scale="NTS"
        caption="Stack, exploded axonometric"
        className="lg:col-span-7 print:hidden"
      >
        <div className="relative aspect-[4/3]">
          <InspectView
            id="stack"
            className="absolute inset-0 bg-sheet-deep"
            data={{ "data-count": project.stack.length }}
            poster={<StackPoster count={project.stack.length} />}
          />
        </div>
      </Viewport>
      <div className="lg:col-span-5">
        <Schedule
          caption="Stack"
          columns={[
            { key: "mark", label: "Mark", className: "w-20" },
            { key: "item", label: "Stack" },
          ]}
          rows={project.stack.map((name, i) => ({
            mark: `S-${pad2(i + 1)}`,
            item: name,
          }))}
          rowItem={(_, i) => `stack:${i}`}
        />
        <div className="mt-6">
          <Redline n={2}>
            Slab S-01 sits at the bottom of the view; point at a row to lift its
            slab.
          </Redline>
        </div>
      </div>
    </div>
  );
}

/** A project as a set of drawing sheets (SHOWCASE 6.1), with its title block last. */
export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  // Register order (getProjects), so the drawing number matches /projects.
  const page = await loadProjectShowcase(slug);
  if (!page) notFound();
  const { project, projects, sections, previous, next } = page;
  // A short write-up stays on A-101; three sections or more earn A-201.
  const folded = sections.length < 3;
  const [summary, ...rest] = sections;
  const number = drawingNumber(projects, project.slug);
  const dwg = dwgLabel(number);
  const links = [
    { label: "Source", href: project.github },
    { label: "Live", href: project.live },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const sheets: SetSheet[] = [
    {
      code: "A-101",
      title: "Summary",
      body: (
        <GeneralArrangement
          project={project}
          notes={folded ? sections : summary ? [summary] : []}
        />
      ),
    },
  ];
  if (!folded) {
    sheets.push({
      code: "A-201",
      title: "Approach",
      body: <NotesSheet notes={rest} />,
    });
  }
  if (project.stack.length > 0) {
    sheets.push({
      code: "A-301",
      title: "Stack",
      body: <StackSheet project={project} />,
    });
  }

  const cell =
    "flex min-h-11 items-center gap-2 border-line-strong px-3 text-ink-soft fine:hover:text-accent";

  return (
    <Page>
      <Container className="pb-12">
        <SheetHead
          sheet={sheetOf("/projects")}
          kind={`${dwg} · ${sheets.length} sheets`}
          title={project.name}
          note={project.tagline}
          facts={[
            {
              label: "Year",
              value: project.year != null ? String(project.year) : "-",
            },
            { label: "Status", value: <StatusStamp status={project.status} /> },
          ]}
        />

        <SheetSet
          sheets={sheets}
          label={project.name}
          drawing={dwg}
          className="mt-14"
        />

        <div className="mt-16 grid border border-line-strong lg:grid-cols-[minmax(0,1fr)_auto]">
          <section
            aria-labelledby="issued-to"
            className="grid gap-4 border-b border-line-strong p-5 lg:border-b-0"
          >
            <h2 id="issued-to" className={noteLabel}>
              Issued to
            </h2>
            {links.length > 0 ? (
              <ul className="flex flex-wrap gap-4">
                {links.map((link) => (
                  <li key={link.href}>
                    <ExternalLink href={link.href} className="issue-stamp">
                      <span className="font-mono text-[0.625rem] tracking-[0.12em]">
                        {dwg}
                      </span>
                      <span className="font-display text-[1.75rem] leading-none font-[540] uppercase [font-stretch:66%]">
                        {link.label}
                      </span>
                    </ExternalLink>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-ink-soft">Not issued anywhere public.</p>
            )}
          </section>
          <nav
            aria-label="Drawings either side"
            className="grid font-mono text-mono-xs tracking-[0.07em] uppercase sm:grid-cols-[auto_auto_auto_auto] lg:border-l lg:border-line-strong"
          >
            <p className="grid content-center gap-0.5 border-b border-line-strong px-3 py-2 sm:border-r sm:border-b-0">
              <span className="text-ink-faint">Drawing</span>
              <span className="text-ink tabular-nums">
                {pad(number)} / {pad(projects.length)}
              </span>
            </p>
            <Link
              href="/projects"
              className={`${cell} border-b sm:border-r sm:border-b-0`}
            >
              Register
            </Link>
            {previous ? (
              <Link
                href={`/projects/${previous.slug}`}
                rel="prev"
                className={`${cell} border-b sm:border-r sm:border-b-0`}
              >
                <span aria-hidden>←</span>
                {dwgLabel(number - 1)}
                <span className="sr-only">, {previous.name}</span>
              </Link>
            ) : null}
            {next ? (
              <Link href={`/projects/${next.slug}`} rel="next" className={cell}>
                {dwgLabel(number + 1)}
                <span className="sr-only">, {next.name}</span>
                <span aria-hidden>→</span>
              </Link>
            ) : null}
          </nav>
        </div>
      </Container>
    </Page>
  );
}
