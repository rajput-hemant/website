import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventGlyph } from "@/flavors/fiducial/components/chamber/event-glyph";
import { ReconReader } from "@/flavors/fiducial/components/reconstruction/recon-reader";
import { ReconSvg } from "@/flavors/fiducial/components/reconstruction/recon-svg";
import { Page } from "@/flavors/fiducial/components/site/page";
import { PlainImage } from "@/flavors/fiducial/components/site/plain-image";
import { buttonClass } from "@/flavors/fiducial/components/ui/button";
import { RichText } from "@/flavors/fiducial/components/ui/rich-text";
import { cdnSrcSet } from "@/flavors/fiducial/lib/cdn-image";
import { STATUS_NAME, topology } from "@/flavors/fiducial/lib/chamber/events";
import {
  encodeBoard,
  figureOf,
  filmNumbers,
} from "@/flavors/fiducial/lib/chamber/model";
import {
  readoutOfTrack,
  readoutsFor,
} from "@/flavors/fiducial/lib/chamber/readouts";
import {
  CAMERA_REACH,
  reconstruct,
  VIEWS,
} from "@/flavors/fiducial/lib/chamber/reconstruction";
import { collection, projectHref } from "@/flavors/fiducial/lib/collection";

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import type { ProjectSection } from "@/lib/data/types";
import { safeHref } from "@/lib/safe-href";
import {
  backTypes,
  forwardTypes,
  transitionName,
} from "@/lib/showcase/view-transition";
import { SharedTransition } from "@/components/semantic/showcase/view-transition";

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

function Story({ sections }: { sections: readonly ProjectSection[] }) {
  return sections.map((s) => (
    <div key={s.id} id={s.id} className="fd-readout-text">
      {s.heading ? <h4 className="fd-readout-sub">{s.heading}</h4> : null}
      <RichText value={s.body} className="text-lead" />
    </div>
  ));
}

const READING: Record<string, string> = {
  fast: "Active work runs fast: long, stiff tracks that leave the picture.",
  stopping: "Work in progress has one track that stops short in a dense blob.",
  steady: "Maintained work curves broadly and carries on.",
  spent: "Archived work winds down into tight spirals.",
};

