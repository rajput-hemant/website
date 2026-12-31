import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SleeveArt } from "@/flavors/runout/components/art/stage-art";
import { ArmGrip } from "@/flavors/runout/components/platter/arm-grip";
import { CarryBack } from "@/flavors/runout/components/platter/carry-back";
import { LazyNeedleDrive } from "@/flavors/runout/components/platter/lazy-needle-drive";
import { NeedleReadout } from "@/flavors/runout/components/platter/needle-readout";
import { Page } from "@/flavors/runout/components/site/page";
import { Stage } from "@/flavors/runout/components/stage/stage";
import { RichText } from "@/flavors/runout/components/ui/rich-text";
import { boardOf, getCatalogue } from "@/flavors/runout/lib/catalogue";
import { bandsOf, cutsOf, cutSpan, notesOf } from "@/flavors/runout/lib/needle";
import {
  allTracks,
  sideName,
  yearLabel,
  type Side,
} from "@/flavors/runout/lib/release";
import { bandItem } from "@/flavors/runout/lib/stage";
import { runningTime, sectionTracks } from "@/flavors/runout/lib/tracks";

import { projectMetadata, projectStaticParams } from "@/lib/data/project-page";
import { projectFigures, projectSections } from "@/lib/data/sections";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";

export const generateStaticParams = projectStaticParams;

export async function generateMetadata({
  params,
}: PageProps<"/f/runout/projects/[slug]">): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

const SIDES: Side[] = ["A", "B"];

/**
 * One release on the platter. The record is the same one the sleeve, the
 * crate and Home show: one band per item of the stack, side A the first
 * half. The sleeve notes (the case study) are laid along the needle's
 * travel across those bands, sentence by sentence (lib/needle.ts), and
 * the tracklist is those sentences, each named by its own words (or, for
 * a long case study, each note), so taking the tonearm, a track or the
 * needle range plays through them, and reading them moves the needle. A
 * tool of the stack is named only where a sentence names it. The credits
 * are the facts, the personnel the stack.
 */
