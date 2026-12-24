import type { Metadata } from "next";
import Link from "next/link";
import { SleeveArt } from "@/flavors/runout/components/art/stage-art";
import { GatefoldOpen } from "@/flavors/runout/components/gatefold/gatefold-open";
import { InnerSleeve } from "@/flavors/runout/components/inner-sleeve/inner-sleeve";
import { Page } from "@/flavors/runout/components/site/page";
import { ExternalLink } from "@/flavors/runout/components/ui/external-link";
import { RichText } from "@/flavors/runout/components/ui/rich-text";
import { imprint, labelName } from "@/flavors/runout/lib/release";

import { sitePage } from "@/content/site";
import {
  getEducation,
  getProfile,
  getSiteIdentity,
  getSkills,
} from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The tall track the gatefold is pinned in while it opens. */
const TRACK_ID = "gatefold";

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/**
 * The liner notes, as a gatefold. On a wide screen the sleeve is pinned,
 * one screen tall, while it opens: closed, the title sits on the left and
 * the cover lies over the right panel; scrolling (or "Open the sleeve")
 * swings the cover over on its spine, a CSS scroll-driven animation, so
 * nothing runs while the page is still. The inside of the cover is the
 * notes and the training; the right panel the repertoire. It holds open
 * for a while before the page moves on to the record inside (the
 * repertoire as a disc that slides out of its inner sleeve) and the back
 * of the sleeve, where to write. Without scroll timelines, with reduced motion, on narrow
 * screens and in print it lies open under the title.
 */
export default async function AboutPage() {
  const [profile, skills, education, site] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
    getSiteIdentity(),
  ]);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);
  const letters = imprint(site.initials);
  const numbered = skills.map((group, g) => ({
    group,
    start: skills.slice(0, g).reduce((sum, x) => sum + x.items.length, 0),
  }));

  return (
    <Page>
      <div className="mx-auto w-full max-w-[96rem] px-gutter">
        <div id={TRACK_ID} className="gatefold-track">
          <div className="gatefold">
            <header className="gatefold-head">
              <p className="mono">
                <span className="text-ink">{letters} LP 01</span> · Gatefold,
                two panels
              </p>
              <h1 className="text-title">Liner notes</h1>
              <p className="max-w-[40ch] text-soft">{page.description}</p>
              <div className="gatefold-cue" data-print="hide">
                <GatefoldOpen track={TRACK_ID} />
                <p className="mono">or scroll: the cover opens on its spine</p>
              </div>
            </header>

            <div className="gatefold-flap">
              <section
                aria-labelledby="notes-heading"
                tabIndex={-1}
                className="gatefold-panel gatefold-inside outline-none"
              >
                <h2 id="notes-heading" className="mono">
                  In their own words
                </h2>
                <RichText value={profile.bio} className="gatefold-bio" />
                <p className="mt-8 mono">
                  {profile.name}, {profile.location}
                </p>
                {education.length > 0 ? (
                  <section
                    aria-labelledby="school-heading"
                    className="gatefold-training"
                  >
                    <h3 id="school-heading" className="gatefold-kicker">
                      <span>Training</span>
                    </h3>
                    <ol>
                      {education.map((entry) => (
                        <li key={entry.id} className="training">
                          <span className="mono">
                            {years(entry.startYear, entry.endYear)}
                          </span>
                          <span>
                            <b className="block font-normal">{entry.degree}</b>
                            <span className="text-sm text-soft">
                              {entry.institution}, {entry.location}
                            </span>
                          </span>
                          {entry.score ? (
                            <span className="mono">{entry.score}</span>
                          ) : null}
                        </li>
                      ))}
                    </ol>
                  </section>
                ) : null}
              </section>
              <div aria-hidden className="gatefold-cover">
                <SleeveArt
                  spec={{
                    // Third in the tones: the dark board with an aperture.
                    n: 3,
                    title: "Liner notes",
                    catalogue: `${letters} LP 01`,
                    year: null,
                    seed: 7,
                    tracks: { A: [], B: [] },
                    matrix: { A: "", B: "" },
                    artist: site.name,
                    imprint: letters,
                    live: true,
                  }}
                  className="gatefold-cover-art"
                />
                <span className="gatefold-open mono">Scroll to open</span>
              </div>
            </div>

            <div className="gatefold-panel gatefold-right">
              {skills.length > 0 ? (
                <section aria-labelledby="shelf-heading">
                  <h2 id="shelf-heading" className="gatefold-kicker">
                    <span>Repertoire</span>
                    <span className="mono">
                      {total} in {skills.length} groups
                    </span>
                  </h2>
                  <ol className="repertoire">
                    {numbered.map(({ group, start }) => (
                      <li key={group.id}>
                        <h3 className="repertoire-group mono">{group.title}</h3>
                        <ol className="repertoire-items">
                          {group.items.map((item, i) => (
                            <li key={item}>
                              <span aria-hidden className="mono">
                                {String(start + i + 1).padStart(2, "0")}
                              </span>{" "}
                              {item}
                            </li>
                          ))}
                        </ol>
                      </li>
                    ))}
                  </ol>
                </section>
              ) : null}
            </div>
          </div>
        </div>

        <InnerSleeve
          groups={skills}
          name={profile.name}
          catalogue={`${letters} LP 01`}
        />

        <section aria-labelledby="reach-heading" className="sleeve-back">
          <h2 id="reach-heading" className="mono">
            Back of the sleeve · {labelName(site.initials)}
          </h2>
          <div className="sleeve-back-grid">
            <p className="text-lead">
              Pressed and distributed from {profile.location}. Letters to the
              address below; everything else is here.
            </p>
            <ul className="sleeve-back-links">
              {profile.links.map((link) => (
                <li key={link.url}>
                  <ExternalLink
                    href={link.url}
                    className="inline-flex min-h-11 items-center"
                  >
                    {link.label}
                  </ExternalLink>
                </li>
              ))}
              <li>
                <Link
                  href="/resume"
                  className="inline-flex min-h-11 items-center"
                >
                  The one-sheet (resume)
                </Link>
              </li>
              <li>
                <Link href="/ask" className="inline-flex min-h-11 items-center">
                  Ask a question in public
                </Link>
              </li>
            </ul>
            <p aria-hidden className="sleeve-back-matrix mono">
              {letters} LP 01 · Made by hand
            </p>
          </div>
        </section>
      </div>
    </Page>
  );
}