/**
 * One event, reconstructed on the measuring table. The scanning sheet
 * heads it; the picture of the event alone is pinned while the reader goes
 * down the sheet track by track, each track a part of the story with its
 * measurements, the tools it carries and, for a featured project, a V for
 * what came out of it.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const page = await loadProjectShowcase(slug, orderProjectsForCatalog);
  if (!page) notFound();
  const { project, projects, index, previous, next, sections, figures } = page;
  const c = collection(projects);
  const event = c.events[index];
  if (!event) notFound();
  const { roll, picture } = filmNumbers(c.sources);
  const recon = reconstruct(event);
  const prongs = recon.tracks.filter((t) => t.kind === "prong");
  const legs = recon.tracks.filter((t) => t.kind === "vee");
  const links = [
    { label: "See it live", href: project.live },
    { label: "Source", href: project.github },
  ];
  const published = links.filter(
    (link): link is { label: string; href: string } => !!link.href
  );
  const readouts = readoutsFor({
    sections: sections.length,
    prongs: prongs.map((t) => t.label),
    legs: legs.map((t) => t.label),
    tools: project.stack.length,
  });
  const readoutOf = readoutOfTrack(readouts);
  const status = STATUS_NAME[event.status] ?? event.status;
  const reader = readouts.map((r) => ({
    id: r.id,
    label: r.label,
    name:
      r.kind === "story"
        ? `track ${r.label}`
        : r.kind === "tools"
          ? "the tools"
          : r.kind === "beam"
            ? "the beam"
            : "the V",
  }));
  const left = VIEWS[0];
  const right = VIEWS[1];
  const route = `/projects/${project.slug}`;
  const tools = project.stack.length;
  const legend = (
    <>
      <span className="fd-recon-legend">How this picture is drawn.</span> It is
      not a measurement: it is drawn from this page&rsquo;s own facts. {tools}{" "}
      {tools === 1 ? "tool" : "tools"} named, so {prongs.length} prongs (one
      pair for every three); the curl is the status ({status.toLowerCase()})
      {event.vee ? "; a V because it is featured" : ""}. The numbers index the
      parts below.
    </>
  );

  return (
    <Page>
      <header className="fd-sheet-head">
        <div className="fd-sheet-form">
          <p className="fd-sheet-caption">
            <span>Scanning sheet</span>
            <span aria-hidden>
              Roll {roll} · Frame {picture}
            </span>
          </p>
          <dl className="fd-sheet-fields">
            <div>
              <dt>Event</dt>
              <dd>
                {figureOf(index)} / {figureOf(c.events.length - 1)}
              </dd>
            </div>
            <div>
              <dt>Topology</dt>
              <dd>{topology(event)}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{STATUS_NAME[event.status] ?? event.status}</dd>
            </div>
            <div>
              <dt>Made</dt>
              <dd>{event.year ?? "Undated"}</dd>
            </div>
          </dl>
          <div className="fd-sheet-title">
            {/* The sketch and name a reticle on Home carried here. */}
            <SharedTransition
              name={transitionName("fd-event-glyph", event.slug)}
              share="fd-carry"
            >
              <EventGlyph event={event} className="fd-sheet-glyph" />
            </SharedTransition>
            <SharedTransition
              name={transitionName("fd-event-name", event.slug)}
              share="fd-carry"
            >
              <h1 data-sheet-title tabIndex={-1} className="fd-sheet-name">
                {project.name}
              </h1>
            </SharedTransition>
          </div>
          <div className="fd-sheet-foot">
            <p className="fd-sheet-tagline">{project.tagline}</p>
            {published.length > 0 ? (
              <p className="fd-sheet-links">
                {published.map((link, i) => (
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
              </p>
            ) : null}
          </div>
        </div>
      </header>

      <div data-fd-recon="" className="fd-recon">
        <figure className="fd-recon-figure">
          <ReconReader
            sections={reader}
            board={encodeBoard(c.sources, index, "recon")}
            readoutOf={readoutOf}
            route={route}
            carry={transitionName("fd-event-tracks", event.slug)}
            geometry={{
              width: recon.width,
              height: recon.height,
              fit: recon.fit,
              reach: CAMERA_REACH,
              beam: recon.beam,
              marks: recon.marks,
              tracks: recon.tracks.map((t) => ({
                id: t.id,
                label: t.label,
                points: t.points,
              })),
            }}
            stereo={
              left && right ? (
                <div className="fd-anaglyph">
                  <ReconSvg
                    recon={recon}
                    view={recon.stereo["1"]}
                    id="recon-left"
                    cx={left.cx}
                    readoutOf={readoutOf}
                    className="fd-anaglyph-left"
                  />
                  <ReconSvg
                    recon={recon}
                    view={recon.stereo["3"]}
                    id="recon-right"
                    cx={right.cx}
                    readoutOf={readoutOf}
                    className="fd-anaglyph-right"
                  />
                  <span aria-hidden className="fd-anaglyph-note label">
                    {left.name} red, {right.name} cyan: look through red and
                    cyan glasses
                  </span>
                </div>
              ) : null
            }
          >
            <ReconSvg
              recon={recon}
              view={recon.centre}
              id="recon"
              cx={0}
              readoutOf={readoutOf}
              live
            />
          </ReconReader>
          <figcaption className="fd-recon-caption">
            {legend} Drag across it, or turn the camera, to see it in depth.
          </figcaption>
        </figure>

        <div className="fd-readouts">
          <h2 className="sr-only">The tracks, read</h2>
          <p className="fd-readouts-legend lg:hidden">{legend}</p>
          {project.image ? (
            <PlainImage
              src={project.image.url}
              {...cdnSrcSet(project.image.url)}
              sizes="(min-width: 64rem) 40vw, 100vw"
              alt={project.image.alt}
              width={project.image.width}
              height={project.image.height}
              loading="lazy"
              decoding="async"
              className="fd-readout-print"
              style={
                project.image.blurDataUrl
                  ? {
                      backgroundImage: `url(${project.image.blurDataUrl})`,
                      backgroundSize: "cover",
                    }
                  : undefined
              }
            />
          ) : null}
          {readouts.map((r) => {
            if (r.kind === "story") {
              const story = r.sections.flatMap((k) => sections[k] ?? []);
              const first = story[0];
              return (
                <section
                  key={r.id}
                  id={r.id}
                  aria-labelledby={`${r.id}-heading`}
                  className="fd-readout"
                >
                  <div className="fd-readout-head">
                    <span aria-hidden className="fd-readout-badge">
                      {r.label}
                    </span>
                    <h3 id={`${r.id}-heading`} className="fd-readout-title">
                      {first?.heading ??
                        (r.sections[0] === 0 ? "The story" : "Further on")}
                    </h3>
                  </div>
                  <Story
                    sections={
                      first?.heading
                        ? [{ ...first, heading: undefined }, ...story.slice(1)]
                        : story
                    }
                  />
                </section>
              );
            }
            if (r.kind === "tools") {
              return (
                <section
                  key={r.id}
                  id={r.id}
                  aria-labelledby="tools-heading"
                  className="fd-readout fd-readout-compact"
                >
                  <div className="fd-readout-head">
                    <span aria-hidden className="fd-readout-badge is-wide">
                      {r.label}
                    </span>
                    <h3 id="tools-heading" className="fd-readout-title">
                      Built with
                    </h3>
                  </div>
                  <ul className="fd-readout-stack">
                    {project.stack.map((tool) => (
                      <li key={tool}>{tool}</li>
                    ))}
                  </ul>
                  <p className="fd-readout-note">
                    {project.stack.length}{" "}
                    {project.stack.length === 1 ? "tool" : "tools"}, so{" "}
                    {prongs.length} prongs; the ones no part of the story runs
                    along are lit here.
                  </p>
                </section>
              );
            }
            if (r.kind === "beam") {
              return (
                <section
                  key={r.id}
                  id={r.id}
                  aria-labelledby="beam-heading"
                  className="fd-readout fd-readout-compact"
                >
                  <div className="fd-readout-head">
                    <span aria-hidden className="fd-readout-badge">
                      B
                    </span>
                    <h3 id="beam-heading" className="fd-readout-title">
                      {status}
                      {event.year ? `, since ${event.year}` : ""}
                    </h3>
                  </div>
                  <p className="fd-readout-note">
                    {READING[event.regime]} The beam comes in from the left and
                    stops at the vertex: where the work began.
                  </p>
                </section>
              );
            }
            return (
              <section
                key={r.id}
                id={r.id}
                aria-labelledby="vee-heading"
                className="fd-readout fd-readout-compact fd-readout-vee"
              >
                <div className="fd-readout-head">
                  <span aria-hidden className="fd-readout-badge">
                    V
                  </span>
                  <h3 id="vee-heading" className="fd-readout-title">
                    Where it went
                  </h3>
                </div>
                <p className="fd-readout-note">
                  A featured project throws a neutral that decays in flight. Its
                  two legs are where the work can be seen.
                </p>
                <ul className="fd-vee-legs">
                  {legs.map((leg, i) => {
                    const link = links[i];
                    return (
                      <li key={leg.id}>
                        <p className="fd-vee-leg">
                          <span aria-hidden className="fd-readout-badge">
                            {leg.label}
                          </span>
                          {link?.href ? (
                            <a
                              href={safeHref(link.href)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="fd-vee-link"
                            >
                              {link.label} <span aria-hidden>↗</span>
                              <span className="sr-only">
                                {" "}
                                (opens in a new tab)
                              </span>
                            </a>
                          ) : (
                            <span className="text-soft">
                              {link?.label ?? "This leg"}: not published
                            </span>
                          )}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
          {figures.length > 0 ? (
            <section aria-labelledby="prints-heading" className="fd-readout">
              <h3 id="prints-heading" className="fd-readout-title">
                Prints
              </h3>
              {figures.map((f) => (
                <figure key={f.id} className="mt-5">
                  <PlainImage
                    src={f.image.url}
                    {...cdnSrcSet(f.image.url)}
                    sizes="(min-width: 64rem) 40vw, 100vw"
                    alt={f.image.alt}
                    width={f.image.width}
                    height={f.image.height}
                    loading="lazy"
                    decoding="async"
                    className="fd-readout-print"
                  />
                  {f.caption ? (
                    <figcaption className="mt-2 text-sm text-soft">
                      {f.caption}
                    </figcaption>
                  ) : null}
                </figure>
              ))}
            </section>
          ) : null}
        </div>
      </div>

      <nav aria-label="Neighbouring events" className="fd-advance">
        {previous ? (
          <Link
            href={projectHref(previous.slug)}
            transitionTypes={backTypes()}
            className="fd-advance-link"
          >
            <span className="label">Back a frame · {figureOf(index - 1)}</span>
            <span className="fd-advance-name">{previous.name}</span>
          </Link>
        ) : (
          <span />
        )}
        <Link
          href="/projects"
          transitionTypes={backTypes()}
          className="fd-advance-table"
        >
          Back to the table
        </Link>
        {next ? (
          <Link
            href={projectHref(next.slug)}
            transitionTypes={forwardTypes()}
            className="fd-advance-link fd-advance-next"
          >
            <span className="label">On a frame · {figureOf(index + 1)}</span>
            <span className="fd-advance-name">{next.name}</span>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </Page>
  );
}
