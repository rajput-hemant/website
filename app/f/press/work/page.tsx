import type { Metadata } from "next";
import Link from "next/link";
import { Overprint } from "@/flavors/press/components/print/overprint";
import { PlateFig } from "@/flavors/press/components/print/plate-fig";
import { PilePoster } from "@/flavors/press/components/scene/view-posters";
import { ViewSlot } from "@/flavors/press/components/scene/view-slot";
import { InnerSheet } from "@/flavors/press/components/sheet/inner-sheet";
import { SheetHead } from "@/flavors/press/components/sheet/sheet-head";
import { Page } from "@/flavors/press/components/site/page";
import { ExternalLink } from "@/flavors/press/components/ui/external-link";
import { RichText } from "@/flavors/press/components/ui/rich-text";
import { PressLog } from "@/flavors/press/components/work/press-log";
import { pressLog } from "@/flavors/press/lib/proof";
import { VIEW, viewData } from "@/flavors/press/lib/scene/views";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = sitePage("/work");

/** Named as the header, the h1 and ⌘K name it. */
export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({ ...page, title: "Experience" });
}

/** The press log: every run on one axis, then each run's job ticket, newest first. */
export default async function WorkPage() {
  const experience = await getExperience();
  const log = pressLog(experience, new Date());
  const first = experience.at(-1);

  return (
    <Page>
      <InnerSheet
        route="work"
        sheet={3}
        caption="Fig. 2  The press prints the run you point at."
        head={
          <SheetHead
            sheet={3}
            job="Press log"
            title="Experience"
            lede={page.description}
            facts={[
              { label: "Runs", value: log.runs.length },
              { label: "Most at once", value: `${log.peak} on press` },
              ...(first
                ? [
                    {
                      label: "First run",
                      value: formatMonthYear(first.startDate),
                    },
                  ]
                : []),
            ]}
          />
        }
      >
        <div className="mt-12">
          <PressLog log={log} hrefFor={(id) => `#${id}`} roller />
        </div>

        <section
          aria-labelledby="tickets-heading"
          className="mt-part grid gap-x-10 xl:grid-cols-[minmax(0,1fr)_11rem]"
        >
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b border-ink pb-2 xl:col-span-2">
            <h2 id="tickets-heading" className="text-h2">
              Job tickets
            </h2>
            <p className="slug">Every run, newest first</p>
          </div>
          {/* The delivery pile in the margin: a sheet per run, as thick as it was long. */}
          <PlateFig
            stacked
            className="mt-8 self-start max-xl:hidden xl:sticky xl:top-8 xl:col-start-2 xl:row-start-2"
            caption={
              <>
                Fig. 3 &nbsp;The delivery pile: a sheet a run, as thick as it
                was long
              </>
            }
          >
            <ViewSlot
              id={VIEW.pile}
              data={viewData<typeof VIEW.pile>({
                runs: log.runs.map((run) => ({
                  id: run.role.id,
                  share: run.length,
                })),
              })}
              className="h-44 w-full"
              poster={<PilePoster runs={log.runs.length} />}
            />
          </PlateFig>
          <ol
            data-scene-section
            className="mt-8 grid gap-8 xl:col-start-1 xl:row-start-2"
          >
            {log.runs.map(({ role, run, tenure, current }) => (
              <li
                key={role.id}
                id={role.id}
                data-scene-item={`run:${role.id}`}
                data-scene-label={role.company}
                data-scene-weight={run}
                data-ticket
                className="ticket registers grid scroll-mt-8 lg:grid-cols-12"
              >
                <div className="ticket-stub lg:col-span-4">
                  <p className="slug">
                    Run {pad2(run)} &nbsp;/&nbsp;{" "}
                    {current ? (
                      <mark className="text-slug">On press</mark>
                    ) : (
                      "Off press"
                    )}
                  </p>
                  <h3 className="mt-3 text-[clamp(2rem,1.3rem+2.4vw,3.5rem)] leading-[0.9] tracking-[-0.04em]">
                    <Overprint>{role.company}</Overprint>
                  </h3>
                  <p className="mt-3 text-lead font-semibold">{role.title}</p>
                  <dl className="ticket-boxes mt-5">
                    <div>
                      <dt>Run dates</dt>
                      <dd>
                        {formatMonthYear(role.startDate)} to{" "}
                        {role.endDate ? formatMonthYear(role.endDate) : "now"}
                      </dd>
                    </div>
                    <div>
                      <dt>Run length</dt>
                      <dd>{tenure}</dd>
                    </div>
                    <div>
                      <dt>Stock</dt>
                      <dd>
                        {role.employmentNote ??
                          employmentLabels[role.employmentType]}
                      </dd>
                    </div>
                    <div>
                      <dt>Press room</dt>
                      <dd>
                        {role.remote
                          ? `Remote, ${role.location}`
                          : role.location}
                      </dd>
                    </div>
                  </dl>
                  {role.companyUrl ? (
                    <p className="mt-4">
                      <ExternalLink
                        href={role.companyUrl}
                        className="inline-flex min-h-11 items-center text-sm font-bold"
                      >
                        {role.company}
                      </ExternalLink>
                    </p>
                  ) : null}
                </div>
                <div className="ticket-body min-w-0 lg:col-span-8">
                  {role.note ? (
                    <p className="text-[clamp(1.25rem,1rem+0.8vw,1.625rem)] leading-snug font-medium tracking-[-0.015em]">
                      {role.note}
                    </p>
                  ) : null}
                  <RichText value={role.body} className="mt-5" />
                  {role.highlights.length > 0 ? (
                    <ul className="mt-6 grid gap-2.5">
                      {role.highlights.map((highlight) => (
                        <li
                          key={highlight}
                          className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2 leading-snug"
                        >
                          <span aria-hidden className="mt-2 size-2 bg-pink" />
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {role.continuedFrom || role.continuedInto ? (
                    <p className="mt-6 slug">
                      {role.continuedFrom ? (
                        <>
                          Continued from{" "}
                          <a
                            href={`#${role.continuedFrom.id}`}
                            className="inline-flex min-h-6 items-center text-ink underline"
                          >
                            {role.continuedFrom.company}
                          </a>
                          {role.continuedFrom.note
                            ? `, ${role.continuedFrom.note}`
                            : ""}
                          .{" "}
                        </>
                      ) : null}
                      {role.continuedInto ? (
                        <>
                          Continued into{" "}
                          <a
                            href={`#${role.continuedInto.id}`}
                            className="inline-flex min-h-6 items-center text-ink underline"
                          >
                            {role.continuedInto.company}
                          </a>
                          {role.continuedInto.note
                            ? `, ${role.continuedInto.note}`
                            : ""}
                          .
                        </>
                      ) : null}
                    </p>
                  ) : null}
                  {role.endNote ? (
                    <p className="mt-2 slug">Ended: {role.endNote}</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-6 border-t border-rule pt-5 text-ink-soft xl:col-start-1">
            Skills and education are in the{" "}
            <Link
              href="/about"
              className="font-bold text-ink underline decoration-pink decoration-2 underline-offset-[0.2em]"
            >
              colophon
            </Link>
            .
          </p>
        </section>
      </InnerSheet>
    </Page>
  );
}
