import type { Metadata } from "next";
import Link from "next/link";
import { OpticalPath } from "@/flavors/lens/components/path/optical-path";
import { Page } from "@/flavors/lens/components/site/page";
import { ExternalLink } from "@/flavors/lens/components/ui/external-link";
import { linkClass } from "@/flavors/lens/components/ui/link-class";
import { RichText } from "@/flavors/lens/components/ui/rich-text";
import { Iris } from "@/flavors/lens/components/work/iris";
import { byRecency } from "@/flavors/lens/lib/iris";
import { pad2, prescription, yearsOn } from "@/flavors/lens/lib/optics";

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
 * The lens data: the career as an optics program lists a design, one
 * surface per role in a table you can read across (dates, length, terms,
 * place), the path drawn under it, then every surface's notes, newest
 * first, each under its number.
 */
export default async function WorkPage() {
  const experience = await getExperience();
  const today = new Date();
  const path = prescription(experience, today);
  const entries = [...path.elements].reverse().map((element) => ({
    ...element,
    months: element.months,
    tenure: formatTenure(element.role.startDate, element.role.endDate ?? today),
  }));
  // The iris: a ring per role, newest at the centre, numbered as the lens
  // data numbers its surfaces.
  const irisRoles = byRecency(
    path.elements.map(({ role, n }) => ({
      id: role.id,
      company: role.company,
      title: role.title,
      surface: `S${pad2(n)}`,
      start: monthIndex(role.startDate),
      end: role.endDate ? monthIndex(role.endDate) : undefined,
      startDate: role.startDate,
      from: formatMonthYear(role.startDate),
    }))
  );
  const irisStops = irisRoles.map((_, k) => {
    const earliest = irisRoles
      .slice(0, k + 1)
      .reduce((a, b) => (b.start < a.start ? b : a));
    return {
      back: formatMonthYear(earliest.startDate),
      span: formatTenure(earliest.startDate, today),
    };
  });

  return (
    <Page>
      <header className="mx-auto grid max-w-[100rem] gap-x-16 gap-y-6 px-gutter pt-[clamp(2.5rem,1rem+5vw,6rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-end">
        <div>
          <p className="micro">
            <span className="text-ink">Plate 02</span> · Lens data ·{" "}
            {path.elements.length} surfaces, {yearsOn(path)} years
          </p>
          <h1 className="mt-5 -ml-[0.05em] text-title">{page.title}</h1>
        </div>
        <p className="text-soft lg:pb-3">{page.description}</p>
      </header>

      <section
        aria-labelledby="data-heading"
        className="mx-auto mt-14 max-w-[100rem] px-gutter"
      >
        <h2 id="data-heading" className="sr-only">
          Lens data, one surface per role
        </h2>
        <p aria-hidden className="lens-data-hint mb-3 micro">
          Swipe the table for dates and terms <span>→</span>
        </p>
        <div
          className="lens-data"
          role="region"
          aria-label="Lens data"
          tabIndex={0}
        >
          <table>
            <thead>
              <tr>
                <th scope="col">Surf</th>
                <th scope="col">Element</th>
                <th scope="col">Role</th>
                <th scope="col">From</th>
                <th scope="col">To</th>
                <th scope="col" className="text-right">
                  Thickness
                </th>
                <th scope="col">Terms</th>
              </tr>
            </thead>
            <tbody>
              {entries.map(({ role, n, months, current }) => (
                <tr key={role.id} data-current={current ? "" : undefined}>
                  <td className="figure">S{pad2(n)}</td>
                  <th scope="row">
                    <a href={`#${role.id}`} className={linkClass}>
                      {role.company}
                    </a>
                  </th>
                  <td>{role.title}</td>
                  <td className="figure">{formatMonthYear(role.startDate)}</td>
                  <td className="figure">
                    {role.endDate ? formatMonthYear(role.endDate) : "Now"}
                  </td>
                  <td className="text-right figure">{months} mo</td>
                  <td>
                    {role.employmentNote ??
                      employmentLabels[role.employmentType]}
                    {role.remote ? ", remote" : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <OpticalPath path={path} className="mt-12" />
        <Iris roles={irisRoles} stops={irisStops} className="mt-section" />
      </section>

      <section
        aria-labelledby="entries-heading"
        className="mx-auto mt-section max-w-[100rem] px-gutter"
      >
        <h2 id="entries-heading" className="micro">
          <span className="text-ink">Surface notes</span> · newest first
        </h2>
        <ol>
          {entries.map(({ role, n, tenure, current }) => (
            <li
              key={role.id}
              id={role.id}
              className="surface-note grid scroll-mt-8 gap-x-16 gap-y-6 border-t border-ink py-10 lg:grid-cols-12"
            >
              <p
                aria-hidden
                data-print="hide"
                className="text-title leading-none font-extralight text-faint lg:col-span-2"
              >
                S{pad2(n)}
              </p>
              <div className="surface-head lg:col-span-3">
                <p className="micro">
                  Surface {pad2(n)} ·{" "}
                  {current ? (
                    <span className="text-beam">In the path now</span>
                  ) : (
                    formatMonthYear(role.startDate)
                  )}
                </p>
                <h3 className="mt-4 text-h2 font-light">{role.company}</h3>
                <p className="mt-3 text-lead">{role.title}</p>
                <dl className="mt-5 grid grid-cols-[5.5rem_1fr] gap-y-1.5 text-sm">
                  <dt className="micro">Dates</dt>
                  <dd>
                    {formatMonthYear(role.startDate)} to{" "}
                    {role.endDate ? formatMonthYear(role.endDate) : "now"}
                  </dd>
                  <dt className="micro">Length</dt>
                  <dd>{tenure}</dd>
                  <dt className="micro">Terms</dt>
                  <dd>
                    {role.employmentNote ??
                      employmentLabels[role.employmentType]}
                  </dd>
                  <dt className="micro">Where</dt>
                  <dd>
                    {role.remote ? `Remote, ${role.location}` : role.location}
                  </dd>
                </dl>
                {role.companyUrl ? (
                  <p className="mt-4">
                    <ExternalLink
                      href={role.companyUrl}
                      className="inline-flex min-h-11 items-center text-sm"
                    >
                      {role.company}
                    </ExternalLink>
                  </p>
                ) : null}
              </div>
              <div className="min-w-0 lg:col-span-7">
                {role.note ? (
                  <p className="text-[clamp(1.25rem,1rem+0.8vw,1.625rem)] leading-snug font-light tracking-[-0.02em]">
                    {role.note}
                  </p>
                ) : null}
                <RichText value={role.body} className="mt-5 text-soft" />
                {role.highlights.length > 0 ? (
                  <ul className="mt-6 grid gap-2.5">
                    {role.highlights.map((highlight) => (
                      <li
                        key={highlight}
                        className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-2 leading-snug"
                      >
                        <span
                          aria-hidden
                          className="mt-[0.7em] h-px w-3 bg-beam"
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
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-soft">
          Skills and education are in the{" "}
          <Link href="/about" className={`text-ink ${linkClass}`}>
            colophon
          </Link>
          .
        </p>
      </section>
    </Page>
  );
}
