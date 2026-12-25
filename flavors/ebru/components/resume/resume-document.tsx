import * as React from "react";
import { Container } from "@/flavors/ebru/components/ui/container";
import { publicHost } from "@/flavors/ebru/lib/host";
import { cn } from "@/flavors/ebru/lib/utils";
import { toPlainText } from "@portabletext/toolkit";

import { site } from "@/content/site";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear, formatTenure } from "@/lib/format";
import { hostedResumeLabel } from "@/lib/resume/hosted-resume";
import type { ResumeData } from "@/lib/resume/load";
import { safeHref } from "@/lib/safe-href";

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
    <section className={cn("border-t-2 border-current pt-3", className)}>
      <h2 className="text-[0.8125rem] font-medium tracking-[0.14em] uppercase">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/**
 * The sheet's own line: what it is, where else it is kept, and its print
 * button. Over the sheet, or (the resume page) at the foot of its heading,
 * so the sheet itself starts sooner.
 */
export function ResumeBar({
  resumeUrl,
  className,
}: {
  resumeUrl?: string | undefined;
  className?: string;
}) {
  return (
    <div
      data-print="hide"
      className={cn(
        "flex flex-wrap items-center justify-between gap-4",
        className
      )}
    >
      <p className="label">An A4 sheet, ready to print</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {resumeUrl ? (
          <a
            href={safeHref(resumeUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center font-medium underline decoration-accent underline-offset-[0.2em]"
          >
            Also on {hostedResumeLabel(resumeUrl)}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : null}
        <PrintButton />
      </div>
    </div>
  );
}

/**
 * The curriculum vitae: the resume on one clean sheet of paper in both
 * themes, black on white on paper. The real name heads it, as a resume must.
 */
export function ResumeDocument({
  profile,
  experience,
  projects,
  skills,
  education,
  bar = true,
}: ResumeData & {
  /** The sheet's line over it; off where the page sets it elsewhere. */
  bar?: boolean;
}) {
  const contact = [
    profile.location,
    profile.email,
    ...profile.links
      .filter((link) => ["GitHub", "LinkedIn", "Website"].includes(link.label))
      .map((link) => link.url.replace(/^https?:\/\/(www\.)?/, "")),
  ];
  const host = publicHost(site.url);
  return (
    <Container
      className={cn(bar ? "mt-12" : "mt-8 lg:mt-6", "print:mt-0 print:px-0")}
    >
      {bar ? (
        <ResumeBar resumeUrl={profile.resumeUrl} className="pb-6" />
      ) : null}
      <article
        style={{ colorScheme: "light" }}
        className={cn(
          "eb-cv",
          "grid gap-8 bg-[#fbf8f4] px-5 py-8 text-[#1c1715] sm:px-12 sm:py-12"
        )}
      >
        <header className="eb-cv-head grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <h2 className="text-[2.75rem] leading-none tracking-[-0.04em] sm:text-[3.5rem]">
              {profile.name}
            </h2>
            <p className="mt-3 text-lead font-medium">{profile.headline}</p>
          </div>
          <ul className="grid gap-0.5 text-[0.8125rem] tracking-[0.06em] sm:text-right">
            {contact.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="max-w-[70ch] text-sm leading-relaxed sm:col-span-2">
            {toPlainText(profile.bio)}
          </p>
        </header>

        {experience.length > 0 ? (
          <Part title="Experience" className="eb-cv-xp">
            <ol className="grid gap-5">
              {experience.map((role) => (
                <li
                  key={role.id}
                  className={cn(
                    "print-keep",
                    "eb-cv-role grid gap-1 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6"
                  )}
                >
                  <p className="text-[0.8125rem] leading-snug tracking-[0.06em]">
                    {dates(role.startDate, role.endDate)}
                    <br />
                    <span className="eb-cv-tenure opacity-75">
                      {formatTenure(role.startDate, role.endDate ?? new Date())}
                    </span>
                  </p>
                  <div>
                    <h3 className="text-base font-medium tracking-[-0.01em]">
                      {role.title}, {role.company}
                    </h3>
                    <p className="text-[0.75rem] tracking-[0.06em] opacity-75">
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
          <Part title="Selected projects" className="eb-cv-projects print-keep">
            <ul className="eb-cv-project-list grid gap-3 sm:grid-cols-2">
              {projects.map((project) => (
                <li key={project.id}>
                  <h3 className="text-base font-medium tracking-[-0.01em]">
                    {project.name}{" "}
                    <span className="text-[0.75rem] font-medium tracking-[0.06em] opacity-75">
                      {project.year ?? null}
                    </span>
                  </h3>
                  <p className="text-sm leading-snug">{project.tagline}</p>
                  <p className="text-[0.75rem] tracking-[0.06em] opacity-75">
                    {project.stack.slice(0, 5).join(", ")}
                  </p>
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        {skills.length > 0 ? (
          <Part title="Skills" className="eb-cv-skills print-keep">
            <dl className="eb-cv-skill-list grid gap-1.5 text-sm leading-snug sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-6">
              {skills.map((group) => (
                <React.Fragment key={group.id}>
                  <dt className="font-medium">{group.title}</dt>
                  <dd className="mb-2 sm:mb-0">{group.items.join(", ")}</dd>
                </React.Fragment>
              ))}
            </dl>
          </Part>
        ) : null}

        {education.length > 0 ? (
          <Part title="Education" className="eb-cv-edu print-keep">
            <ul className="grid gap-2 text-sm leading-snug">
              {education.map((entry) => (
                <li
                  key={entry.id}
                  className="eb-cv-entry grid gap-x-6 sm:grid-cols-[11rem_minmax(0,1fr)]"
                >
                  <span className="text-[0.8125rem] tracking-[0.06em]">
                    {entry.startYear
                      ? `${entry.startYear} to ${entry.endYear}`
                      : entry.endYear}
                  </span>
                  <span>
                    <b className="font-medium">{entry.degree}</b>,{" "}
                    {entry.institution}
                    {entry.score ? `, ${entry.score}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        {profile.resumeNote ? (
          <p className="eb-cv-note border-t border-current/20 pt-4 text-sm">
            {profile.resumeNote}
          </p>
        ) : null}
        {host ? (
          <p className="eb-cv-host text-[0.75rem] tracking-[0.06em] opacity-70">
            {host}
          </p>
        ) : null}
      </article>
    </Container>
  );
}
