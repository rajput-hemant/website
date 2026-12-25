import * as React from "react";
import { Container } from "@/flavors/timetable/components/ui/container";
import { cn } from "@/flavors/timetable/lib/utils";

import { site } from "@/content/site";
import { employmentLabels } from "@/lib/data/labels";
import type {
  Education,
  Experience,
  Profile,
  Project,
  SkillGroup,
} from "@/lib/data/types";
import { formatMonthYear, formatTenure } from "@/lib/format";
import { publicHost } from "@/lib/public-host";
import { hostedResumeLabel } from "@/lib/resume/hosted-resume";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";

import { PrintButton } from "./print-button";
import styles from "./resume.module.css";

export type ResumeDocumentProps = {
  profile: Profile;
  experience: Experience[];
  projects: Project[];
  skills: SkillGroup[];
  education: Education[];
};

const plain = (value: Profile["bio"]) =>
  value
    .flatMap((block) =>
      "children" in block && Array.isArray(block.children)
        ? block.children.map((child) =>
            typeof child === "object" && child && "text" in child
              ? String(child.text)
              : ""
          )
        : []
    )
    .join("");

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
      className={cn("border-t-[3px] border-rule-strong pt-3", className)}
    >
      <h2 className="font-mono text-mono-sm font-bold tracking-[0.1em] text-ink-soft uppercase">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/**
 * The pocket timetable: the resume as a folded timetable, its cover in the
 * sign band's colours, roles and projects set as timetable tables (departs,
 * arrives, the service and its calling points). Enamel white in both
 * themes, black on white on one page of paper. The real name heads it, as a
 * resume must.
 */
