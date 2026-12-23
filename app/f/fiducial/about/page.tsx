import type { Metadata } from "next";
import Link from "next/link";
import {
  initialsOf,
  Logbook,
  LogEntry,
  LogSection,
} from "@/flavors/fiducial/components/logbook/logbook";
import { LogbookCover } from "@/flavors/fiducial/components/logbook/logbook-cover";
import { CopyEmail } from "@/flavors/fiducial/components/site/copy-email";
import { Page } from "@/flavors/fiducial/components/site/page";
import { ExternalLink } from "@/flavors/fiducial/components/ui/external-link";
import { RichText } from "@/flavors/fiducial/components/ui/rich-text";
import { filmNumbers } from "@/flavors/fiducial/lib/chamber/model";
import { collection } from "@/flavors/fiducial/lib/collection";

import { sitePage } from "@/content/site";
import {
  getEducation,
  getExperience,
  getProfile,
  getProjects,
  getSiteIdentity,
  getSkills,
} from "@/lib/data";
import { formatMonthYear } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/**
 * The biography as the scanner's logbook: who keeps it, the shifts worked
 * (every role, dated), the instruments signed out (skills), the training,
 * and where to write. Each line signed with the keeper's initials.
 */
export default async function AboutPage() {
  const [site, profile, skills, education, experience, projects] =
    await Promise.all([
      getSiteIdentity(),
      getProfile(),
      getSkills(),
      getEducation(),
      getExperience(),
      getProjects(),
    ]);
  const init = initialsOf(site.name);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);
  const { roll } = filmNumbers(collection(projects).sources);
  const contents = [
    { id: "kept", title: "Kept by" },
    ...(experience.length > 0
      ? [{ id: "shifts", title: "Shifts worked" }]
      : []),
    ...(skills.length > 0
      ? [{ id: "instruments", title: "Instruments signed out" }]
      : []),
    ...(education.length > 0 ? [{ id: "training", title: "Training" }] : []),
    { id: "write", title: "Correspondence" },
  ];

  return (
    <Page>
      <div className="fd-desk">
        <LogbookCover
          inside={
            <div className="fd-plate-inside">
              <p aria-hidden className="fd-bookplate-mark">
                Scanning logbook · No. {roll}
              </p>
              <h1 className="fd-bookplate-title">{page.title}</h1>
              <p className="fd-bookplate-lede">{page.description}</p>
              <p className="fd-bookplate-keeper">
                <span className="label">Kept by</span>
                <span className="fd-bookplate-name">{site.name}</span>
                <span className="text-soft">{profile.location}</span>
              </p>
            </div>
          }
          front={
            <div className="fd-cover-label">
              <span className="fd-cover-kind">Logbook</span>
              <span className="fd-cover-rule" />
              <span>Bubble chamber scanning</span>
              <span>No. {roll}</span>
              <span className="fd-cover-name">{site.name}</span>
            </div>
          }
          index={
            <nav aria-label="Contents of the logbook" className="fd-leaf-index">
              <p className="label">Contents</p>
              <ol>
                {contents.map((c, i) => (
                  <li key={c.id}>
                    <a href={`#${c.id}`} className="fd-leaf-link">
                      <span>{c.title}</span>
                      <span aria-hidden className="fd-leaf-dots" />
                      <span className="figures">p. {i + 1}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          }
        />
      </div>

      <div className="mx-auto max-w-[96rem] px-gutter">
        <Logbook heads={["Date", "Entry", "Init."]} folio={`${init} · p. 1`}>
          <LogSection id="kept-heading" anchor="kept" title="Kept by">
            <LogEntry when={profile.location} initials={init}>
              <RichText value={profile.bio} className="fd-ledger-bio" />
              {profile.availability ? (
                <p className="fd-ledger-remark">{profile.availability}</p>
              ) : null}
            </LogEntry>
          </LogSection>

          {experience.length > 0 ? (
            <LogSection
              id="shifts-heading"
              anchor="shifts"
              title="Shifts worked"
            >
              {experience.map((role) => (
                <LogEntry
                  key={role.id}
                  initials={init}
                  when={
                    <>
                      {formatMonthYear(role.startDate)}
                      <br />
                      to {role.endDate ? formatMonthYear(role.endDate) : "now"}
                    </>
                  }
                >
                  <p>
                    <Link href={`/work#${role.id}`} className="fd-ledger-link">
                      {role.company}
                    </Link>
                    <span className="fd-ledger-sep">, </span>
                    {role.title}
                    {role.endDate ? null : (
                      <span className="fd-ledger-on"> On shift</span>
                    )}
                  </p>
                  {role.note ? (
                    <p className="fd-ledger-remark">{role.note}</p>
                  ) : null}
                </LogEntry>
              ))}
            </LogSection>
          ) : null}

          {skills.length > 0 ? (
            <LogSection
              id="instruments-heading"
              anchor="instruments"
              title={`Instruments signed out (${total})`}
            >
              {skills.map((group) => (
                <LogEntry key={group.id} when={group.title} initials={init}>
                  <p className="fd-ledger-items">
                    {group.items.map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </p>
                </LogEntry>
              ))}
            </LogSection>
          ) : null}

          {education.length > 0 ? (
            <LogSection
              id="training-heading"
              anchor="training"
              title="Training"
            >
              {education.map((entry) => (
                <LogEntry
                  key={entry.id}
                  when={years(entry.startYear, entry.endYear)}
                  initials={init}
                >
                  <p>{entry.degree}</p>
                  <p className="fd-ledger-remark">
                    {entry.institution}, {entry.location}
                    {entry.score ? ` · ${entry.score}` : ""}
                  </p>
                </LogEntry>
              ))}
            </LogSection>
          ) : null}

          <LogSection id="write-heading" anchor="write" title="Correspondence">
            <LogEntry when="Post" initials={init}>
              <p className="fd-ledger-write">
                <a href={`mailto:${profile.email}`} className="fd-ledger-link">
                  {profile.email}
                </a>
                <CopyEmail email={profile.email} className="fd-ledger-copy" />
              </p>
            </LogEntry>
            {profile.links.map((link) => (
              <LogEntry key={link.url} when={link.label} initials={init}>
                <p>
                  <ExternalLink href={link.url} className="fd-ledger-link">
                    {link.url.replace(/^https?:\/\/(www\.)?/, "")}
                  </ExternalLink>
                </p>
              </LogEntry>
            ))}
            <LogEntry when="On file" initials={init}>
              <p>
                <Link href="/resume" className="fd-ledger-link">
                  The resume
                </Link>
                <span className="fd-ledger-sep"> · </span>
                <Link href="/ask" className="fd-ledger-link">
                  Ask in public
                </Link>
              </p>
            </LogEntry>
          </LogSection>
        </Logbook>
      </div>
    </Page>
  );
}
