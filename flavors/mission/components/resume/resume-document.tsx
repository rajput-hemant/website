import * as React from "react";
import { LiveTenure } from "@/flavors/mission/components/flight/live";
import { Container } from "@/flavors/mission/components/ui/container";
import { cn } from "@/flavors/mission/lib/utils";
import { toPlainText } from "@portabletext/toolkit";

import { site } from "@/content/site";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear, formatTenure } from "@/lib/format";
import { publicHost } from "@/lib/public-host";
import { hostedResumeLabel } from "@/lib/resume/hosted-resume";
import type { ResumeData } from "@/lib/resume/load";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";

import { PrintButton } from "./print-button";

const dates = (start: string, end?: string) =>
  `${formatMonthYear(start)} to ${end ? formatMonthYear(end) : "now"}`;

function Part({
  title,
  className,
  children,
}: {
  title: string;
  className?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("border-t border-current pt-3", className)}>
      <h2 className="font-mono text-[0.75rem] font-medium tracking-[0.1em] uppercase">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/**
 * The crew record: the resume on one clean sheet in one ink, in both themes,
 * black on white on paper. The real name heads it, as a resume must. On
 * screen the plan's furniture rides along (the crew patch as letterhead,
 * phase codes and mission designations against their entries, a title
 * block at the foot); print drops it.
 */
export type SheetMarks = {
  /** Phase code by role id, `PH-3`. */
  phases: ReadonlyMap<string, string>;
  /** Mission designation by project id, `LP-23`. */
  missions: ReadonlyMap<string, string>;
  /** The crew patch, as the letterhead mark. */
  patch: React.ReactNode;
  /** The title block's cells, label then value. */
  block: readonly { label: string; value: string }[];
};

/** A plan code set in the sheet's margin on screen; print keeps one ink and drops it. */
function Mark({ children }: { children: React.ReactNode }) {
  return (
    <span
      data-print="hide"
      className="mr-2 font-mono text-[0.6875rem] font-semibold tracking-[0.04em] text-[#b3241a]"
    >
      {children}
    </span>
  );
}

export function ResumeDocument({
  profile,
  experience,
  projects,
  skills,
  education,
  marks,
}: ResumeData & { marks?: SheetMarks | undefined }) {
  const host = publicHost(site.url);
  const contact = [
    profile.location,
    profile.email,
    ...profile.links
      .filter((link) => ["GitHub", "LinkedIn", "Website"].includes(link.label))
      .map((link) => link.url.replace(/^https?:\/\/(www\.)?/, "")),
  ];
  return (
    <Container className="mt-12 print:mt-0 print:px-0">
      <div
        data-print="hide"
        className="flex flex-wrap items-center justify-between gap-4 pb-6"
      >
        <p className="label">One ink, prints to one A4 or Letter page</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {profile.resumeUrl ? (
            <a
              href={safeHref(profile.resumeUrl)}
              target="_blank"
              rel={EXTERNAL_REL}
              className="rule-link inline-flex min-h-11 items-center font-medium"
            >
              Also on {hostedResumeLabel(profile.resumeUrl)}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : null}
          <PrintButton />
        </div>
      </div>
      <article
        style={{ colorScheme: "light" }}
        className={cn(
          "crew-record",
          "grid gap-8 rounded-none bg-[#fbfbf9] px-5 py-8 text-[#121417] shadow-card [--color-ink-soft:#474c54] sm:px-12 sm:py-12"
        )}
      >
        <header className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-start">
          <div>
            <h2 className="text-[2.75rem] leading-none tracking-[-0.01em] sm:text-[3.5rem]">
              {profile.name}
            </h2>
            <p className="mt-3 text-lg font-medium">{profile.headline}</p>
          </div>
          <div className="grid gap-3 sm:justify-items-end">
            {marks ? (
              <div
                data-print="hide"
                aria-hidden
                className="size-16 [--color-ground:#fbfbf9] [--color-ink-faint:#5c626b] [--color-ink-soft:#474c54] [--color-ink:#121417] [--color-signal:#b3241a] max-sm:hidden"
              >
                {marks.patch}
              </div>
            ) : null}
            <ul className="grid gap-0.5 font-mono text-[0.75rem] sm:text-right">
              {contact.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          <p className="max-w-[70ch] text-sm leading-relaxed sm:col-span-2">
            {toPlainText(profile.bio)}
          </p>
        </header>

        {experience.length > 0 ? (
          <Part title="Experience">
            <ol className="grid gap-5">
              {experience.map((role) => (
                <li
                  key={role.id}
                  className={cn(
                    "keep-together",
                    "grid gap-1 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6"
                  )}
                >
                  <p className="font-mono text-[0.75rem] leading-snug">
                    {marks?.phases.get(role.id) ? (
                      <>
                        <Mark>{marks.phases.get(role.id)}</Mark>
                        <br data-print="hide" />
                      </>
                    ) : null}
                    {dates(role.startDate, role.endDate)}
                    <br />
                    <span className="opacity-75">
                      {role.endDate ? (
                        formatTenure(role.startDate, role.endDate)
                      ) : (
                        <LiveTenure
                          start={role.startDate}
                          initial={formatTenure(role.startDate, new Date())}
                        />
                      )}
                    </span>
                  </p>
                  <div>
                    <h3 className="text-base font-semibold tracking-[-0.01em]">
                      {role.title}, {role.company}
                    </h3>
                    <p className="font-mono text-[0.6875rem] opacity-75">
                      {role.employmentNote ??
                        employmentLabels[role.employmentType]}
                      {role.remote ? " / Remote" : ` / ${role.location}`}
                    </p>
                    {role.highlights.length > 0 ? (
                      <ul className="mt-2 grid list-disc gap-1 pl-4 text-sm leading-snug">
                        {role.highlights.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </Part>
        ) : null}

        {projects.length > 0 ? (
          <Part title="Selected projects" className="keep-together">
            <ul className="grid gap-3 sm:grid-cols-2">
              {projects.map((project) => (
                <li key={project.id}>
                  <h3 className="text-base font-semibold tracking-[-0.01em]">
                    {marks?.missions.get(project.id) ? (
                      <Mark>{marks.missions.get(project.id)}</Mark>
                    ) : null}
                    {project.name}{" "}
                    <span className="font-mono text-[0.6875rem] font-medium opacity-75">
                      {project.year ?? null}
                    </span>
                  </h3>
                  <p className="text-sm leading-snug">{project.tagline}</p>
                  <p className="font-mono text-[0.6875rem] opacity-75">
                    {project.stack.slice(0, 5).join(", ")}
                  </p>
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        {skills.length > 0 ? (
          <Part title="Skills" className="keep-together">
            <dl className="grid gap-1.5 text-sm leading-snug sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-6">
              {skills.map((group) => (
                <React.Fragment key={group.id}>
                  <dt className="font-semibold">{group.title}</dt>
                  <dd className="mb-2 sm:mb-0">{group.items.join(", ")}</dd>
                </React.Fragment>
              ))}
            </dl>
          </Part>
        ) : null}

        {education.length > 0 ? (
          <Part title="Education" className="keep-together">
            <ul className="grid gap-2 text-sm leading-snug">
              {education.map((entry) => (
                <li
                  key={entry.id}
                  className="grid gap-x-6 sm:grid-cols-[11rem_minmax(0,1fr)]"
                >
                  <span className="font-mono text-[0.75rem]">
                    {entry.startYear
                      ? `${entry.startYear} to ${entry.endYear}`
                      : entry.endYear}
                  </span>
                  <span>
                    <b className="font-semibold">{entry.degree}</b>,{" "}
                    {entry.institution}
                    {entry.score ? `, ${entry.score}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        {profile.resumeNote ? (
          <p className="border-t border-current/20 pt-4 text-sm">
            {profile.resumeNote}
          </p>
        ) : null}
        {marks ? (
          <dl
            data-print="hide"
            className="grid grid-cols-2 border border-current/40 font-mono text-[0.625rem] tracking-[0.06em] uppercase sm:grid-cols-4"
          >
            {[
              ...marks.block,
              ...(host ? [{ label: "Copy", value: host }] : []),
            ].map((cell) => (
              <div
                key={cell.label}
                className="border-current/40 px-2.5 py-1.5 not-last:border-r max-sm:nth-2:border-r-0 max-sm:nth-[n+3]:border-t"
              >
                <dt className="opacity-70">{cell.label}</dt>
                <dd className="font-semibold">{cell.value}</dd>
              </div>
            ))}
          </dl>
        ) : host ? (
          <p
            data-print="hide"
            className="font-mono text-[0.6875rem] opacity-70"
          >
            {host}
          </p>
        ) : null}
      </article>
    </Container>
  );
}