export function ResumeDocument({
  profile,
  experience,
  projects,
  skills,
  education,
}: ResumeDocumentProps) {
  const firstStart = experience
    .map((role) => role.startDate)
    .sort()
    .at(0);
  const validFrom = firstStart ? firstStart.slice(0, 4) : "now";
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
        className="flex flex-wrap items-center justify-between gap-4 pb-5"
      >
        <p className="font-mono text-mono-sm text-ink-soft">
          A4 or Letter, prints to one page
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {profile.resumeUrl ? (
            <a
              href={safeHref(profile.resumeUrl)}
              target="_blank"
              rel={EXTERNAL_REL}
              className="inline-flex min-h-11 items-center font-bold underline decoration-2 underline-offset-[0.2em]"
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
          styles.guide,
          "grid gap-8 rounded-lg bg-[#fff] px-5 py-8 text-[#14191e] shadow-lift sm:px-12 sm:py-12"
        )}
      >
        <header className="-mx-5 -mt-8 grid gap-4 rounded-t-lg bg-[#14191e] px-5 py-7 text-[#f3f5f6] sm:-mx-12 sm:-mt-12 sm:grid-cols-[1fr_auto] sm:items-end sm:px-12 sm:py-9 print:mx-0 print:mt-0 print:bg-transparent print:px-0 print:py-0">
          <div>
            <p className="flex items-center gap-3 font-mono text-mono-xs font-bold tracking-[0.12em] uppercase">
              <span
                aria-hidden
                className="grid size-7 place-items-center rounded-[3px] bg-[#ffc20e] pt-px text-sm text-[#14191e]"
              >
                7
              </span>
              Pocket timetable · valid from {validFrom}
            </p>
            <h2 className="mt-4 text-[2.75rem] leading-none font-extrabold tracking-[-0.035em] sm:text-[3.5rem]">
              {profile.name}
            </h2>
            <p className="mt-3 text-lead font-semibold">{profile.headline}</p>
          </div>
          <ul className="grid gap-0.5 font-mono text-mono-sm sm:text-right">
            {contact.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </header>
        <p className="max-w-[70ch] text-[0.9375rem] leading-relaxed">
          {plain(profile.bio)}
        </p>

        {experience.length > 0 ? (
          <Part title="Experience: services run">
            <table className="w-full border-collapse text-left">
              <caption className="sr-only">
                Experience: when each service departed and arrived, the service,
                and the stops it called at.
              </caption>
              <thead>
                <tr className="font-mono text-mono-xs tracking-[0.1em] uppercase opacity-70">
                  <th
                    scope="col"
                    className="w-[7.5rem] pr-4 pb-2 font-semibold"
                  >
                    Dep. · Arr.
                  </th>
                  <th scope="col" className="pb-2 font-semibold">
                    Service and calling points
                  </th>
                </tr>
              </thead>
              <tbody>
                {experience.map((role, i) => (
                  <tr
                    key={role.id}
                    className={cn(
                      styles.keep,
                      "border-t border-[#14191e]/20 align-top",
                      i % 2 === 1 && "bg-[#14191e]/[0.035] print:bg-transparent"
                    )}
                  >
                    <td className="py-3 pr-4 font-mono text-mono-sm leading-snug tabular-nums">
                      {formatMonthYear(role.startDate)}
                      <br />
                      {role.endDate ? formatMonthYear(role.endDate) : "now"}
                      <br />
                      <span className="opacity-70">
                        {formatTenure(
                          role.startDate,
                          role.endDate ?? new Date()
                        )}
                      </span>
                    </td>
                    <td className="py-3">
                      <h3 className="text-base font-extrabold tracking-[-0.01em]">
                        {role.title}, {role.company}
                      </h3>
                      <p className="font-mono text-mono-xs opacity-70">
                        {role.employmentNote ??
                          employmentLabels[role.employmentType]}
                        {role.remote ? " · Remote" : ` · ${role.location}`}
                      </p>
                      {role.highlights.length > 0 ? (
                        <ul className="mt-2 grid list-['○_'] gap-1 pl-4 text-[0.9375rem] leading-snug">
                          {role.highlights.map((h) => (
                            <li key={h}>{h}</li>
                          ))}
                        </ul>
                      ) : role.note ? (
                        // No highlights: the role's note, so no line is bare.
                        <p className="mt-2 text-[0.9375rem] leading-snug">
                          {role.note}
                        </p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Part>
        ) : null}

        {projects.length > 0 ? (
          <Part title="Selected departures" className={styles.keep}>
            <table className="w-full border-collapse text-left text-[0.9375rem] leading-snug">
              <caption className="sr-only">
                Selected projects: the year each departed, the service and its
                main stops.
              </caption>
              <thead>
                <tr className="font-mono text-mono-xs tracking-[0.1em] uppercase opacity-70">
                  <th
                    scope="col"
                    className="w-[7.5rem] pr-4 pb-2 font-semibold"
                  >
                    Dep.
                  </th>
                  <th scope="col" className="pr-4 pb-2 font-semibold">
                    Service
                  </th>
                  <th scope="col" className="pb-2 font-semibold max-sm:hidden">
                    Calling at
                  </th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr
                    key={project.id}
                    className="border-t border-[#14191e]/20 align-top"
                  >
                    <td className="py-2 pr-4 font-mono text-mono-sm tabular-nums">
                      {project.year ?? "-"}
                    </td>
                    <td className="py-2 pr-4">
                      <b className="font-extrabold">{project.name}</b>
                      <span className="block">{project.tagline}</span>
                      <span className="block font-mono text-mono-xs opacity-70 sm:hidden">
                        {project.stack.slice(0, 5).join(", ")}
                      </span>
                    </td>
                    <td className="py-2 font-mono text-mono-xs opacity-70 max-sm:hidden">
                      {project.stack.slice(0, 5).join(", ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Part>
        ) : null}

        {skills.length > 0 ? (
          <Part title="Skills" className={styles.keep}>
            <dl className="grid gap-1.5 text-[0.9375rem] leading-snug sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-x-6">
              {skills.map((group) => (
                <React.Fragment key={group.id}>
                  <dt className="font-extrabold">{group.title}</dt>
                  <dd className="mb-2 sm:mb-0">{group.items.join(", ")}</dd>
                </React.Fragment>
              ))}
            </dl>
          </Part>
        ) : null}

        {education.length > 0 ? (
          <Part title="Education" className={styles.keep}>
            <ul className="grid gap-2 text-[0.9375rem] leading-snug">
              {education.map((entry) => (
                <li
                  key={entry.id}
                  className="grid gap-x-6 sm:grid-cols-[11rem_minmax(0,1fr)]"
                >
                  <span className="font-mono text-mono-sm">
                    {entry.startYear
                      ? `${entry.startYear} to ${entry.endYear}`
                      : entry.endYear}
                  </span>
                  <span>
                    <b className="font-extrabold">{entry.degree}</b>,{" "}
                    {entry.institution}
                    {entry.score ? `, ${entry.score}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </Part>
        ) : null}

        {profile.resumeNote ? (
          <p className="border-t border-[#14191e]/20 pt-4 text-sm">
            {profile.resumeNote}
          </p>
        ) : null}
        {host ? (
          <p data-print="hide" className="font-mono text-mono-xs opacity-60">
            {host}
          </p>
        ) : null}
      </article>
    </Container>
  );
}
