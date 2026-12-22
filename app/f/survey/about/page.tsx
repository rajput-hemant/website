import type { Metadata } from "next";
import Link from "next/link";
import { InstrumentGlyph } from "@/flavors/survey/components/about/instrument-glyph";
import { LegendSign } from "@/flavors/survey/components/about/legend-signs";
import { SheetHead } from "@/flavors/survey/components/sheet/sheet-head";
import { CopyEmail } from "@/flavors/survey/components/site/copy-email";
import { Page } from "@/flavors/survey/components/site/page";
import { Container } from "@/flavors/survey/components/ui/container";
import { ExternalLink } from "@/flavors/survey/components/ui/external-link";
import { RichText } from "@/flavors/survey/components/ui/rich-text";
import { monthLabel } from "@/flavors/survey/lib/relief";
import { getRelief } from "@/flavors/survey/lib/sheet";
import { cn } from "@/flavors/survey/lib/utils";

import { sitePage } from "@/content/site";
import {
  getEducation,
  getProfile,
  getSiteIdentity,
  getSkills,
} from "@/lib/data";
import { formatYearRange } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const linkClass =
  "inline-flex min-h-11 items-center font-medium underline decoration-contour underline-offset-[0.35em] fine:hover:text-water";

/** A legend panel's heading, set as a map's margin sets them. */
function PanelHead({ id, children }: { id: string; children: string }) {
  return (
    <h2
      id={id}
      className="spaced border-b border-rule-strong pb-2 text-sm tracking-[0.24em]"
    >
      {children}
    </h2>
  );
}

/**
 * The survey history as the sheet's legend: the conventional signs (the
 * instruments, kit by kit), who compiled and drew it (the bio), and the
 * reliability diagram, which says how each stretch of the sheet was
 * surveyed: in training, or in which role. Every date is the record's own.
 */
