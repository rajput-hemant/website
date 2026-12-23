import type { Metadata } from "next";
import { FigureNumbers } from "@/flavors/ringdown/components/harmonograph/figure-caption";
import {
  FigureDefs,
  FigureDrawing,
} from "@/flavors/ringdown/components/harmonograph/figure-defs";
import { Instrument } from "@/flavors/ringdown/components/harmonograph/instrument";
import { Page } from "@/flavors/ringdown/components/site/page";
import { DialLine } from "@/flavors/ringdown/components/space/dial-line";
import { SpaceConsole } from "@/flavors/ringdown/components/space/space-console";
import { collection, yearSpan } from "@/flavors/ringdown/lib/collection";
import {
  plateOf,
  roman,
  STATUS_NAME,
} from "@/flavors/ringdown/lib/harmonograph/figure";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { ProjectList } from "@/components/semantic/showcase/project-list";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const READING: { term: string; reading: string }[] = [
  {
    term: "Across: the ratio, from the tools",
    reading:
      "One tool swings the pen's two pendulums in unison; each tool more tunes them to a less simple ratio, up to 2 : 1. A small mistuning sets each plate a hair off its line, and makes its figure turn as it shrinks.",
  },
  {
    term: "Up: the damping, from status and years",
    reading:
      "Active work lifts the pen while the swing is still wide, archived work winds almost to rest; the longer a project has run, the longer the pen stays down, so the gentler each swing's loss.",
  },
  {
    term: "Phase, from the name",
    reading:
      "Where each pendulum starts is read from the project's name, so a figure is always drawn the same. Walking the dials toward a plate borrows its phase.",
  },
  {
    term: "A third pendulum",
    reading:
      "A featured project hangs the table on a pendulum too, which carries the card round in a slow orbit: loops within the loops. Its point is ringed.",
  },
];

/**
 * The plates as points in parameter space: two dials walk the plot and the
 * pen draws whatever figure stands there, the nearest plate lights, and a
 * setting on a plate finds it. Below, the plates in catalogue order: the
 * list every reader, screen reader and printer gets first.
 */
export default async function ProjectsPage() {
  const c = collection(await getProjects());
  const count = c.figures.length;
  const swings = c.figures.reduce((n, f) => n + f.swings, 0);
  const first = c.figures[0];
  const catalogue = (
    <section aria-labelledby="plates-heading" className="rd-catalogue">
      <div className="rd-catalogue-head">
        <h2 id="plates-heading" className="text-h2">
          The plates, in catalogue order
        </h2>
        <p className="text-sm text-soft" data-print="hide">
          Point at a plate to light its point and draw it on the instrument.
        </p>
      </div>
      <ProjectList
        projects={c.projects}
        label="Plates"
        className="rd-rows"
        classNames={{
          item: "rd-row",
          link: "rd-row-link",
          name: "rd-row-name",
          tagline: "rd-row-tagline",
          year: "rd-row-year",
          status: "rd-row-status",
        }}
        statusLabel={(status) => STATUS_NAME[status] ?? status}
        renderExtra={(_, i) => {
          const f = c.figures[i];
          if (!f) return null;
          return (
            <>
              <span aria-hidden className="rd-row-plate">
                Pl. {plateOf(i)}
              </span>
              <span aria-hidden className="rd-row-thumb rd-sheet">
                <FigureDrawing
                  index={i}
                  className="absolute inset-[8%] block size-[84%]"
                />
              </span>
              <span className="rd-row-numbers">
                <FigureNumbers figure={f} />
                {f.table ? (
                  <span className="label">Three pendulums</span>
                ) : null}
              </span>
            </>
          );
        }}
      />
    </section>
  );
  return (
    <Page className="rd-index">
      <FigureDefs figures={c.figures} dial={count > 0 ? 0 : -1} />
      <header className="rd-index-head">
        <p className="label">
          Part II · The plates ·{" "}
          {count > 0 ? `Plates I to ${roman(count)}` : "No plates yet"}
        </p>
        <h1 className="rd-index-title">{page.title}</h1>
        <p className="rd-index-lede">{page.description}</p>
        <p className="rd-index-counts label">
          <span>{count} plates</span>
          <span>{swings} swings drawn</span>
          <span>{yearSpan(c)}</span>
        </p>
      </header>

      {count > 0 ? (
        <div className="rd-space-section">
          <div className="rd-space-main">
            <section aria-labelledby="space-heading">
              <h2 id="space-heading" className="sr-only">
                The plates in parameter space
              </h2>
              <div data-print="hide">
                <SpaceConsole sources={c.sources} />
              </div>
              <section
                aria-labelledby="reading-heading"
                className="rd-key"
                data-print="hide"
              >
                <h3 id="reading-heading" className="label">
                  Key to the plot
                </h3>
                <dl className="rd-key-list">
                  {READING.map((row) => (
                    <div key={row.term}>
                      <dt>{row.term}</dt>
                      <dd>{row.reading}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </section>
            {catalogue}
          </div>
          {/*
           * The instrument pinned beside the dials, the key and the whole
           * catalogue: a row pointed at is drawn where it can be seen.
           */}
          <div className="rd-space-side" data-print="hide">
            <div className="rd-pinned relative lg:sticky lg:top-24">
              {/* Stamped with the plate's number when the dials find it. */}
              <span aria-hidden className="rd-find-stamp" />
              <Instrument
                sources={c.sources}
                figures={c.figures}
                focus={-1}
                route="projects"
                idPrefix="index"
                number={3}
                shape="tall"
                idle={
                  <DialLine
                    start={`Plate I${first?.name ? `, ${first.name}` : ""}, where the dials start`}
                  />
                }
              />
            </div>
          </div>
        </div>
      ) : (
        <>
          <p className="rd-index-head text-soft">
            No plates yet: the plot is empty and the card is blank.
          </p>
          {catalogue}
        </>
      )}
    </Page>
  );
}
