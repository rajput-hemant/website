import Link from "next/link";
import { SleeveArt } from "@/flavors/runout/components/art/stage-art";
import type { ArtSpec } from "@/flavors/runout/lib/art";
import { bandsOf, cutsOf, notesOf } from "@/flavors/runout/lib/needle";
import {
  pressing,
  yearLabel,
  type Release,
} from "@/flavors/runout/lib/release";
import { cssVars } from "@/flavors/runout/lib/utils";

import { projectSections } from "@/lib/data/sections";
import type { Project } from "@/lib/data/types";
import { ProjectList } from "@/components/semantic/showcase/project-list";

import { LazyCrateDig } from "./lazy-crate-dig";

export const CRATE_ID = "crate";

/**
 * The crate: every release stands in it as a sleeve, in catalogue order,
 * and the reader digs through from the front. The sleeves are the shared
 * ProjectList, so the server HTML is an ordered list of links (the T0, no
 * script and screen reader page); CSS stands them in depth from one number,
 * `--current`, which the dig layer moves. The cards beside the crate repeat
 * what the front sleeve says, for the eye only: each sleeve's link already
 * carries its name, tagline, year and pressing.
 */
export function Crate({
  projects,
  releases,
  specs,
}: {
  projects: readonly Project[];
  releases: readonly Release[];
  specs: readonly ArtSpec[];
}) {
  const count = releases.length;
  return (
    <div
      id={CRATE_ID}
      className="crate-desk"
      data-view="crate"
      style={cssVars({ "--current": "0", "--count": String(count) })}
    >
      {/* Each sleeve's place in the crate, so CSS can stand it before any script. */}
      <style>
        {releases
          .map((_, i) => `#${CRATE_ID} [data-index="${i}"]{--i:${i}}`)
          .join("")}
      </style>
      <div className="crate-well">
        <div className="crate" data-crate>
          <ProjectList
            projects={projects}
            label="The crate, front to back"
            className="crate-stack"
            classNames={{
              item: "crate-slot",
              link: "crate-link",
              name: "crate-name",
              tagline: "crate-tagline",
              year: "crate-year",
              status: "crate-status",
            }}
            statusLabel={(status) => pressing(status).word}
            renderExtra={(project, i) => {
              const release = releases[i];
              const spec = specs[i];
              return release && spec ? (
                <div aria-hidden className="crate-sleeve">
                  <div className="crate-face">
                    <SleeveArt spec={spec} className="block size-full" />
                  </div>
                  <span className="crate-sticker">{release.catalogue}</span>
                </div>
              ) : null;
            }}
          />
          {/* The crate's front board, over the feet of the sleeves. */}
          <div aria-hidden className="crate-front">
            <span className="mono">
              {count} {count === 1 ? "release" : "releases"}
            </span>
          </div>
        </div>
      </div>

      <div className="crate-side">
        <ol aria-hidden className="crate-cards">
          {releases.map((release, i) => {
            // The tracklist its release page plays: the sleeve notes' sentences.
            const project = projects[i];
            const tracks = project
              ? cutsOf(
                  notesOf(projectSections(project)),
                  bandsOf(release.tracks)
                ).length
              : 0;
            return (
              <li
                key={release.key}
                className="crate-card"
                data-card={i}
                data-front={i === 0 ? "" : undefined}
              >
                <p className="mono">
                  <span className="text-ink">{release.catalogue}</span> ·{" "}
                  {release.n} of {count}
                </p>
                <p className="mt-4 text-title [overflow-wrap:anywhere]">
                  {release.title}
                </p>
                <p className="mt-4 max-w-[34ch] text-lead text-soft">
                  {release.tagline}
                </p>
                <dl className="crate-facts mt-8">
                  <div>
                    <dt className="mono">Released</dt>
                    <dd>{yearLabel(release.year)}</dd>
                  </div>
                  <div>
                    <dt className="mono">Pressing</dt>
                    <dd>{release.pressing.word}</dd>
                  </div>
                  <div>
                    <dt className="mono">Tracklist</dt>
                    <dd>
                      {tracks} {tracks === 1 ? "track" : "tracks"}
                    </dd>
                  </div>
                </dl>
                <Link
                  href={`/projects/${release.slug}`}
                  tabIndex={-1}
                  className="crate-pull"
                >
                  Pull it out <span>↗</span>
                </Link>
              </li>
            );
          })}
        </ol>

        <div className="crate-controls" data-print="hide">
          <button type="button" className="crate-step" data-step="-1">
            <span aria-hidden>↑</span> Back a sleeve
          </button>
          <label className="crate-dig">
            <span className="sr-only">Dig through the crate</span>
            <input
              type="range"
              min={1}
              max={Math.max(1, count)}
              step={1}
              defaultValue={1}
              aria-valuetext={`1 of ${count}, ${releases[0]?.title ?? ""}`}
            />
          </label>
          <button type="button" className="crate-step" data-step="1">
            Forward a sleeve <span aria-hidden>↓</span>
          </button>
          <button
            type="button"
            className="crate-view"
            aria-pressed="false"
            data-view-toggle
          >
            List
          </button>
        </div>
        <p className="crate-hint mono" data-print="hide">
          <span className="fine-only">
            Drag down or use the arrow keys to flip forward.
          </span>
          <span className="touch-only">
            Swipe sideways to flip; tap the front sleeve to open it.
          </span>
        </p>
      </div>
      <LazyCrateDig id={CRATE_ID} />
    </div>
  );
}
