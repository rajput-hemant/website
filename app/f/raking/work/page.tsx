import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/raking/components/site/page";
import { ExternalLink } from "@/flavors/raking/components/ui/external-link";
import { linkClass } from "@/flavors/raking/components/ui/link-class";
import { RichText } from "@/flavors/raking/components/ui/rich-text";
import { RakedBed } from "@/flavors/raking/components/work/raked-bed";
import { WaterClock } from "@/flavors/raking/components/work/water-clock";
import { capital, spell } from "@/flavors/raking/lib/collection";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import {
  formatMonthYear,
  formatTenure,
  monthIndex,
  parseIsoDate,
} from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/work");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** A continuity note read as an aside: "Moved with my manager." to "moved with my manager". */
const aside = (note: string) =>
  note.replace(/\.$/, "").replace(/^\p{Lu}(?!\p{Lu})/u, (c) => c.toLowerCase());

/**
 * The years as a raked bed, one groove per role, then each role in full,
 * newest first, its years written down the margin as a hanging label is.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const first = experience.at(-1);
  const clockRoles = experience.map((role) => ({
    company: role.company,
    start: monthIndex(role.startDate),
    end: role.endDate ? monthIndex(role.endDate) : monthIndex(today),
  }));

  return (
    <Page>
      <header className="rl-room-head">
        <div className="min-w-0">
          <p className="label">
            Chronology
            {first ? ` · since ${formatMonthYear(first.startDate)}` : ""}
          </p>
          <h1 className="mt-6 text-title">Experience</h1>
        </div>
        <p className="max-w-[38ch] text-lead text-soft">
          {page.description} {capital(spell(experience.length))}{" "}
          {experience.length === 1 ? "role" : "roles"}, raked one groove each
          across the years.
        </p>
      </header>

      {experience.length > 0 ? (
        <section
          aria-label="The years, one groove per role"
          className="mt-12 px-gutter"
        >
          <RakedBed roles={experience} today={today} />
          <WaterClock
            className="mt-10"
            first={Math.min(...clockRoles.map((r) => r.start))}
            now={monthIndex(today)}
            roles={clockRoles}
          />
        </section>
      ) : (
        <p className="mt-12 px-gutter text-lead text-soft">
          No roles on record yet.
        </p>
      )}

      <section aria-labelledby="ledger-heading" className="mt-16 px-gutter">
        <h2 id="ledger-heading" className="sr-only">
          Every role, newest first
        </h2>
        <ol className="rl-ledger">
          {experience.map((role) => {
            const from = parseIsoDate(role.startDate).year;
            const to = role.endDate ? parseIsoDate(role.endDate).year : null;
            return (
              <li key={role.id} id={role.id} className="rl-ledger-entry">
                <p aria-hidden className="rl-ledger-years figures spine">
                  {from}
                  {to === from ? "" : ` to ${to ?? "now"}`}
                </p>
                <div className="min-w-0">
                  <p className="label">
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"}
                    {role.endDate ? null : (
                      <span className="text-accent"> · Current</span>
                    )}
                  </p>
                  <h3 className="mt-3 text-[clamp(1.875rem,1.3rem+2vw,3rem)] leading-[1.05]">
                    {role.company}
                  </h3>
                  <p className="mt-2 text-lead">{role.title}</p>
                  {role.note ? (
                    <p className="mt-6 max-w-[34ch] font-display text-[clamp(1.25rem,1rem+0.8vw,1.625rem)] leading-snug text-soft">
                      {role.note}
                    </p>
                  ) : null}
                  <RichText value={role.body} className="mt-6 max-w-[62ch]" />
                  {role.highlights.length > 0 ? (
                    <ul className="mt-6 grid max-w-[62ch] gap-2.5">
                      {role.highlights.map((highlight) => (
                        <li
                          key={highlight}
                          className="grid grid-cols-[1.5rem_minmax(0,1fr)] leading-snug"
                        >
                          <span
                            aria-hidden
                            className="mt-[0.55em] h-1.5 w-2.5 rounded-[50%] bg-stone"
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
                            className={`text-ink ${linkClass}`}
                          >
                            {role.continuedFrom.company}
                          </a>
                          {role.continuedFrom.note
                            ? ` (${aside(role.continuedFrom.note)})`
                            : ""}
                          .{" "}
                        </>
                      ) : null}
                      {role.continuedInto ? (
                        <>
                          Continued into{" "}
                          <a
                            href={`#${role.continuedInto.id}`}
                            className={`text-ink ${linkClass}`}
                          >
                            {role.continuedInto.company}
                          </a>
                          {role.continuedInto.note
                            ? ` (${aside(role.continuedInto.note)})`
                            : ""}
                          .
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
                <dl className="rl-ledger-facts">
                  <div>
                    <dt className="label">Length</dt>
                    <dd>
                      {formatTenure(role.startDate, role.endDate ?? today)}
                    </dd>
                  </div>
                  <div>
                    <dt className="label">Terms</dt>
                    <dd>
                      {role.employmentNote ??
                        employmentLabels[role.employmentType]}
                    </dd>
                  </div>
                  <div>
                    <dt className="label">Where</dt>
                    <dd>
                      {role.remote ? `Remote, ${role.location}` : role.location}
                    </dd>
                  </div>
                  {role.companyUrl ? (
                    <div>
                      <dt className="sr-only">Site</dt>
                      <dd>
                        <ExternalLink
                          href={role.companyUrl}
                          className="inline-flex min-h-11 items-center text-sm font-medium"
                        >
                          {role.company}
                        </ExternalLink>
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </li>
            );
          })}
        </ol>
        <p className="mt-10 text-soft">
          Skills and training are on the{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            hanging scroll
          </Link>
          .
        </p>
      </section>
    </Page>
  );
}
