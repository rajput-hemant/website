import type { Metadata } from "next";
import Link from "next/link";
import { ShopHead } from "@/flavors/benchlight/components/shop/shop-head";
import { Page } from "@/flavors/benchlight/components/site/page";
import { ExternalLink } from "@/flavors/benchlight/components/ui/external-link";
import { linkClass } from "@/flavors/benchlight/components/ui/link-class";
import { RichText } from "@/flavors/benchlight/components/ui/rich-text";
import { TimeClock } from "@/flavors/benchlight/components/work/time-clock";

import { sitePage } from "@/content/site";
import { getExperience } from "@/lib/data";
import { employmentLabels } from "@/lib/data/labels";
import { formatMonthYear, formatTenure, monthIndex } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/work");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/**
 * The bender's time cards, racked by the clock: one card per role, newest
 * first, punched in and out (a role still running is "on the clock"),
 * with the terms, the place and what was done on the job written below.
 * Over the rack, the time clock's tape: punch any month and the cards on
 * the clock then rise out of the rack.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const first = experience.at(-1);
  const current = experience.filter((role) => !role.endDate).length;

  return (
    <Page>
      <ShopHead
        sign="work"
        line={[
          "The time-card rack",
          `${experience.length} cards, ${current} on the clock`,
          ...(first ? [`Since ${formatMonthYear(first.startDate)}`] : []),
        ]}
        title="Experience"
        lede={page.description}
      />

      <div className="mx-auto mt-[clamp(2.5rem,2rem+2vw,4rem)] w-full max-w-[96rem] px-gutter">
        {experience.length > 0 ? (
          <TimeClock
            today={monthIndex(today)}
            shifts={experience.map((role) => ({
              id: role.id,
              company: role.company,
              start: monthIndex(role.startDate),
              end: role.endDate ? monthIndex(role.endDate) : null,
            }))}
          />
        ) : null}
        <ol className="bn-rack">
          {experience.map((role, i) => (
            <li key={role.id} id={role.id} className="bn-timecard">
              <p aria-hidden className="bn-timecard-band">
                <span>Time card</span>
                <span>
                  No. {String(experience.length - i).padStart(2, "0")}
                </span>
              </p>
              <h2 className="bn-timecard-company">{role.company}</h2>
              <p className="bn-timecard-title">{role.title}</p>
              <dl className="bn-punches">
                <div>
                  <dt>In</dt>
                  <dd className="bn-stamp">
                    {formatMonthYear(role.startDate)}
                  </dd>
                </div>
                <div>
                  <dt>Out</dt>
                  <dd
                    className={
                      role.endDate ? "bn-stamp" : "bn-stamp bn-stamp-live"
                    }
                  >
                    {role.endDate
                      ? formatMonthYear(role.endDate)
                      : "On the clock"}
                  </dd>
                </div>
                <div>
                  <dt>Time</dt>
                  <dd>{formatTenure(role.startDate, role.endDate ?? today)}</dd>
                </div>
                <div>
                  <dt>Terms</dt>
                  <dd>
                    {role.employmentNote ??
                      employmentLabels[role.employmentType]}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt>Where</dt>
                  <dd>
                    {role.remote ? `Remote, ${role.location}` : role.location}
                  </dd>
                </div>
              </dl>
              <div className="bn-timecard-body">
                {role.note ? (
                  <p className="bn-timecard-note">{role.note}</p>
                ) : null}
                <RichText value={role.body} className="mt-3 text-sm" />
                {role.highlights.length > 0 ? (
                  <ul className="bn-timecard-list">
                    {role.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                ) : null}
                {role.continuedFrom || role.continuedInto ? (
                  <p className="mt-4 text-sm">
                    {role.continuedFrom ? (
                      <>
                        Continued from{" "}
                        <a
                          href={`#${role.continuedFrom.id}`}
                          className="bn-ticket-link min-h-0"
                        >
                          {role.continuedFrom.company}
                        </a>
                        {role.continuedFrom.note
                          ? `, ${role.continuedFrom.note}`
                          : ""}
                        .{" "}
                      </>
                    ) : null}
                    {role.continuedInto ? (
                      <>
                        Continued into{" "}
                        <a
                          href={`#${role.continuedInto.id}`}
                          className="bn-ticket-link min-h-0"
                        >
                          {role.continuedInto.company}
                        </a>
                        {role.continuedInto.note
                          ? `, ${role.continuedInto.note}`
                          : ""}
                        .
                      </>
                    ) : null}
                  </p>
                ) : null}
                {role.endNote ? (
                  <p className="mt-2 text-sm">Ended: {role.endNote}</p>
                ) : null}
                {role.companyUrl ? (
                  <p className="mt-3">
                    <ExternalLink
                      href={role.companyUrl}
                      className="bn-ticket-link text-sm"
                    >
                      {role.company}
                    </ExternalLink>
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-10 text-soft">
          Skills and education are on the{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            bender&rsquo;s ticket
          </Link>
          .
        </p>
      </div>
    </Page>
  );
}