export default async function ReleasePage({
  params,
}: PageProps<"/f/runout/projects/[slug]">) {
  const { slug } = await params;
  const { site, label, releases, projects } = await getCatalogue();
  const index = releases.findIndex((r) => r.slug === slug);
  const release = releases[index];
  const project = projects[index];
  if (!release || !project) notFound();
  const prev = releases[index - 1];
  const next = releases[index + 1];

  const sections = projectSections(project);
  const figures = projectFigures(project);
  const tracks = sectionTracks(sections);
  const notes = notesOf(sections);
  const bands = bandsOf(release.tracks);
  const board = boardOf([release], 0, site.name, site.initials);
  const thumbs = boardOf(releases, 0, site.name, site.initials).releases;
  const ownThumb = thumbs[index];
  const prevThumb = thumbs[index - 1];
  const nextThumb = thumbs[index + 1];
  const personnel = allTracks(release);
  const notesTracks = [...tracks.A, ...tracks.B];
  const running = notesTracks.reduce((sum, t) => sum + t.seconds, 0);
  // The needle has somewhere to go with two bands, or one band and two sentences.
  const playable =
    bands.length > 1 ||
    (bands.length === 1 &&
      notes.reduce((sum, n) => sum + n.sentences.length, 0) > 1);
  // The tracklist: the notes' own sentences, each on the side its groove starts on.
  const cuts = cutsOf(notes, bands);
  // The notes, grouped by the side of the record they start on.
  const noteSide = (i: number): Side =>
    cuts.find((c) => c.note === i)?.side ?? "A";
  const sideGroups = SIDES.map((side) => ({
    side,
    notes: notesTracks.filter((_, i) => noteSide(i) === side),
  }));

  const links = [
    { label: "Open it live", href: safeHref(project.live) },
    { label: "Source on GitHub", href: safeHref(project.github) },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const credits = [
    { label: "Catalogue no.", value: release.catalogue },
    { label: "Released", value: yearLabel(release.year) },
    { label: "Pressing", value: release.pressing.word },
    { label: "Matrix, side A", value: release.matrix.A },
    { label: "Matrix, side B", value: release.matrix.B },
    { label: "Label", value: label },
  ];

  return (
    <Page>
      <div className="mx-auto w-full max-w-[96rem] px-gutter">
        <div className="platter-grid">
          <div className="platter">
            <header className="platter-head">
              <p className="mono">
                <span className="text-ink">{release.catalogue}</span> · Release{" "}
                {release.n} of {releases.length}
              </p>
              <h1 className="mt-3 text-title [overflow-wrap:anywhere]">
                {release.title}
              </h1>
              <p className="mt-3 max-w-[40ch] text-lead text-soft">
                {release.tagline}
              </p>
            </header>
            <div className="platter-deck">
              <Stage route="project" board={board}>
                {playable ? <ArmGrip /> : null}
              </Stage>
              {playable ? (
                <NeedleReadout bands={bands} notes={notes} cuts={cuts} />
              ) : null}
              <nav aria-label="Tracks" className="tracklist" data-print="hide">
                {SIDES.map((side) => {
                  const list = cuts.filter((cut) => cut.side === side);
                  return list.length > 0 ? (
                    <div key={side}>
                      <p className="tracklist-side mono">{sideName(side)}</p>
                      <ol>
                        {list.map((cut) => {
                          const band = bands[cut.band];
                          return (
                            <li key={cut.code}>
                              <a
                                href={`#${notes[cut.note]?.id ?? "credits-heading"}`}
                                data-scene-item={
                                  band ? bandItem(band.code) : undefined
                                }
                                data-cut={cuts.indexOf(cut)}
                                className="track-row"
                              >
                                <span className="mono">{cut.code}</span>
                                <span className="track-title">{cut.title}</span>
                              </a>
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  ) : null;
                })}
                {playable ? (
                  // The needle's row is reserved here, so it mounts after idle without moving the notes.
                  <div className="needle-slot">
                    <LazyNeedleDrive
                      bands={bands}
                      notes={notes}
                      cuts={cuts}
                      surfaceSelector="[data-needle-surface]"
                    />
                  </div>
                ) : null}
              </nav>
            </div>
          </div>

          <div className="notes">
            {links.length > 0 ? (
              <div data-print="hide" className="flex flex-wrap gap-3">
                {links.map((link, i) => (
                  <a
                    key={link.href}
                    href={link.href}
                    target="_blank"
                    rel={EXTERNAL_REL}
                    className={
                      i === 0 ? "notes-link notes-link-ink" : "notes-link"
                    }
                  >
                    {link.label} <span aria-hidden>↗</span>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ))}
              </div>
            ) : null}

            <h2 className="notes-title mono">
              Sleeve notes · {runningTime(running)} reading
            </h2>
            {project.image ? (
              <figure className="print-keep notes-figure">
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
              </figure>
            ) : null}

            {sideGroups.map(({ side, notes: group }) =>
              group.length > 0 ? (
                <div key={side} className="notes-side" data-side={side}>
                  <p aria-hidden className="notes-side-mark">
                    {side}
                  </p>
                  {group.map((track) => {
                    const i = notesTracks.indexOf(track);
                    const section = sections.find((s) => s.id === track.id);
                    const span = cutSpan(cuts, i);
                    return section ? (
                      <section
                        key={track.id}
                        id={track.id}
                        aria-labelledby={`${track.id}-h`}
                        className="track"
                      >
                        <h3 id={`${track.id}-h`} className="track-head">
                          <span className="mono">
                            {span ? (
                              <>
                                <span className="text-ink">{span}</span> ·{" "}
                              </>
                            ) : null}
                            {track.time}
                          </span>
                          {track.heading ? (
                            <span className="track-heading">
                              {track.heading}
                            </span>
                          ) : (
                            <span className="sr-only">Note {i + 1}</span>
                          )}
                        </h3>
                        <RichText value={section.body} className="track-body" />
                      </section>
                    ) : null;
                  })}
                </div>
              ) : null
            )}

            {figures.length > 0 ? (
              <div className="mt-12 grid gap-6">
                {figures.map((figure) => (
                  <figure key={figure.image.url} className="print-keep">
                    <Image
                      src={figure.image.url}
                      alt={figure.image.alt}
                      width={figure.image.width}
                      height={figure.image.height}
                      sizes="(min-width: 64rem) 45vw, 100vw"
                      className="h-auto w-full"
                    />
                    {figure.caption ? (
                      <figcaption className="mt-2 mono">
                        {figure.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                ))}
              </div>
            ) : null}

            <section aria-labelledby="credits-heading" className="credits">
              <h2 id="credits-heading" className="mono">
                Credits
              </h2>
              <dl className="credits-list">
                {credits.map((item) => (
                  <div key={item.label}>
                    <dt className="mono">{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
              <h3 className="mt-8 mono">Personnel</h3>
              {personnel.length > 0 ? (
                <ul className="personnel">
                  {personnel.map((track) => (
                    <li key={track.code}>{track.name}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-soft">Nothing credited.</p>
              )}
            </section>
          </div>
        </div>

        <nav
          aria-label="Neighbouring releases"
          className="neighbours"
          data-print="hide"
        >
          {prev ? (
            <Link href={`/projects/${prev.slug}`} className="neighbour">
              <span className="neighbour-sleeve">
                {prevThumb ? (
                  <SleeveArt spec={prevThumb} className="size-full" />
                ) : null}
              </span>
              <span>
                <span className="block mono">
                  <span aria-hidden>←</span> {prev.catalogue}
                </span>
                <span className="block text-lead">{prev.title}</span>
              </span>
            </Link>
          ) : (
            <span />
          )}
          {/* Its own sleeve goes home with it (carry-back.tsx). */}
          <Link
            href="/projects"
            className="neighbour-back mono"
            data-carry-back=""
          >
            {ownThumb ? (
              <span className="neighbour-home" data-carry-sleeve="">
                <SleeveArt spec={ownThumb} className="size-full" />
              </span>
            ) : null}
            Back to the crate
          </Link>
          <CarryBack slug={release.slug} />
          {next ? (
            <Link
              href={`/projects/${next.slug}`}
              className="neighbour neighbour-next"
            >
              <span>
                <span className="block mono">
                  {next.catalogue}
                  <span aria-hidden> →</span>
                </span>
                <span className="block text-lead">{next.title}</span>
              </span>
              <span className="neighbour-sleeve">
                {nextThumb ? (
                  <SleeveArt spec={nextThumb} className="size-full" />
                ) : null}
              </span>
            </Link>
          ) : null}
        </nav>
      </div>
    </Page>
  );
}
