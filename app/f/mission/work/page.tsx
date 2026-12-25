import type { Metadata } from "next";
import Link from "next/link";
import { BriefingScrub } from "@/flavors/mission/components/flight/briefing-scrub";
import {
  LiveInclination,
  LiveTenure,
} from "@/flavors/mission/components/flight/live";
import { Trajectory } from "@/flavors/mission/components/flight/trajectory";
import { ManualHead } from "@/flavors/mission/components/site/manual-head";
import { Page } from "@/flavors/mission/components/site/page";
import { SceneSlot } from "@/flavors/mission/components/site/scene-slot";
import { Checklist } from "@/flavors/mission/components/ui/checklist";
import { Container } from "@/flavors/mission/components/ui/container";
import { ExternalLink } from "@/flavors/mission/components/ui/external-link";
import { RichText } from "@/flavors/mission/components/ui/rich-text";
import {
  activeAt,
  flightPlan,
  launchLabel,
  phaseSpan,
} from "@/flavors/mission/lib/flight";
import { boardFor } from "@/flavors/mission/lib/scene/poses";

import { sitePage } from "@/content/site";
import { getExperience, getProjects } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear, formatTenure } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

/*
 * This edition's own lede and title: here skills and education live on the
 * crew biography, and the nav names the page Experience.
 */
const page = {
  ...sitePage("/work"),
  title: "Experience",
  description:
    "Every phase of the flight, newest first: the dates, the terms, and what I built.",
};

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** A note as a sentence: it ends in a full stop. */
const sentence = (note: string) => (/[.!?]$/.test(note) ? note : `${note}.`);

