import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EventGlyph } from "@/flavors/fiducial/components/chamber/event-glyph";
import { ReconReader } from "@/flavors/fiducial/components/reconstruction/recon-reader";
import {
  ReconSvg,
  sectionOf,
} from "@/flavors/fiducial/components/reconstruction/recon-svg";
import { Page } from "@/flavors/fiducial/components/site/page";
import { buttonClass } from "@/flavors/fiducial/components/ui/button";
import { RichText } from "@/flavors/fiducial/components/ui/rich-text";
import {
  REGIME_NAME,
  STATUS_NAME,
  topology,
  topologyInWords,
} from "@/flavors/fiducial/lib/chamber/events";
import { figureOf, filmNumbers } from "@/flavors/fiducial/lib/chamber/model";
import {
  CAMERA_REACH,
  formatMomentum,
  reconstruct,
  sectionTracks,
  trackTools,
  VIEWS,
  type MeasuredTrack,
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

const sign = (charge: number) => (charge > 0 ? "+" : "\u2212");

/** One track's measurements, as the scanner typed them on the sheet. */
function Measures({ track }: { track: MeasuredTrack }) {
  return (
    <dl className="fd-measures">
      <div>
        <dt>Charge</dt>
        <dd>
          <span aria-hidden>{sign(track.charge)}</span>
          <span className="sr-only">
            {track.charge > 0 ? "positive" : "negative"}
          </span>
        </dd>
      </div>
      <div>
        <dt>Momentum</dt>
        <dd>{formatMomentum(track.momentum)}</dd>
      </div>
      <div>
        <dt>Radius</dt>
        <dd>{track.radius.toFixed(2)} m</dd>
      </div>
      <div>
        <dt>Dip</dt>
        <dd>
          {track.dip >= 0 ? "+" : "\u2212"}
          {Math.abs(track.dip).toFixed(1)}°
        </dd>
      </div>
      <div>
        <dt>Range</dt>
        <dd>
          {track.length.toFixed(2)} m{track.stops ? ", stops" : ""}
        </dd>
      </div>
    </dl>
  );
}

function Story({ sections }: { sections: readonly ProjectSection[] }) {
  return sections.map((s) => (
    <div key={s.id} id={s.id} className="fd-readout-text">
      {s.heading ? <h4 className="fd-readout-sub">{s.heading}</h4> : null}
      <RichText value={s.body} className="text-lead" />
    </div>
  ));
}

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
  const onTrack = sectionTracks(sections.length, prongs.length);
  const tools = trackTools(project.stack, prongs.length);
  const links = [
    { label: "See it live", href: project.live },
    { label: "Source", href: project.github },
  ];
  const published = links.filter(
    (link): link is { label: string; href: string } => !!link.href
  );
  const reader = [
    ...prongs.map((t) => ({
      id: t.id,
      label: t.label,
      name: `track ${t.label}`,
    })),
    ...(legs.length > 0 ? [{ id: "vee", label: "V", name: "the V" }] : []),
  ];
  const left = VIEWS[0];
  const right = VIEWS[1];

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
            <EventGlyph event={event} className="fd-sheet-glyph" />
            <h1 className="fd-sheet-name">{project.name}</h1>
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
            geometry={{
              width: recon.width,
              height: recon.height,
              fit: recon.fit,
              reach: CAMERA_REACH,
              beam: recon.beam,
              marks: recon.marks,
              tracks: recon.tracks.map((t) => ({
                id: t.id,
                points: t.points,
              })),
            }}
            stereo={
              <>
                {left ? (
                  <div className="fd-recon-eye">
                    <ReconSvg
                      recon={recon}
                      view={recon.stereo["1"]}
                      id="recon-left"
                      cx={left.cx}
                    />
                    <span aria-hidden className="label">
                      {left.name}
                    </span>
                  </div>
                ) : null}
                {right ? (
                  <div className="fd-recon-eye">
                    <ReconSvg
                      recon={recon}
                      view={recon.stereo["3"]}
                      id="recon-right"
                      cx={right.cx}
                    />
                    <span aria-hidden className="label">
                      {right.name}
                    </span>
                  </div>
                ) : null}
              </>
            }
          >
            <ReconSvg
              recon={recon}
              view={recon.centre}
              id="recon"
              cx={0}
              live
            />
          </ReconReader>
          <figcaption className="fd-recon-caption">
            Event {figureOf(index)} reconstructed: {topologyInWords(event)},{" "}
            {REGIME_NAME[event.regime]}. Drag across it, or slide the camera, to
            see the depth of the chamber.
          </figcaption>
        </figure>

        <div className="fd-readouts">
          <h2 className="sr-only">The tracks, read</h2>
          {project.image ? (
            <Image
              src={project.image.url}
              alt={project.image.alt}
              width={project.image.width}
              height={project.image.height}
              placeholder={project.image.blurDataUrl ? "blur" : "empty"}
              {...(project.image.blurDataUrl !== undefined && {
                blurDataURL: project.image.blurDataUrl,
              })}
              sizes="(min-width: 64rem) 40vw, 100vw"
              className="fd-readout-print"
            />
          ) : null}
          {prongs.map((track, i) => {
            const story = sections.filter((_, k) => onTrack[k] === i);
            const carried = tools[i] ?? [];
            return (
              <section
                key={track.id}
                id={sectionOf(track)}
                aria-labelledby={`${track.id}-heading`}
                className="fd-readout"
              >
                <div className="fd-readout-head">
                  <span aria-hidden className="fd-readout-badge">
                    {track.label}
                  </span>
                  <h3 id={`${track.id}-heading`} className="fd-readout-title">
                    Track {track.label}
                  </h3>
                </div>
                <Measures track={track} />
                {story.length > 0 ? <Story sections={story} /> : null}
                {carried.length > 0 ? (
                  <p className="fd-readout-tools">
                    <span className="label">Carries</span> {carried.join(", ")}
                  </p>
                ) : null}
              </section>
            );
          })}
          {legs.length > 0 ? (
            <section
              id="vee"
              aria-labelledby="vee-heading"
              className="fd-readout fd-readout-vee"
            >
              <div className="fd-readout-head">
                <span aria-hidden className="fd-readout-badge">
                  V
                </span>
                <h3 id="vee-heading" className="fd-readout-title">
                  The V: what came out of it
                </h3>
              </div>
              <p className="fd-readout-note">
                A featured project throws a neutral that decays in flight. Its
                two legs carry what the work left behind:{" "}
                {STATUS_NAME[event.status]?.toLowerCase() ?? event.status}
                {event.year ? ` since ${event.year}` : ""}.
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
                      <Measures track={leg} />
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
          {figures.length > 0 ? (
            <section aria-labelledby="prints-heading" className="fd-readout">
              <h3 id="prints-heading" className="fd-readout-title">
                Prints
              </h3>
              {figures.map((f) => (
                <figure key={f.id} className="mt-5">
                  <Image
                    src={f.image.url}
                    alt={f.image.alt}
                    width={f.image.width}
                    height={f.image.height}
                    sizes="(min-width: 64rem) 40vw, 100vw"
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
