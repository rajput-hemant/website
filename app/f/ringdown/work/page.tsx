import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/ringdown/components/site/page";
import { ExternalLink } from "@/flavors/ringdown/components/ui/external-link";
import { linkClass } from "@/flavors/ringdown/components/ui/link-class";
import { RichText } from "@/flavors/ringdown/components/ui/rich-text";
import { RoleTrace } from "@/flavors/ringdown/components/work/role-trace";
import {
  SympatheticPendulums,
  type PendulumRole,
} from "@/flavors/ringdown/components/work/sympathetic-pendulums";
import { Weights } from "@/flavors/ringdown/components/work/weights";
import { roman } from "@/flavors/ringdown/lib/harmonograph/figure";
import {
  byStart,
  mostShared,
} from "@/flavors/ringdown/lib/harmonograph/sympathy";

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
 * Experience as the weights on the instrument's pendulum: every role a
 * brass weight on one rod, as tall as the role was long, newest on top;
 * beside them each role's specification, as a maker's catalogue lists a
 * part: its dates, length, terms and place, then what it was for.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const now = monthIndex(today);
  const first = experience.at(-1);
  const total = first ? Math.max(1, now - monthIndex(first.startDate)) : 0;
  const weights = experience.map((role) => {
    const start = monthIndex(role.startDate);
    const end = role.endDate ? monthIndex(role.endDate) : now;
    const from = role.startDate.slice(0, 4);
    const to = role.endDate ? role.endDate.slice(0, 4) : "now";
    return {
      id: role.id,
      company: role.company,
      years: from === to ? from : `${from} to ${to}`,
      months: Math.max(1, end - start),
      current: !role.endDate,
    };
  });

  // The same roles hung in sympathy, oldest on the left.
  const hung: PendulumRole[] = byStart(
    experience.map((role) => {
      const start = monthIndex(role.startDate);
      const from = role.startDate.slice(0, 4);
      const to = role.endDate ? role.endDate.slice(0, 4) : "now";
      return {
        id: role.id,
        company: role.company,
        start,
        end: role.endDate ? monthIndex(role.endDate) : now,
        running: !role.endDate,
        years: from === to ? from : `${from} to ${to}`,
      };
    })
  );

  return (
    <Page>
      <div className="rd-work">
        <div className="rd-work-top">
          <header className="rd-work-head">
            <p className="label">Part III · Particulars · The weights</p>
            <h1 className="rd-work-title">Experience</h1>
            <p className="rd-work-lede">{page.description}</p>
            <p className="rd-work-sum label">
              <span>{experience.length} weights on the rod</span>
              {first ? (
                <span>Since {formatMonthYear(first.startDate)}</span>
              ) : null}
              {total ? (
                <span>{Math.round(total / 12)} years in all</span>
              ) : null}
            </p>
          </header>
          {hung.length > 1 ? (
            <section
              aria-label="The weights in sympathy"
              className="rd-work-sym"
            >
              <SympatheticPendulums roles={hung} first={mostShared(hung)} />
            </section>
          ) : null}
        </div>

        <div className="rd-work-body">
          <div className="rd-work-rod">
            <Weights weights={weights} />
          </div>
          <ol className="rd-specs">
            {experience.map((role, i) => (
              <li key={role.id} id={role.id} className="rd-spec">
                <p className="rd-spec-mark">
                  <span aria-hidden className="rd-spec-num">
                    {roman(i + 1)}
                  </span>
                  <span className="label">
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"}
                    {role.endDate ? null : (
                      <span className="text-accent"> · Running</span>
                    )}
                  </span>
                </p>
                <h2 id={`${role.id}-name`} className="rd-spec-company">
                  {role.company}
                </h2>
                <p className="rd-spec-title">{role.title}</p>
                <RoleTrace
                  role={role}
                  index={i}
                  numeral={roman(i + 1)}
                  today={today}
                />
                <dl className="rd-spec-table">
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
                      <dt className="label">Maker</dt>
                      <dd>
                        <ExternalLink
                          href={role.companyUrl}
                          className="inline-flex min-h-11 min-w-11 items-center"
                        >
                          {role.company}
                        </ExternalLink>
                      </dd>
                    </div>
                  ) : null}
                </dl>
                {role.note ? <p className="rd-spec-note">{role.note}</p> : null}
                <RichText value={role.body} className="rd-spec-body" />
                {role.highlights.length > 0 ? (
                  <ul className="rd-spec-points">
                    {role.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                ) : null}
                {role.continuedFrom || role.continuedInto ? (
                  <p className="rd-spec-links mt-6 text-sm text-soft">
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
                          className={`text-ink ${linkClass}`}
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
                  <p className="mt-2 text-sm text-soft">
                    Ended: {role.endNote}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
        <p className="rd-work-foot text-soft">
          Skills and education are in the{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            particulars of the maker
          </Link>
          .
        </p>
      </div>
    </Page>
  );
}