/** The full trajectory, then a briefing for each phase, newest first. */
export default async function WorkPage() {
  const [experience, projects] = await Promise.all([
    getExperience(),
    getProjects(),
  ]);
  const today = new Date();
  const flight = flightPlan(experience, projects, today);
  const phaseOf = new Map(flight.phases.map((p) => [p.id, p]));
  const peak = Math.max(
    0,
    ...flight.phases.map((p) => activeAt(flight, p.a).length)
  );
  const briefings = [...flight.phases].reverse();
  const roles = new Map(experience.map((role) => [role.id, role]));

  return (
    <Page>
      <ManualHead
        section="3.0"
        job="Trajectory · phase briefings"
        title={page.title}
        lede={page.description}
        facts={[
          { label: "T-0", value: launchLabel(flight) },
          { label: "Phases", value: `${flight.phases.length} flown` },
          { label: "Most at once", value: `${peak} on board` },
          ...(flight.pre
            ? [
                {
                  label: "Pre-launch",
                  value: `${flight.pre.from} to ${flight.pre.to}`,
                },
              ]
            : []),
        ]}
      />

      {/* Fig. 2 is the page's spine: pinned while the briefings scroll under it, and flown by them. */}
      <div
        data-print="hide"
        className="sticky top-(--phone-nav-h) z-10 mt-8 border-b border-rule bg-ground pb-3"
      >
        <Container>
          <Trajectory
            flight={flight}
            band
            linkPhases
            aside={
              <SceneSlot
                route="work"
                board={boardFor(flight)}
                title="Orbits"
                caption="In phase at the cursor."
                stageClassName="aspect-square"
                mini
              />
            }
          />
        </Container>
      </div>
      <BriefingScrub
        phases={briefings.map((phase) => ({
          id: phase.id,
          mid: (phase.a + (phase.b ?? flight.now)) / 2,
        }))}
      />

      <Container
        as="section"
        aria-labelledby="briefings-heading"
        className="mt-4"
      >
        <h2 id="briefings-heading" className="sr-only">
          Phase briefings, newest first
        </h2>
        <ol>
          {briefings.map((phase) => {
            const role = roles.get(phase.id);
            if (!role) return null;
            return (
              <li
                key={role.id}
                id={role.id}
                className="grid scroll-mt-[20rem] gap-x-6 gap-y-6 border-b border-rule py-12 first:pt-8 lg:grid-cols-12"
              >
                <div className="lg:col-span-4">
                  <p className="flex items-center gap-3 label">
                    <b className="font-semibold text-signal">{phase.code}</b>
                    {phaseSpan(flight, phase)}
                    {phase.b === null ? (
                      <em className="text-signal not-italic">In flight</em>
                    ) : null}
                  </p>
                  <h3 className="mt-4 text-h2">{role.company}</h3>
                  <p className="mt-2 text-lg font-medium">{role.title}</p>
                  <Checklist
                    className="mt-6"
                    rows={[
                      {
                        label: "Dates",
                        value: `${formatMonthYear(role.startDate)} to ${role.endDate ? formatMonthYear(role.endDate) : "now"}`,
                      },
                      {
                        label: "Duration",
                        value: role.endDate ? (
                          formatTenure(role.startDate, role.endDate)
                        ) : (
                          <LiveTenure
                            start={role.startDate}
                            initial={formatTenure(role.startDate, today)}
                          />
                        ),
                      },
                      {
                        label: "Inclination",
                        value:
                          phase.b === null ? (
                            <LiveInclination
                              t0={flight.t0}
                              a={phase.a}
                              initial={phase.inc}
                            />
                          ) : (
                            `${phase.inc}°`
                          ),
                      },
                      {
                        label: "Terms",
                        value:
                          role.employmentNote ??
                          employmentLabels[role.employmentType],
                      },
                      {
                        label: "Station",
                        value: role.remote
                          ? `Remote, ${role.location}`
                          : role.location,
                      },
                    ]}
                  />
                  {role.companyUrl ? (
                    <p className="mt-3">
                      <ExternalLink
                        href={role.companyUrl}
                        className="inline-flex min-h-11 items-center text-sm font-medium"
                      >
                        {role.company}
                      </ExternalLink>
                    </p>
                  ) : null}
                </div>
                <div className="min-w-0 lg:col-span-7 lg:col-start-6">
                  {role.note ? (
                    <p className="font-display text-[clamp(1.375rem,1.1rem+0.8vw,1.875rem)] leading-tight font-bold tracking-[-0.02em]">
                      {role.note}
                    </p>
                  ) : null}
                  <RichText
                    value={role.body}
                    className="mt-5 text-[1.0625rem] leading-relaxed"
                  />
                  {role.highlights.length > 0 ? (
                    <ul className="mt-6 grid gap-2.5">
                      {role.highlights.map((highlight) => (
                        <li
                          key={highlight}
                          className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2 leading-snug"
                        >
                          <span
                            aria-hidden
                            className="mt-2 size-1.5 bg-signal"
                          />
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {role.continuedFrom || role.continuedInto ? (
                    <p className="mt-6 text-sm text-ink-soft">
                      {role.continuedFrom ? (
                        <>
                          Transfer from{" "}
                          <a
                            href={`#${role.continuedFrom.id}`}
                            className="rule-link text-ink"
                          >
                            {phaseOf.get(role.continuedFrom.id)?.code ?? ""}{" "}
                            {role.continuedFrom.company}
                          </a>
                          .
                          {role.continuedFrom.note
                            ? ` ${sentence(role.continuedFrom.note)}`
                            : ""}{" "}
                        </>
                      ) : null}
                      {role.continuedInto ? (
                        <>
                          Transfer to{" "}
                          <a
                            href={`#${role.continuedInto.id}`}
                            className="rule-link text-ink"
                          >
                            {phaseOf.get(role.continuedInto.id)?.code ?? ""}{" "}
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
                    <p className="mt-2 label">Phase ended: {role.endNote}</p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
        <p className="mt-8 text-ink-soft">
          Skills and training are in the{" "}
          <Link href="/about" className="rule-link text-ink">
            crew dossier
          </Link>
          .
        </p>
      </Container>
    </Page>
  );
}
