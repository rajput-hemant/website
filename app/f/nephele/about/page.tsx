import type { Metadata } from "next";
import Link from "next/link";
import { CopyEmail } from "@/flavors/nephele/components/site/copy-email";
import { Page } from "@/flavors/nephele/components/site/page";
import { Okta } from "@/flavors/nephele/components/station/okta";
import { ExternalLink } from "@/flavors/nephele/components/ui/external-link";
import { RichText } from "@/flavors/nephele/components/ui/rich-text";
import { RegisterWheel } from "@/flavors/nephele/components/wheel/register-wheel";
import { plateOf } from "@/flavors/nephele/lib/atlas/cloud";
import { collection, pad2 } from "@/flavors/nephele/lib/collection";
import { oktasOf, platesFor } from "@/flavors/nephele/lib/station";

import { sitePage } from "@/content/site";
import { getEducation, getProfile, getProjects, getSkills } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/**
 * The biography as the observer's station log: the station's particulars,
 * the remarks (the bio), then the register: a paper wheel (a volvelle) to
 * turn to each group of skills, and the ruled table, one row per group,
 * the group's cover in oktas and each entry seen on a plate a button that
 * finds the plates; then the training, and the address for correspondence.
 */
export default async function AboutPage() {
  const [profile, skills, education, projects] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
    getProjects(),
  ]);
  const c = collection(projects);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);
  const entries = skills.flatMap((group) =>
    group.items.map((item) => ({ group: group.id, item }))
  );
  const firstYear = Math.min(
    ...education.map((e) => e.startYear ?? e.endYear),
    ...(c.first !== null ? [c.first] : [])
  );

  return (
    <Page>
      <div className="nf-log">
        <header className="nf-log-head">
          <div>
            <p className="label">The observer&rsquo;s station log</p>
            <h1 className="mt-5 text-title">{page.title}</h1>
            <p className="mt-5 max-w-[36ch] text-lead text-soft">
              {page.description}
            </p>
          </div>
          <dl className="nf-log-particulars">
            <div>
              <dt className="label">Observer</dt>
              <dd>{profile.name}</dd>
            </div>
            <div>
              <dt className="label">Station</dt>
              <dd>{profile.location}</dd>
            </div>
            <div>
              <dt className="label">Register opened</dt>
              <dd className="figures">
                {Number.isFinite(firstYear) ? firstYear : "Undated"}
              </dd>
            </div>
            <div>
              <dt className="label">Entries</dt>
              <dd className="figures">
                {total} in {skills.length} groups
              </dd>
            </div>
          </dl>
        </header>

        <section aria-labelledby="remarks-heading" className="nf-log-remarks">
          <h2 id="remarks-heading" className="label">
            Remarks
          </h2>
          <div>
            <RichText value={profile.bio} className="nf-log-bio" />
            <p className="mt-6 caption text-soft italic">
              Entered by {profile.name}, {profile.location}
            </p>
          </div>
        </section>

        {skills.length > 0 ? (
          <section
            aria-labelledby="register-heading"
            className="nf-log-section"
            data-register
          >
            <div className="nf-log-section-head">
              <h2 id="register-heading" className="text-h2">
                The register
              </h2>
              <p className="max-w-[46ch] text-sm text-soft">
                What the observer works in, a group to each sector of the wheel
                and a row of the register, its cover in oktas. Turn the wheel to
                read a group; choose an entry below to find the plates it was
                observed on.
              </p>
            </div>
            <RegisterWheel
              groups={skills.map((group) => ({
                title: group.title,
                entries: group.items.map((item) => ({
                  name: item,
                  plates: platesFor(item, c.projects).length,
                })),
              }))}
            />
            <div className="nf-register-wrap">
              <table className="nf-register">
                <caption className="sr-only">
                  Skills by group, with how many in each
                </caption>
                <thead>
                  <tr>
                    <th scope="col">No.</th>
                    <th scope="col">Group</th>
                    <th scope="col">Cover</th>
                    <th scope="col">Entries observed</th>
                  </tr>
                </thead>
                <tbody>
                  {skills.map((group, row) => (
                    <tr key={group.id} data-row={row}>
                      <td className="nf-register-no figures">
                        {pad2(row + 1)}
                      </td>
                      <th scope="row">{group.title}</th>
                      <td className="nf-register-cover">
                        <Okta oktas={oktasOf(group.items.length)} />
                        <span className="figures">
                          {group.items.length}
                          <span className="sr-only"> entries</span>
                        </span>
                      </td>
                      <td>
                        <ul className="nf-register-entries">
                          {group.items.map((item) => {
                            const k = entries.findIndex(
                              (e) => e.group === group.id && e.item === item
                            );
                            const seen = platesFor(item, c.projects).length;
                            // Named on no plate: nothing to find, so plain text.
                            if (seen === 0)
                              return (
                                <li key={item}>
                                  <span className="nf-entry nf-entry-plain">
                                    {item}
                                  </span>
                                </li>
                              );
                            return (
                              <li key={item}>
                                <button
                                  type="button"
                                  aria-pressed="false"
                                  data-entry={k}
                                  aria-controls="register-remarks"
                                  className="nf-entry"
                                >
                                  {item}
                                  {seen > 0 ? (
                                    <sup className="nf-entry-seen figures">
                                      {seen}
                                      <span className="sr-only">
                                        {seen === 1 ? " plate" : " plates"}
                                      </span>
                                    </sup>
                                  ) : null}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div
              id="register-remarks"
              aria-live="polite"
              className="nf-register-remarks"
            >
              <p data-remark="none" className="text-soft">
                <span className="label">Remark</span> Choose an entry above; the
                figure beside it counts the plates it was seen on.
              </p>
              {entries.map((entry, k) => {
                const plates = platesFor(entry.item, c.projects);
                if (plates.length === 0) return null;
                return (
                  <div
                    key={`${entry.group}-${entry.item}`}
                    data-remark={k}
                    hidden
                  >
                    <p>
                      <span className="label">Remark</span>{" "}
                      <span className="italic">{entry.item}</span>
                      {`, observed on ${plates.length === 1 ? "one plate" : `${plates.length} plates`}:`}
                    </p>
                    <ul className="nf-remark-plates">
                      {plates.map((p) => {
                        const at = c.projects.indexOf(p);
                        return (
                          <li key={p.slug}>
                            <Link href={`/projects/${p.slug}`}>
                              <span className="label">Pl. {plateOf(at)}</span>{" "}
                              {p.name}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}

        {education.length > 0 ? (
          <section
            aria-labelledby="training-heading"
            className="nf-log-section"
          >
            <div className="nf-log-section-head">
              <h2 id="training-heading" className="text-h2">
                Training
              </h2>
            </div>
            <ol className="nf-training">
              {education.map((entry) => (
                <li key={entry.id}>
                  <span className="text-soft figures">
                    {years(entry.startYear, entry.endYear)}
                  </span>
                  <span>
                    <b className="block text-lead font-normal">
                      {entry.degree}
                    </b>
                    <span className="text-sm text-soft">
                      {entry.institution}, {entry.location}
                    </span>
                  </span>
                  {entry.score ? (
                    <span className="label">{entry.score}</span>
                  ) : (
                    <span />
                  )}
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        <section aria-labelledby="address-heading" className="nf-log-section">
          <div className="nf-log-section-head">
            <h2 id="address-heading" className="text-h2">
              Correspondence
            </h2>
            <p className="max-w-[40ch] text-sm text-soft">
              Observations, questions and offers of work are welcome at the
              station.
            </p>
          </div>
          <ul className="nf-address">
            <li>
              <a
                href={`mailto:${profile.email}`}
                className="nf-address-main [overflow-wrap:anywhere]"
              >
                {profile.email}
              </a>
              <CopyEmail
                email={profile.email}
                className="inline-flex min-h-11 items-center label fine:hover:text-ink"
              />
            </li>
            {profile.links.map((link) => (
              <li key={link.url}>
                <ExternalLink href={link.url} className="nf-address-link">
                  {link.label}
                </ExternalLink>
              </li>
            ))}
            <li>
              <Link href="/resume" className="nf-address-link">
                Resume
              </Link>
            </li>
            <li>
              <Link href="/ask" className="nf-address-link">
                Ask in public
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </Page>
  );
}
