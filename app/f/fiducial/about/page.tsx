import type { Metadata } from "next";
import Link from "next/link";
import {
  initialsOf,
  LogEntry,
  Logbook,
  LogSection,
} from "@/flavors/fiducial/components/logbook/logbook";
import { CopyEmail } from "@/flavors/fiducial/components/site/copy-email";
import { FrameTitle } from "@/flavors/fiducial/components/site/frame-title";
import { Page } from "@/flavors/fiducial/components/site/page";
import { ExternalLink } from "@/flavors/fiducial/components/ui/external-link";
import { RichText } from "@/flavors/fiducial/components/ui/rich-text";

import { sitePage } from "@/content/site";
import {
  getEducation,
  getExperience,
  getProfile,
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
  const [site, profile, skills, education, experience] = await Promise.all([
    getSiteIdentity(),
    getProfile(),
    getSkills(),
    getEducation(),
    getExperience(),
  ]);
  const init = initialsOf(site.name);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <Page>
      <FrameTitle
        path="/about"
        title={page.title}
        lede={<p>{page.description}</p>}
        aside={
          <span>
            Logbook kept by {site.name}
            <br />
            {profile.location}
          </span>
        }
      />

      <div className="mx-auto max-w-[96rem] px-gutter">
        <Logbook heads={["Date", "Entry", "Init."]} folio={`${init} · p. 1`}>
          <LogSection id="kept-heading" title="Kept by">
            <LogEntry when={profile.location} initials={init}>
              <RichText value={profile.bio} className="fd-ledger-bio" />
              {profile.availability ? (
                <p className="fd-ledger-remark">{profile.availability}</p>
              ) : null}
            </LogEntry>
          </LogSection>

          {experience.length > 0 ? (
            <LogSection id="shifts-heading" title="Shifts worked">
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
            <LogSection id="training-heading" title="Training">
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

          <LogSection id="write-heading" title="Correspondence">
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
