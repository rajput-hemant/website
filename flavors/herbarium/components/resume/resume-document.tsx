import * as React from "react";
import { Container } from "@/flavors/herbarium/components/ui/container";
import { anchorOf } from "@/flavors/herbarium/lib/card-index";
import { cn } from "@/flavors/herbarium/lib/utils";
import { toPlainText } from "@portabletext/toolkit";

import { site } from "@/content/site";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear, formatTenure } from "@/lib/format";
import { hostedResumeLabel } from "@/lib/resume/hosted-resume";
import type { ResumeData } from "@/lib/resume/load";
import { safeHref } from "@/lib/safe-href";

import { PrintButton } from "./print-button";

/** The site's host, only when it is a public one: never a local or loopback address. */
const publicHost = (() => {
  try {
    const host = new URL(site.url).hostname;
    return /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(host) ? null : host;
  } catch {
    return null;
  }
})();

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
    <section
      className={cn("border-t-2 border-current pt-3 print:pt-1.5", className)}
    >
      <h2 className="font-mono text-[0.8125rem] tracking-[0.14em] uppercase">
        {title}
      </h2>
      <div className="mt-4 print:mt-1.5">{children}</div>
    </section>
  );
}

/**
 * The curriculum vitae: the resume on one clean sheet of rag paper in both
 * themes, black on white on paper. The real name heads it, as a resume must.
 */
export function ResumeDocument({
  profile,
  experience,
  projects,
  skills,
  education,
}: ResumeData) {
  const contact = [
    profile.location,
    profile.email,
    ...profile.links
      .filter((link) => ["GitHub", "LinkedIn", "Website"].includes(link.label))
      .map((link) => link.url.replace(/^https?:\/\/(www\.)?/, "")),
  ];
  return (
    <Container className="mt-12 print:mt-0">
      <div
        data-print="hide"
        className="flex flex-wrap items-center justify-between gap-4 pb-6"
      >
        <p className="label">A4 curriculum vitae, prints to one page</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {profile.resumeUrl ? (
            <a
              href={safeHref(profile.resumeUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center underline decoration-accent underline-offset-[0.2em]"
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
          "vitae",
          "grid gap-8 bg-[#fbfaf5] px-5 py-8 text-[#1f2620] shadow-sheet sm:px-12 sm:py-12 print:gap-2"
        )}
      >
        <header className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end print:grid-cols-1 print:gap-y-1.5">
          <div>
            <h2 className="text-[2.75rem] leading-none tracking-[-0.02em] sm:text-[3.5rem] print:text-[2.1rem]">
              {profile.name}
            </h2>
            <p className="mt-3 text-lead print:mt-1.5 print:text-[1.1rem]">
              {profile.headline}
            </p>
          </div>
          <ul className="grid gap-0.5 font-mono text-[0.8125rem] tracking-[0.06em] sm:text-right print:flex print:flex-wrap print:gap-x-5 print:gap-y-0 print:text-left">
            {contact.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="max-w-[70ch] text-sm leading-relaxed sm:col-span-2 print:col-span-1 print:max-w-none print:leading-snug">
            {toPlainText(profile.bio)}
          </p>
        </header>

        {experience.length > 0 ? (
          <Part title="Experience">
            <ol className="grid gap-5 print:gap-1.5">
              {experience.map((role) => (
                <li
                  key={role.id}
                  id={anchorOf("station", role.id)}
                  className={cn(
                    "print-keep",
                    "grid gap-1 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6 print:grid-cols-[11rem_minmax(0,1fr)] print:gap-4"
                  )}
                >
                  <p className="font-mono text-[0.8125rem] leading-snug tracking-[0.06em]">
                    {dates(role.startDate, role.endDate)}
                    <br />
                    <span className="opacity-75">
                      {formatTenure(role.startDate, role.endDate ?? new Date())}
                    </span>
                  </p>
                  <div>
                    <h3 className="text-base tracking-[-0.01em]">
                      {role.title}, {role.company}
                    </h3>
                    <p className="font-mono text-[0.75rem] tracking-[0.06em] opacity-75 print:text-[0.8125rem]">
                      {role.employmentNote ??
                        employmentLabels[role.employmentType]}
                      {role.remote ? " / Remote" : ` / ${role.location}`}
                    </p>
                    {role.highlights.length > 0 ? (
                      <ul className="mt-2 grid list-disc gap-1 pl-4 text-sm leading-snug print:mt-0.5 print:grid-cols-2 print:gap-x-6 print:gap-y-0">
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
          <Part title="Selected projects" className="print-keep">
            <ul className="grid gap-3 sm:grid-cols-2 print:grid-cols-2 print:gap-x-6 print:gap-y-1">
              {projects.map((project) => (
                <li key={project.id} id={anchorOf("specimen", project.id)}>
                  <h3 className="text-base tracking-[-0.01em]">
                    {project.name}{" "}
                    <span className="font-mono text-[0.75rem] tracking-[0.06em] opacity-75 print:text-[0.8125rem]">
                      {project.year ?? null}
                    </span>
                  </h3>
                  <p className="text-sm leading-snug">{project.tagline}</p>
                  <p className="font-mono text-[0.75rem] tracking-[0.06em] opacity-75 print:text-[0.8125rem]">
                    {project.stack.slice(0, 5).join(", ")}
                  </p>
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        {skills.length > 0 ? (
          <Part title="Skills" className="print-keep">
            <dl className="grid gap-1.5 text-sm leading-snug sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-6 print:grid-cols-[5.75rem_minmax(0,1fr)] print:gap-x-4 print:gap-y-0.5">
              {skills.map((group) => (
                <React.Fragment key={group.id}>
                  <dt id={anchorOf("kit", group.id)} className="font-medium">
                    {group.title}
                  </dt>
                  <dd className="mb-2 sm:mb-0">{group.items.join(", ")}</dd>
                </React.Fragment>
              ))}
            </dl>
          </Part>
        ) : null}

        {education.length > 0 ? (
          <Part title="Education" className="print-keep">
            <ul className="grid gap-2 text-sm leading-snug print:gap-0.5">
              {education.map((entry) => (
                <li
                  key={entry.id}
                  id={anchorOf("schooling", entry.id)}
                  className="grid gap-x-6 sm:grid-cols-[11rem_minmax(0,1fr)] print:grid-cols-[11rem_minmax(0,1fr)] print:gap-x-4"
                >
                  <span className="font-mono text-[0.8125rem] tracking-[0.06em]">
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
          <p className="border-t border-current/20 pt-4 text-sm print:pt-1.5">
            {profile.resumeNote}
          </p>
        ) : null}
        {publicHost ? (
          <p className="font-mono text-[0.75rem] tracking-[0.06em] opacity-70 print:text-[0.8125rem]">
            {publicHost}
          </p>
        ) : null}
      </article>
    </Container>
  );
}
