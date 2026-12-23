import * as React from "react";
import { Container } from "@/flavors/device/components/ui/container";
import { publicHost } from "@/flavors/device/lib/public-host";
import { cn } from "@/flavors/device/lib/utils";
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
    <section
      className={cn("border-t-2 border-current pt-3 print:pt-1.5", className)}
    >
      <h2 className="font-mono text-[0.8125rem] font-medium tracking-[0.14em] uppercase print:text-[8.5pt]">
        {title}
      </h2>
      <div className="mt-4 print:mt-1.5">{children}</div>
    </section>
  );
}

/**
 * The spec sheet: the resume as a product datasheet, one clean white sheet
 * in both finishes, black on white on paper. The real name heads it, as a
 * resume must; the unit's designation only labels the sheet.
 */
export function ResumeDocument({
  profile,
  experience,
  projects,
  skills,
  education,
  model,
}: ResumeData & { model: string }) {
  const host = publicHost(site.url);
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
        <p className="label">A4 spec sheet, prints to one page</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {profile.resumeUrl ? (
            <a
              href={safeHref(profile.resumeUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center font-medium underline decoration-signal underline-offset-[0.2em]"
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
          "datasheet",
          "grid gap-8 rounded-[10px] bg-[#fbfbf9] px-5 py-8 text-[#141414] shadow-unit sm:px-12 sm:py-12 print:gap-2.5"
        )}
      >
        <header className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end print:gap-2.5">
          <p className="flex items-center justify-between gap-4 border-b-2 border-current pb-2 font-mono text-[0.75rem] tracking-[0.08em] uppercase sm:col-span-2 print:pb-1 print:text-[8pt]">
            <span className="flex items-center gap-2">
              <span
                aria-hidden
                className="inline-block size-2.5 rounded-full bg-[#ff4f00] print:bg-black"
              />
              Datasheet
            </span>
            <span>{model}</span>
          </p>
          <div>
            <h2 className="text-[2.75rem] leading-none tracking-[-0.04em] sm:text-[3.5rem] print:text-[24pt]">
              {profile.name}
            </h2>
            <p className="mt-3 text-lead font-medium print:mt-1 print:text-[10.5pt] print:leading-snug">
              {profile.headline}
            </p>
          </div>
          <ul className="grid gap-0.5 font-mono text-[0.8125rem] tracking-[0.06em] sm:text-right print:gap-0 print:text-[8pt] print:tracking-[0.02em]">
            {contact.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="max-w-[70ch] text-sm leading-relaxed sm:col-span-2 print:max-w-none print:text-[9.5pt] print:leading-snug">
            {toPlainText(profile.bio)}
          </p>
        </header>

        {experience.length > 0 ? (
          <Part title="Experience">
            <ol className="grid gap-5 print:gap-1.5">
              {experience.map((role) => (
                <li
                  key={role.id}
                  className={cn(
                    "print-keep",
                    "grid gap-1 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6",
                    // On paper the dates stand at the right of the title, a line saved per role.
                    "print:grid-cols-[minmax(0,1fr)_auto] print:gap-x-6 print:gap-y-0"
                  )}
                >
                  <p className="font-mono text-[0.8125rem] leading-snug tracking-[0.06em] print:order-2 print:text-right print:text-[8pt] print:tracking-[0.02em]">
                    {dates(role.startDate, role.endDate)}
                    <br />
                    <span className="opacity-75">
                      {formatTenure(role.startDate, role.endDate ?? new Date())}
                    </span>
                  </p>
                  <div>
                    <h3 className="text-base font-medium tracking-[-0.01em] print:text-[10pt] print:leading-tight">
                      {role.title}, {role.company}
                    </h3>
                    <p className="font-mono text-[0.75rem] tracking-[0.06em] opacity-75 print:text-[8pt] print:tracking-[0.02em]">
                      {role.employmentNote ??
                        employmentLabels[role.employmentType]}
                      {role.remote ? " / Remote" : ` / ${role.location}`}
                    </p>
                    {role.highlights.length > 0 ? (
                      <ul className="mt-2 grid list-disc gap-1 pl-4 text-sm leading-snug print:mt-1 print:block print:columns-2 print:gap-x-8 print:text-[9.25pt] print:[&>li]:break-inside-avoid">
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
            <ul className="grid gap-3 sm:grid-cols-2 print:gap-x-8 print:gap-y-1.5">
              {projects.map((project) => (
                <li key={project.id}>
                  <h3 className="text-base font-medium tracking-[-0.01em] print:text-[10pt] print:leading-tight">
                    {project.name}{" "}
                    <span className="font-mono text-[0.75rem] font-medium tracking-[0.06em] opacity-75 print:text-[8pt]">
                      {project.year ?? null}
                    </span>
                  </h3>
                  <p className="text-sm leading-snug print:text-[9.25pt]">
                    {project.tagline}
                  </p>
                  <p className="font-mono text-[0.75rem] tracking-[0.06em] opacity-75 print:text-[8pt] print:tracking-[0.02em]">
                    {project.stack.slice(0, 5).join(", ")}
                  </p>
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        {skills.length > 0 ? (
          <Part title="Skills" className="print-keep">
            <dl className="grid gap-1.5 text-sm leading-snug sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-6 print:grid-cols-[8.5rem_minmax(0,1fr)] print:gap-x-4 print:gap-y-0 print:text-[9.25pt]">
              {skills.map((group) => (
                <React.Fragment key={group.id}>
                  <dt className="font-medium">{group.title}</dt>
                  <dd className="mb-2 sm:mb-0 print:mb-0">
                    {group.items.join(", ")}
                  </dd>
                </React.Fragment>
              ))}
            </dl>
          </Part>
        ) : null}

        {education.length > 0 ? (
          <Part title="Education" className="print-keep">
            <ul className="grid gap-2 text-sm leading-snug print:gap-0.5 print:text-[9.25pt]">
              {education.map((entry) => (
                <li
                  key={entry.id}
                  className="grid gap-x-6 sm:grid-cols-[11rem_minmax(0,1fr)] print:grid-cols-[8.5rem_minmax(0,1fr)] print:gap-x-4"
                >
                  <span className="font-mono text-[0.8125rem] tracking-[0.06em] print:text-[8pt] print:tracking-[0.02em]">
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
          <p className="border-t border-current/20 pt-4 text-sm print:pt-2 print:text-[9.25pt]">
            {profile.resumeNote}
          </p>
        ) : null}
        {host ? (
          <p className="font-mono text-[0.75rem] tracking-[0.06em] opacity-70 print:text-[8pt]">
            {host}
          </p>
        ) : null}
      </article>
    </Container>
  );
}
