import type { Metadata } from "next";
import {
  revision,
  Revisions,
} from "@/flavors/maquette/components/now/revisions";
import { Page } from "@/flavors/maquette/components/site/page";
import { SceneSlot } from "@/flavors/maquette/components/site/scene-slot";
import { Container } from "@/flavors/maquette/components/ui/container";
import { linkClass } from "@/flavors/maquette/components/ui/link-class";
import { encodeBoard, pieces, sitePlan } from "@/flavors/maquette/lib/model";

import { sitePage } from "@/content/site";
import { getChangelog, getNow, getProjects } from "@/lib/data";
import { groupByYear } from "@/lib/data/group-by-year";
import { updateCategoryLabels } from "@/lib/data/labels";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { formatDate, formatShortDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { hrefProps } from "@/lib/safe-href";

const page = sitePage("/now");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The current revision of the model, then every earlier one in the log, by year. */
export default async function NowPage() {
  const [now, changelog, projects] = await Promise.all([
    getNow(),
    getChangelog(),
    getProjects(),
  ]);
  const years = groupByYear(changelog);
  // The site as it stands this month: the pieces under revision (basswood) carry named pins.
  const all = pieces(orderProjectsForCatalog(projects), new Date());
  const going = all.filter((p) => p.finish.material === "wood");
  // The log as a drawing register: every entry lettered, the oldest A.
  const letters = new Map(
    [...changelog]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((entry, i) => [entry.id, revision(i)])
  );

  return (
    <Page>
      <Container className="pt-[clamp(1.5rem,0.75rem+2.5vw,3rem)]">
        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-5">
            <p className="caps">Room 05 · Revisions on tracing paper</p>
            <h1 className="mt-3 -ml-[0.04em] text-display tracking-[-0.035em]">
              {page.title}
            </h1>
            <p className="mt-4 max-w-[40ch] font-display text-lead tracking-[-0.005em]">
              {page.description}
            </p>
            <p className="mt-6 border-t border-line pt-3 num">
              Revised {formatDate(now.updatedAt)} · {changelog.length} earlier
              revisions in the log
            </p>
          </div>
          <SceneSlot
            route="now"
            board={encodeBoard(sitePlan(all))}
            pins={going.map((piece) => ({
              id: piece.project.slug,
              n: piece.n,
              name: piece.project.name,
              named: true,
            }))}
            label={
              going.length === 0
                ? "The site as it stands this month"
                : `The site this month, ${going.length} ${going.length === 1 ? "piece" : "pieces"} still going up in basswood`
            }
            hint="Drag to turn the site"
            className="lg:col-span-7"
            stageClassName="aspect-[16/10] max-sm:aspect-[5/4]"
            frames={[
              { aspect: 16 / 10, className: "max-sm:hidden" },
              { aspect: 5 / 4, className: "sm:hidden" },
            ]}
          />
        </div>
      </Container>

      <Container as="section" aria-labelledby="line-heading" className="mt-12">
        <h2 id="line-heading" className="sr-only">
          The current revision
        </h2>
        <Revisions items={now.items} />
      </Container>

      <Container
        as="section"
        id="log"
        aria-labelledby="log-heading"
        className="mt-section scroll-mt-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line-strong pb-3">
          <div>
            <p className="caps">Superseded, filed by year</p>
            <h2
              id="log-heading"
              className="mt-2 font-display text-h2 tracking-[-0.02em]"
            >
              Log
            </h2>
          </div>
          <nav aria-label="Years" className="flex flex-wrap gap-x-4">
            {years.map((year) => (
              <a
                key={year.year}
                href={`#log-${year.year}`}
                className={`inline-flex min-h-11 items-center font-mono text-sm ${linkClass}`}
              >
                {year.year}
              </a>
            ))}
          </nav>
        </div>
        <div data-scene-section>
          {years.map((year) => (
            <section
              key={year.year}
              aria-labelledby={`log-${year.year}`}
              className="grid gap-x-6 border-b border-line md:grid-cols-[8rem_minmax(0,1fr)]"
            >
              <h3
                id={`log-${year.year}`}
                className="scroll-mt-8 pt-4 text-[1.625rem] font-light"
              >
                {year.year}
              </h3>
              <ol>
                {year.entries.map((entry) => (
                  <li
                    key={entry.id}
                    className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-5 gap-y-1 border-b border-line py-4 last:border-b-0 sm:grid-cols-[3.5rem_6rem_minmax(0,1fr)_7rem] sm:items-baseline"
                  >
                    <span className="num text-cut">
                      Rev. {letters.get(entry.id) ?? ""}
                    </span>
                    <time dateTime={entry.date} className="num text-ink">
                      {formatShortDate(entry.date)}
                    </time>
                    <p className="col-start-2 leading-snug sm:col-start-auto">
                      {entry.link ? (
                        <a {...hrefProps(entry.link)} className={linkClass}>
                          {entry.text}
                        </a>
                      ) : (
                        entry.text
                      )}
                    </p>
                    <span className="col-start-2 num sm:col-start-auto sm:text-right">
                      {updateCategoryLabels[entry.category]}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </Container>
    </Page>
  );
}
