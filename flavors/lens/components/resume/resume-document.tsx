import * as React from "react";
import { Container } from "@/flavors/lens/components/ui/container";
import { cn } from "@/flavors/lens/lib/utils";
import { toPlainText } from "@portabletext/toolkit";

import { getSiteIdentity } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear, formatTenure } from "@/lib/format";
import { hostedResumeLabel } from "@/lib/resume/hosted-resume";
import type { ResumeData } from "@/lib/resume/load";
import { safeHref } from "@/lib/safe-href";

import { PrintButton } from "./print-button";

/** The site's host, only when it is a public one: never a local or loopback address. */
function publicHost(url: string): string | null {
  try {
    const host = new URL(url).hostname;
    return /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(host) ? null : host;
  } catch {
    return null;
  }
}

const dates = (start: string, end?: string) =>
  `${formatMonthYear(start)} to ${end ? formatMonthYear(end) : "now"}`;

const mono =
  "font-mono text-[0.75rem] leading-snug tracking-[0.04em] print:text-[0.85rem]";

function Part({
  index,
  title,
  className,
  children,
}: {
  index: number;
  title: string;
  className?: string | undefined;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "grid gap-3 border-t border-current/25 pt-3 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6 print:grid-cols-[6rem_minmax(0,1fr)] print:gap-4 print:pt-2",
        className
      )}
    >
      <h2 className={cn(mono, "uppercase")}>
        <span className="opacity-60">{String(index).padStart(2, "0")}</span>{" "}
        {title}
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/**
 * The data sheet: the resume set like a glass maker's catalogue page, on
 * white paper in both themes and black on white in print. The real name
 * heads it, as a resume must.
 */
export async function ResumeDocument({
  profile,
  experience,
  projects,
  skills,
  education,
}: ResumeData) {
  const site = await getSiteIdentity();
  const host = publicHost(site.url);
  const contact = [
    profile.location,
    profile.email,
    ...profile.links
      .filter((link) => ["GitHub", "LinkedIn", "Website"].includes(link.label))
      .map((link) => link.url.replace(/^https?:\/\/(www\.)?/, "")),
  ];
  const parts = [
    experience.length > 0,
    projects.length > 0,
    skills.length > 0,
    education.length > 0,
  ];
  const indexOf = (part: number) =>
    parts.slice(0, part + 1).filter(Boolean).length;
  return (
    <Container className="mt-12 pb-section print:mt-0 print:pb-0">
      <div
        data-print="hide"
        className="flex flex-wrap items-center justify-between gap-4 pb-6"
      >
        <p className="micro">A4 data sheet, prints to one page</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {profile.resumeUrl ? (
            <a
              href={safeHref(profile.resumeUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center text-sm underline decoration-line-strong underline-offset-[0.28em] fine:hover:text-beam"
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
        className="data-sheet grid gap-9 rounded-[4px] bg-[#fcfcfb] px-5 py-8 text-[#131518] shadow-lift sm:px-14 sm:py-14"
      >
        <header className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end print:gap-3">
          <div>
            <p className={cn(mono, "uppercase opacity-60")}>Data sheet</p>
            <h2 className="mt-4 text-[2.75rem] leading-[0.95] font-light tracking-[-0.045em] sm:text-[4rem] print:mt-2 print:text-[2.6rem]">
              {profile.name}
            </h2>
            <p className="mt-3 text-lead print:mt-1.5 print:text-[1.125rem]">
              {profile.headline}
            </p>
          </div>
          <ul className={cn(mono, "grid gap-0.5 sm:text-right")}>
            {contact.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="max-w-[72ch] text-sm leading-relaxed sm:col-span-2 print:max-w-none print:leading-snug">
            {toPlainText(profile.bio)}
          </p>
        </header>

        {parts[0] ? (
          <Part index={indexOf(0)} title="Experience">
            <ol className="grid gap-5 print:gap-2">
              {experience.map((role) => (
                <li
                  key={role.id}
                  className="print-keep grid gap-1 sm:grid-cols-[minmax(0,1fr)_10rem] sm:gap-6 print:grid-cols-[minmax(0,1fr)_11.5rem]"
                >
                  <div>
                    <h3 className="text-base font-medium tracking-[-0.01em]">
                      {role.title}, {role.company}
                    </h3>
                    <p className={cn(mono, "opacity-70")}>
                      {role.employmentNote ??
                        employmentLabels[role.employmentType]}
                      {role.remote ? " / Remote" : ` / ${role.location}`}
                    </p>
                    {role.highlights.length > 0 ? (
                      <ul className="mt-2 grid list-disc gap-1 pl-4 text-sm leading-snug print:mt-1 print:block print:columns-2 print:gap-x-8 print:[&>li]:break-inside-avoid">
                        {role.highlights.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  <p className={cn(mono, "sm:order-first sm:hidden")}>
                    {dates(role.startDate, role.endDate)}
                  </p>
                  <p className={cn(mono, "hidden sm:block sm:text-right")}>
                    {dates(role.startDate, role.endDate)}
                    <br />
                    <span className="opacity-60">
                      {formatTenure(role.startDate, role.endDate ?? new Date())}
                    </span>
                  </p>
                </li>
              ))}
            </ol>
          </Part>
        ) : null}

        {parts[1] ? (
          <Part
            index={indexOf(1)}
            title="Selected projects"
            className="print-keep"
          >
            <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2 print:gap-y-2">
              {projects.map((project) => (
                <li key={project.id}>
                  <h3 className="text-base font-medium tracking-[-0.01em]">
                    {project.name}{" "}
                    <span className={cn(mono, "opacity-60")}>
                      {project.year ?? null}
                    </span>
                  </h3>
                  <p className="text-sm leading-snug">{project.tagline}</p>
                  <p className={cn(mono, "mt-0.5 opacity-70")}>
                    {project.stack.slice(0, 5).join(", ")}
                  </p>
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        {parts[2] ? (
          <Part index={indexOf(2)} title="Skills" className="print-keep">
            <dl className="grid gap-1.5 text-sm leading-snug sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-6 print:grid-cols-[6.5rem_minmax(0,1fr)] print:gap-y-1">
              {skills.map((group) => (
                <React.Fragment key={group.id}>
                  <dt className="font-medium">{group.title}</dt>
                  <dd className="mb-2 sm:mb-0">{group.items.join(", ")}</dd>
                </React.Fragment>
              ))}
            </dl>
          </Part>
        ) : null}

        {parts[3] ? (
          <Part index={indexOf(3)} title="Education" className="print-keep">
            <ul className="grid gap-2 text-sm leading-snug">
              {education.map((entry) => (
                <li
                  key={entry.id}
                  className="grid gap-x-6 sm:grid-cols-[minmax(0,1fr)_10rem] print:grid-cols-[minmax(0,1fr)_11.5rem]"
                >
                  <span>
                    <b className="font-medium">{entry.degree}</b>,{" "}
                    {entry.institution}
                    {entry.score ? `, ${entry.score}` : ""}
                  </span>
                  <span className={cn(mono, "sm:text-right")}>
                    {entry.startYear
                      ? `${entry.startYear} to ${entry.endYear}`
                      : entry.endYear}
                  </span>
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        {profile.resumeNote ? (
          <p className="border-t border-current/25 pt-4 text-sm">
            {profile.resumeNote}
          </p>
        ) : null}
        {host ? <p className={cn(mono, "opacity-60")}>{host}</p> : null}
      </article>
    </Container>
  );
}
