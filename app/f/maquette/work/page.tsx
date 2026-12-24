import type { Metadata } from "next";
import Link from "next/link";
import { PhasingModel } from "@/flavors/maquette/components/model/phasing-model";
import { PhasingPlan } from "@/flavors/maquette/components/model/phasing-plan";
import { Page } from "@/flavors/maquette/components/site/page";
import { Container } from "@/flavors/maquette/components/ui/container";
import { ExternalLink } from "@/flavors/maquette/components/ui/external-link";
import { linkClass } from "@/flavors/maquette/components/ui/link-class";
import { RichText } from "@/flavors/maquette/components/ui/rich-text";
import {
  encodeBoard,
  phaseDates,
  phasingPlan,
  towerBoard,
} from "@/flavors/maquette/lib/model";

import { experiencePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = experiencePage;

/** A note as its own sentence: capital first, one full stop at the end. */
const sentence = (note: string) =>
  `${note.charAt(0).toUpperCase()}${note.slice(1)}`.replace(/\.?$/, ".");

/** The edition's own lede: skills and education live on the wall label here. */
const LEDE =
  "Every role as a phase of the model, set out by date, newest first, with notes on what was built in each.";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The full phasing plan, then each phase's notes, newest first. */
export default async function WorkPage() {
  const experience = await getExperience();
  const plan = phasingPlan(experience, new Date());
  const frames = plan.phases;
  const first = experience.at(-1);
  const longest = frames.reduce<(typeof frames)[number] | undefined>(
    (best, frame) => (!best || frame.months > best.months ? frame : best),
    undefined
  );

  const tower = towerBoard(plan);
  const bases = Object.fromEntries(
    tower.blocks.map((block) => [block.id, block.base ?? 0])
  );

  return (
    <Page>
      <Container className="pt-[clamp(1.5rem,0.75rem+2.5vw,3rem)]">
        <p className="caps">Room 02 · Phasing model</p>
        <div className="mt-3 grid items-end gap-x-10 gap-y-5 border-b border-line pb-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
          <h1 className="-ml-[0.04em] text-display tracking-[-0.035em]">
            Experience
          </h1>
          <div>
            <p className="font-display text-lead tracking-[-0.005em]">{LEDE}</p>
            <dl className="mt-4 grid grid-cols-3 gap-x-6 num">
              <div>
                <dt>Phases</dt>
                <dd className="mt-1 text-sm text-ink">{frames.length} roles</dd>
              </div>
              {first ? (
                <div>
                  <dt>Phase 1</dt>
                  <dd className="mt-1 text-sm text-ink">
                    {formatMonthYear(first.startDate)}
                  </dd>
                </div>
              ) : null}
              {longest ? (
                <div>
                  <dt>Longest</dt>
                  <dd className="mt-1 text-sm text-ink">
                    {longest.role.company}, {longest.tenure}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>
      </Container>

      <Container as="section" aria-labelledby="notes-heading" className="mt-8">
        <PhasingModel
          board={encodeBoard(tower)}
          pins={plan.phases
            .filter((phase) => phase.current)
            .map((phase) => ({
              id: phase.role.id,
              n: phase.n,
              name: phase.role.company,
              named: true,
            }))}
          roleIds={frames.map((frame) => frame.role.id)}
          bases={bases}
        >
          <PhasingPlan
            plan={plan}
            items={false}
            hrefFor={(id) => `#${id}`}
            className="mb-12"
          />
          <h2 id="notes-heading" className="caps">
            Notes on each phase, newest first: the building comes down to each
          </h2>
          <ol>
            {frames.map(({ role, n, tenure, current }) => (
              <li
                key={role.id}
                id={role.id}
                className="grid scroll-mt-8 gap-y-5 border-b border-line py-10"
              >
                <div>
                  <p className="num">
                    Phase {pad2(n)} · {phaseDates(role)} ·{" "}
                    {current ? (
                      <b className="font-normal text-cut">Basswood, building</b>
                    ) : (
                      "White card, built"
                    )}
                  </p>
                  <h3 className="mt-3 text-[clamp(2rem,1.3rem+2.4vw,3.25rem)] leading-[0.96] font-light tracking-[-0.03em]">
                    {role.company}
                  </h3>
                  <p className="mt-3 font-display text-lead">{role.title}</p>
                  <dl className="mt-5 grid grid-cols-[5.5rem_1fr] gap-y-1.5 text-sm">
                    <dt className="caps">Dates</dt>
                    <dd>
                      {formatMonthYear(role.startDate)} to{" "}
                      {role.endDate ? formatMonthYear(role.endDate) : "now"}
                    </dd>
                    <dt className="caps">Length</dt>
                    <dd>{tenure}</dd>
                    <dt className="caps">Terms</dt>
                    <dd>
                      {role.employmentNote ??
                        employmentLabels[role.employmentType]}
                    </dd>
                    <dt className="caps">Where</dt>
                    <dd>
                      {role.remote ? `Remote, ${role.location}` : role.location}
                    </dd>
                  </dl>
                  {role.companyUrl ? (
                    <p className="mt-4">
                      <ExternalLink
                        href={role.companyUrl}
                        className="inline-flex min-h-11 items-center font-display text-sm"
                      >
                        {role.company}
                      </ExternalLink>
                    </p>
                  ) : null}
                </div>
                <div className="min-w-0">
                  {role.note ? (
                    <p className="font-display text-[clamp(1.25rem,1rem+0.8vw,1.625rem)] leading-snug tracking-[-0.01em]">
                      {role.note}
                    </p>
                  ) : null}
                  <RichText value={role.body} className="mt-5 text-soft" />
                  {role.highlights.length > 0 ? (
                    <ul className="mt-6 grid gap-2.5">
                      {role.highlights.map((highlight) => (
                        <li
                          key={highlight}
                          className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2 leading-snug"
                        >
                          <span
                            aria-hidden
                            className="mt-[0.55em] size-1.5 bg-wood"
                          />
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {role.continuedFrom || role.continuedInto ? (
                    <p className="mt-6 text-sm text-soft">
                      {role.continuedFrom ? (
                        <>
                          Continued from{" "}
                          <a
                            href={`#${role.continuedFrom.id}`}
                            className={`inline-block py-[3px] text-ink ${linkClass}`}
                          >
                            {role.continuedFrom.company}
                          </a>
                          .{" "}
                          {role.continuedFrom.note
                            ? `${sentence(role.continuedFrom.note)} `
                            : ""}
                        </>
                      ) : null}
                      {role.continuedInto ? (
                        <>
                          Continued into{" "}
                          <a
                            href={`#${role.continuedInto.id}`}
                            className={`inline-block py-[3px] text-ink ${linkClass}`}
                          >
                            {role.continuedInto.company}
                          </a>
                          .
                          {role.continuedInto.note
                            ? ` ${sentence(role.continuedInto.note)}`
                            : ""}
                        </>
                      ) : null}
                    </p>
                  ) : null}
                  {role.endNote ? (
                    <p className="mt-2 text-sm text-soft">
                      Ended: {role.endNote}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-soft">
            Skills and education are on the studio&rsquo;s{" "}
            <Link
              href="/about"
              className={`inline-block py-[3px] text-ink ${linkClass}`}
            >
              wall label
            </Link>
            .
          </p>
        </PhasingModel>
      </Container>
    </Page>
  );
}
