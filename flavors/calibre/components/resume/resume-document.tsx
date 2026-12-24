import * as React from "react";
import { Container } from "@/flavors/calibre/components/ui/container";
import { cn } from "@/flavors/calibre/lib/utils";
import { toPlainText } from "@portabletext/toolkit";

import { site } from "@/content/site";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear, formatTenure } from "@/lib/format";
import { publicHost } from "@/lib/public-host";
import { hostedResumeLabel } from "@/lib/resume/hosted-resume";
import type { ResumeData } from "@/lib/resume/load";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";

import { PrintButton } from "./print-button";
import { PrintFit } from "./print-fit";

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
      <h2 className="font-spec text-[0.8125rem] font-medium tracking-[0.14em] uppercase">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** The seal: the bezel drawn small, sixty marks round a ring. Decorative. */
function Seal() {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      focusable="false"
      className="cert-seal size-20 shrink-0 sm:size-24"
    >
      <circle
        cx="50"
        cy="50"
        r="48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <circle
        cx="50"
        cy="50"
        r="33"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.8"
      />
      {Array.from({ length: 60 }, (_, i) => {
        const a = (i / 60) * Math.PI * 2;
        const r0 = i % 5 === 0 ? 37 : 41;
        return (
          <line
            key={i}
            x1={50 + Math.sin(a) * r0}
            y1={50 - Math.cos(a) * r0}
            x2={50 + Math.sin(a) * 45}
            y2={50 - Math.cos(a) * 45}
            stroke="currentColor"
            strokeWidth={i % 5 === 0 ? 1.6 : 0.6}
          />
        );
      })}
      <text
        x="50"
        y="47"
        textAnchor="middle"
        fontSize="9"
        fontStyle="italic"
        className="font-display-italic"
        fill="currentColor"
      >
        Certified
      </text>
      <text
        x="50"
        y="60"
        textAnchor="middle"
        fontSize="6"
        letterSpacing="1"
        className="font-spec"
        fill="currentColor"
      >
        CHRONOMETER
      </text>
    </svg>
  );
}

/**
 * The chronometer certificate: the resume on one clean sheet of warm-white
 * paper in both themes, black on white on paper. The real name heads it, as
 * a resume must, beside the certificate's serial, its seal (the bezel drawn
 * small) and the rate figures, every one counted from the data. Roles read
 * as service entries. It prints on one A4 or Letter page.
 */
export function ResumeDocument({
  profile,
  experience,
  projects,
  skills,
  education,
  serial,
}: ResumeData & {
  /** The certificate's number, from the calibre and the jewel count. */
  serial: string;
}) {
  const first = experience.reduce<string | undefined>(
    (min, role) => (!min || role.startDate < min ? role.startDate : min),
    undefined
  );
  const rates = [
    { label: "Service entries", value: String(experience.length) },
    { label: "Jewels in view", value: String(projects.length) },
    {
      label: "Tools",
      value: String(skills.reduce((n, group) => n + group.items.length, 0)),
    },
    ...(first ? [{ label: "In service since", value: first.slice(0, 4) }] : []),
  ];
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
        <p className="spec">
          Certificate of the movement, prints to one A4 or Letter page
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {profile.resumeUrl ? (
            <a
              href={safeHref(profile.resumeUrl)}
              target="_blank"
              rel={EXTERNAL_REL}
              className="inline-flex min-h-11 items-center font-medium underline decoration-steel underline-offset-[0.2em]"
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
          "certificate",
          "grid gap-8 rounded-[2px] bg-[#fbf8f4] px-5 py-8 text-[#1c1715] shadow-case sm:px-12 sm:py-12"
        )}
      >
        <header className="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end sm:gap-x-8">
          <div>
            <p className="font-spec text-[0.75rem] tracking-[0.14em] uppercase">
              Chronometer certificate · No. {serial}
            </p>
            <h1 className="mt-3 font-display text-[2.75rem] leading-none sm:text-[3.5rem]">
              {profile.name}
            </h1>
            <p className="mt-3 text-lead font-medium">{profile.headline}</p>
          </div>
          <ul className="grid gap-0.5 font-spec text-[0.8125rem] tracking-[0.06em] sm:text-right">
            {contact.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <Seal />
          <p className="cert-bio max-w-[70ch] text-sm leading-relaxed sm:col-span-3">
            {toPlainText(profile.bio)}
          </p>
          <dl className="cert-rates grid grid-cols-2 border-y border-current/30 sm:col-span-3 sm:grid-cols-4">
            {rates.map((rate) => (
              <div
                key={rate.label}
                className="flex items-baseline justify-between gap-3 py-2 pr-4 sm:block"
              >
                <dt className="font-spec text-[0.6875rem] tracking-[0.12em] uppercase">
                  {rate.label}
                </dt>
                <dd className="font-display text-[1.75rem] leading-none tabular-nums">
                  {rate.value}
                </dd>
              </div>
            ))}
          </dl>
        </header>

        {experience.length > 0 ? (
          <Part title="Service entries">
            <ol className="grid gap-5">
              {experience.map((role) => (
                <li
                  key={role.id}
                  className={cn(
                    "print-keep",
                    "grid gap-1 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6"
                  )}
                >
                  <p className="font-spec text-[0.8125rem] leading-snug tracking-[0.06em]">
                    {dates(role.startDate, role.endDate)}
                    <br />
                    <span className="opacity-75">
                      {formatTenure(role.startDate, role.endDate ?? new Date())}
                    </span>
                  </p>
                  <div>
                    <h3 className="text-base font-medium tracking-[-0.01em]">
                      {role.title}, {role.company}
                    </h3>
                    <p className="font-spec text-[0.75rem] tracking-[0.06em] opacity-75">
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
          <Part title="Selected projects" className="print-keep">
            <ul className="grid gap-3 sm:grid-cols-2">
              {projects.map((project) => (
                <li key={project.id}>
                  <h3 className="text-base font-medium tracking-[-0.01em]">
                    {project.name}{" "}
                    <span className="font-spec text-[0.75rem] font-medium tracking-[0.06em] opacity-75">
                      {project.year ?? null}
                    </span>
                  </h3>
                  <p className="text-sm leading-snug">{project.tagline}</p>
                  <p className="font-spec text-[0.75rem] tracking-[0.06em] opacity-75">
                    {project.stack.slice(0, 5).join(", ")}
                  </p>
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        {skills.length > 0 ? (
          <Part title="Skills" className="print-keep">
            <dl className="grid gap-1.5 text-sm leading-snug sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-6">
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
          <Part title="Education" className="print-keep">
            <ul className="grid gap-2 text-sm leading-snug">
              {education.map((entry) => (
                <li
                  key={entry.id}
                  className="grid gap-x-6 sm:grid-cols-[11rem_minmax(0,1fr)]"
                >
                  <span className="font-spec text-[0.8125rem] tracking-[0.06em]">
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
          <p className="border-t border-current/20 pt-4 text-sm">
            {profile.resumeNote}
          </p>
        ) : null}
        {host ? (
          <p
            data-print="hide"
            className="font-spec text-[0.75rem] tracking-[0.06em] opacity-70"
          >
            {host}
          </p>
        ) : null}
      </article>
      <PrintFit />
    </Container>
  );
}
