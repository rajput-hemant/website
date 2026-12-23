import type { Metadata } from "next";
import Link from "next/link";
import { NotebookTurn } from "@/flavors/herbarium/components/notebook/notebook-turn";
import { CopyEmail } from "@/flavors/herbarium/components/site/copy-email";
import { Page } from "@/flavors/herbarium/components/site/page";
import { ExternalLink } from "@/flavors/herbarium/components/ui/external-link";
import { RichText } from "@/flavors/herbarium/components/ui/rich-text";
import { floraOf, roman } from "@/flavors/herbarium/lib/herbarium";

import { sitePage } from "@/content/site";
import {
  getEducation,
  getProfile,
  getSiteIdentity,
  getSkills,
} from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/**
 * The collector's field notebook: a ruled book you turn page by page (a
 * native sideways scroller with snap points, so a swipe turns it too, and
 * the leaves bend over in 3D as they go). The field note is the bio, then
 * the kit (skills) as a packing list, the schooling as dated entries, and
 * the inside back cover: if found, return to.
 */
export default async function AboutPage() {
  const site = await getSiteIdentity();
  const [profile, skills, education] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
  ]);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);
  const leaves = [
    "field-note",
    ...(skills.length > 0 ? ["kit"] : []),
    ...(education.length > 0 ? ["schooling"] : []),
    "return",
  ];
  const folio = (id: string) => leaves.indexOf(id) + 1;

  return (
    <Page>
      <div className="mx-auto w-full max-w-[84rem] px-gutter pt-[clamp(1.75rem,1rem+2.5vw,3.5rem)]">
        <header className="grid gap-x-10 gap-y-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div>
            <p className="label">
              Field notebook No. {roman(1)} &middot; {floraOf(profile.location)}
            </p>
            <h1 className="mt-4 text-title">
              The <em>collector</em>
            </h1>
          </div>
          <p className="max-w-[34ch] text-soft sm:text-right">
            {page.description}
          </p>
        </header>

        <div className="notebook-wrap mt-8">
          <div
            id="notebook"
            role="region"
            aria-label="The collector's field notebook"
            tabIndex={0}
            className="notebook"
          >
            <section data-leaf aria-labelledby="leaf-note" className="leaf">
              <p className="leaf__folio">{folio("field-note")}</p>
              <h2 id="leaf-note" className="leaf__head">
                Field note
              </h2>
              <p className="leaf__meta">{profile.location}</p>
              <RichText value={profile.bio} className="leaf__prose" />
              <p className="leaf__sign">
                {profile.name}
                <span className="ml-3 label">Herb. {site.initials}</span>
              </p>
            </section>

            {skills.length > 0 ? (
              <section data-leaf aria-labelledby="leaf-kit" className="leaf">
                <p className="leaf__folio">{folio("kit")}</p>
                <h2 id="leaf-kit" className="leaf__head">
                  The collecting kit
                </h2>
                <p className="leaf__meta">
                  {total} items in {skills.length} bags
                </p>
                <div className="leaf__kit">
                  {skills.map((group) => (
                    <div key={group.id}>
                      <h3 className="leaf__sub">{group.title}</h3>
                      <ul className="leaf__ticks">
                        {group.items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {education.length > 0 ? (
              <section data-leaf aria-labelledby="leaf-school" className="leaf">
                <p className="leaf__folio">{folio("schooling")}</p>
                <h2 id="leaf-school" className="leaf__head">
                  Where the training was done
                </h2>
                <p className="leaf__meta">{education.length} entries</p>
                <ol className="leaf__entries">
                  {education.map((entry) => (
                    <li key={entry.id}>
                      <p className="leaf__date figures">
                        {years(entry.startYear, entry.endYear)}
                      </p>
                      <p className="leaf__entry">{entry.degree}</p>
                      <p className="text-soft">
                        {entry.institution}, {entry.location}
                        {entry.score ? (
                          <span className="ml-2 label">{entry.score}</span>
                        ) : null}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}

            <section
              data-leaf
              aria-labelledby="leaf-return"
              className="leaf leaf--back"
            >
              <p className="leaf__folio">{folio("return")}</p>
              <h2 id="leaf-return" className="leaf__head">
                If found, please return to
              </h2>
              <address className="leaf__address not-italic">
                <span className="text-h3">{profile.name}</span>
                <span className="text-soft">{profile.location}</span>
              </address>
              <ul className="leaf__ways">
                <li>
                  <a
                    href={`mailto:${profile.email}`}
                    className="inline-flex min-h-11 items-center break-all underline decoration-accent underline-offset-[0.22em]"
                  >
                    {profile.email}
                  </a>{" "}
                  <CopyEmail
                    email={profile.email}
                    className="inline-flex min-h-11 items-center label fine:hover:text-ink"
                  />
                </li>
                {profile.links.map((link) => (
                  <li key={link.url}>
                    <ExternalLink
                      href={link.url}
                      className="inline-flex min-h-11 items-center"
                    >
                      {link.label}
                    </ExternalLink>
                  </li>
                ))}
                <li>
                  <Link
                    href="/resume"
                    className="inline-flex min-h-11 items-center underline decoration-accent underline-offset-[0.22em]"
                  >
                    The curriculum vitae
                  </Link>
                </li>
                <li>
                  <Link
                    href="/ask"
                    className="inline-flex min-h-11 items-center underline decoration-accent underline-offset-[0.22em]"
                  >
                    Write a letter in public
                  </Link>
                </li>
              </ul>
            </section>
          </div>
          <div className="notebook-bar" data-print="hide">
            <NotebookTurn target="notebook" pages={leaves.length} />
          </div>
        </div>
      </div>
    </Page>
  );
}