export default async function AboutPage() {
  const site = await getSiteIdentity();
  const [profile, skills, education, relief] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
    getRelief(),
  ]);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);

  // The diagram spans from the first year of training (or of the sheet) to today.
  const first = Math.min(
    relief.from,
    ...education.map((e) => e.startYear ?? e.endYear)
  );
  const start = first * 12;
  const end = relief.today + 1;
  const span = Math.max(1, end - start);
  const pct = (m: number) => `${(((m - start) / span) * 100).toFixed(2)}%`;
  const years = Array.from(
    { length: Math.floor(end / 12) - first + 1 },
    (_, i) => first + i
  );
  const roles = [...relief.summits].sort((a, b) => a.start - b.start);
  // Each bar is lettered at its end with what it is: after it, or before
  // it when it runs on to the east edge.
  const barLabel = (from: number, to: number, text: string) => (
    <span
      className="caps absolute inset-y-0 flex items-center text-[0.6875rem] whitespace-nowrap text-ink-soft"
      style={
        (to - start) / span > 0.72
          ? { right: `calc(100% - ${pct(from)} + 0.5rem)` }
          : { left: `calc(${pct(to)} + 0.5rem)` }
      }
    >
      {text}
    </span>
  );

  return (
    <Page>
      <SheetHead
        current="/about"
        place="Survey history"
        title={page.title}
        lede={page.description}
        facts={[
          { label: "Based in", value: profile.location },
          { label: "First surveyed", value: relief.from },
          { label: "Instruments", value: total },
        ]}
      />

      <Container className="mt-10">
        <div className="grid border-[1.5px] border-rule-strong lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          {skills.length > 0 ? (
            <section
              id="instruments"
              aria-labelledby="signs-heading"
              className="border-rule-strong p-5 sm:p-8 lg:row-span-2 lg:border-r-[1.5px]"
            >
              {/* The instrument stands beside the heading, so the panel opens on both. */}
              <div className="flex items-center gap-5 sm:gap-8">
                <InstrumentGlyph
                  kits={skills.length}
                  className="w-20 shrink-0 sm:w-28"
                />
                <div className="min-w-0">
                  <PanelHead id="signs-heading">Conventional signs</PanelHead>
                  <p className="mt-3 font-serif text-ink-soft italic">
                    The instruments the survey used: {skills.length} kits,{" "}
                    {total} instruments.
                  </p>
                </div>
              </div>
              <dl data-kits className="mt-6 grid gap-y-0">
                {skills.map((group, i) => (
                  <div
                    key={group.id}
                    data-kit={i}
                    className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-4 border-t border-rule py-4"
                  >
                    <dt className="contents">
                      <LegendSign index={i} />
                      <span className="spaced self-center text-sm tracking-[0.2em]">
                        {group.title}
                      </span>
                    </dt>
                    <dd className="col-start-2 mt-1 text-ink-soft">
                      {group.items.join(" · ")}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          <section
            id="surveyor"
            aria-labelledby="compiled-heading"
            className="border-t-[1.5px] border-rule-strong p-5 sm:p-8 lg:border-t-0"
          >
            <PanelHead id="compiled-heading">Compiled and drawn by</PanelHead>
            <p className="mt-4 font-display text-lead">{site.name}</p>
            <RichText
              value={profile.bio}
              className="mt-3 font-serif text-[1.125rem] leading-relaxed"
            />
          </section>

          <section
            id="correspondence"
            aria-labelledby="enquiries-heading"
            className="border-t-[1.5px] border-rule-strong p-5 sm:p-8"
          >
            <PanelHead id="enquiries-heading">Enquiries</PanelHead>
            <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">
              <li className="sm:col-span-2">
                <a href={`mailto:${profile.email}`} className={linkClass}>
                  {profile.email}
                </a>{" "}
                <CopyEmail
                  email={profile.email}
                  className="caps inline-flex min-h-11 items-center text-ink-soft fine:hover:text-ink"
                />
              </li>
              {profile.links.map((link) => (
                <li key={link.url}>
                  <ExternalLink
                    href={link.url}
                    className="inline-flex min-h-11 items-center font-medium"
                  >
                    {link.label}
                  </ExternalLink>
                </li>
              ))}
              <li>
                <Link href="/resume" className={linkClass}>
                  The printed sheet
                </Link>
              </li>
              {profile.resumeUrl ? (
                <li>
                  <ExternalLink
                    href={profile.resumeUrl}
                    className="inline-flex min-h-11 items-center font-medium"
                  >
                    Hosted resume
                  </ExternalLink>
                </li>
              ) : null}
              <li>
                <Link href="/ask" className={linkClass}>
                  Ask in the field notebook
                </Link>
              </li>
            </ul>
          </section>

          <section
            id="training"
            aria-labelledby="reliability-heading"
            className="border-t-[1.5px] border-rule-strong p-5 sm:p-8 lg:col-span-2"
          >
            <PanelHead id="reliability-heading">Reliability diagram</PanelHead>
            <p className="mt-3 max-w-[60ch] font-serif text-ink-soft italic">
              How each stretch of the sheet was surveyed, from {first} to today:
              in training, and in each role.
            </p>

            <div aria-hidden className="mt-6 hidden sm:block">
              <div className="relative h-6">
                {years.map((year) => (
                  <span
                    key={year}
                    className="caps absolute -translate-x-1/2 text-ink-faint tabular-nums"
                    style={{ left: pct(year * 12) }}
                  >
                    {year % 2 === first % 2 ? year : ""}
                  </span>
                ))}
              </div>
              <div className="relative grid border border-rule-strong">
                {education.map((entry) => (
                  <div
                    key={entry.id}
                    className="relative h-7 border-b border-rule"
                  >
                    <span
                      className="hatch absolute inset-y-1 border border-ink-soft"
                      style={{
                        left: pct((entry.startYear ?? entry.endYear) * 12),
                        width: `calc(${pct(entry.endYear * 12 + 12)} - ${pct((entry.startYear ?? entry.endYear) * 12)})`,
                      }}
                    />
                    {barLabel(
                      (entry.startYear ?? entry.endYear) * 12,
                      entry.endYear * 12 + 12,
                      entry.degree.split(",")[0] ?? entry.degree
                    )}
                  </div>
                ))}
                {roles.map((role) => (
                  <div
                    key={role.id}
                    className="relative h-7 border-b border-rule last:border-b-0"
                  >
                    <span
                      className={cn(
                        "absolute inset-y-1",
                        role.current ? "bg-revision/70" : "bg-contour/70"
                      )}
                      style={{
                        left: pct(role.start),
                        width: `calc(${pct(role.end)} - ${pct(role.start)})`,
                      }}
                    />
                    {barLabel(role.start, role.end, role.company)}
                  </div>
                ))}
                {years.map((year) => (
                  <span
                    key={year}
                    className="absolute inset-y-0 w-px bg-rule"
                    style={{ left: pct(year * 12) }}
                  />
                ))}
              </div>
            </div>

            <ol className="mt-6 grid gap-x-10 sm:grid-cols-2">
              {education.map((entry) => (
                <li
                  key={entry.id}
                  className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 border-t border-rule py-3"
                >
                  <span
                    aria-hidden
                    className="hatch mt-1 h-4 border border-ink-soft"
                  />
                  <span>
                    <span className="caps block text-ink-faint">
                      Training,{" "}
                      {formatYearRange(entry.startYear, entry.endYear).replace(
                        " – ",
                        " to "
                      )}
                    </span>
                    <b className="block font-display font-medium">
                      {entry.degree}
                    </b>
                    <span className="text-sm text-ink-soft">
                      {entry.institution}, {entry.location}
                      {entry.score ? `. ${entry.score}` : ""}
                    </span>
                  </span>
                </li>
              ))}
              {roles.map((role) => (
                <li
                  key={role.id}
                  className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 border-t border-rule py-3"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "mt-1 h-4",
                      role.current ? "bg-revision/70" : "bg-contour/70"
                    )}
                  />
                  <span>
                    <span className="caps block text-ink-faint">
                      {monthLabel(role.start)} to{" "}
                      {role.current ? "now" : monthLabel(role.end - 1)},{" "}
                      {role.h} months
                    </span>
                    <Link
                      href={`/work#${role.id}`}
                      className="-my-3 inline-flex min-h-11 items-center font-display font-medium underline decoration-contour underline-offset-[0.35em] fine:hover:text-water"
                    >
                      {role.company}
                    </Link>
                    <span className="block text-sm text-ink-soft">
                      {role.title}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </Container>
    </Page>
  );
}
