import type { Metadata } from "next";
import Link from "next/link";
import { StabileWall } from "@/flavors/equipoise/components/objects/stabile-wall";
import { CopyEmail } from "@/flavors/equipoise/components/site/copy-email";
import { Page } from "@/flavors/equipoise/components/site/page";
import { ExternalLink } from "@/flavors/equipoise/components/ui/external-link";
import { linkClass } from "@/flavors/equipoise/components/ui/link-class";
import { RichText } from "@/flavors/equipoise/components/ui/rich-text";
import { Pinned, Study } from "@/flavors/equipoise/components/wall/pinned";
import { plural } from "@/flavors/equipoise/lib/collection";
import { study } from "@/flavors/equipoise/lib/wall";

import { sitePage } from "@/content/site";
import { getEducation, getProfile, getSkills } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/**
 * The studio wall: the biography pinned up as the main sheet, the
 * materials (skills) as a stabile with its groups listed beside it (on
 * paper, a card with a pencil study for each group), index cards for the
 * training, and a postcard with the address. Each sheet hangs from its own
 * pin, a little off true, and swings when touched.
 */
export default async function AboutPage() {
  const [profile, skills, education] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
  ]);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <Page>
      <div className="eq-wall">
        <div className="mx-auto grid max-w-[96rem] gap-x-10 gap-y-12 px-gutter py-[clamp(2.5rem,1.5rem+3vw,5rem)] lg:grid-cols-12">
          <header className="lg:col-span-4 lg:pt-6">
            <p className="label">Biography · the studio wall</p>
            <h1 className="mt-5 text-title">{page.title}</h1>
            <p className="mt-6 max-w-[32ch] text-lead text-soft">
              {page.description}
            </p>
            <p className="mt-6 caption text-soft">
              {profile.name}, {profile.location}
            </p>
          </header>

          <Pinned
            id="bio"
            as="section"
            aria-labelledby="bio-heading"
            className="eq-paper p-[clamp(1.5rem,1rem+2vw,3rem)] lg:col-span-7 lg:col-start-6 lg:self-start"
          >
            <h2 id="bio-heading" className="label">
              In brief
            </h2>
            <RichText
              value={profile.bio}
              className="mt-5 max-w-[40ch] text-[clamp(1.25rem,1rem+1vw,1.875rem)] leading-[1.3] font-medium tracking-[-0.018em]"
            />
          </Pinned>
        </div>

        {skills.length > 0 ? (
          <section
            aria-labelledby="materials-heading"
            className="mx-auto max-w-[96rem] px-gutter pb-[clamp(2.5rem,1.5rem+3vw,5rem)]"
          >
            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
              <h2 id="materials-heading" className="caption text-h2">
                Materials
              </h2>
              <p className="label">
                {plural(total, "skill")} in {plural(skills.length, "group")}
              </p>
            </div>
            <p
              className="mt-4 max-w-[52ch] text-sm text-soft"
              data-print="hide"
            >
              They stand as a stabile, one steel fin a group, its size the
              group&rsquo;s.{" "}
              <span className="hidden fine:inline">
                Drag it sideways, press a fin or a group, or use the arrow keys
                to turn it.
              </span>
              <span className="fine:hidden">
                Swipe it sideways, or tap a fin or a group, to turn it.
              </span>
            </p>
            <div className="mt-8">
              <StabileWall groups={skills} />
            </div>
            {/* On paper the stabile cannot turn: each group prints as a card. */}
            <ul className="eq-print-only mt-8 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {skills.map((group) => (
                <Pinned
                  key={group.id}
                  id={group.id}
                  as="li"
                  className="eq-paper eq-card p-5"
                >
                  <Study points={study(group.id, group.items.length)} />
                  <h3 className="mt-3 text-lead font-semibold tracking-[-0.015em]">
                    {group.title}
                  </h3>
                  <p className="mt-2 leading-relaxed text-soft">
                    {group.items.join(", ")}
                  </p>
                </Pinned>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="mx-auto grid max-w-[96rem] gap-x-8 gap-y-12 px-gutter pb-[clamp(3rem,2rem+3vw,6rem)] lg:grid-cols-12">
          {education.length > 0 ? (
            <section
              aria-labelledby="training-heading"
              className="lg:col-span-6"
            >
              <h2 id="training-heading" className="caption text-h2">
                Training
              </h2>
              <ol className="mt-8 grid gap-8">
                {education.map((entry) => (
                  <Pinned
                    key={entry.id}
                    id={entry.id}
                    as="li"
                    className="eq-paper eq-index-card p-5"
                  >
                    <p className="label figures">
                      {years(entry.startYear, entry.endYear)}
                      {entry.score ? ` · ${entry.score}` : ""}
                    </p>
                    <h3 className="mt-2 text-lead font-semibold">
                      {entry.degree}
                    </h3>
                    <p className="text-soft">
                      {entry.institution}, {entry.location}
                    </p>
                  </Pinned>
                ))}
              </ol>
            </section>
          ) : null}

          <section
            aria-labelledby="post-heading"
            className="lg:col-span-5 lg:col-start-8"
          >
            <h2 id="post-heading" className="caption text-h2">
              Correspondence
            </h2>
            <Pinned id="postcard" className="eq-paper eq-postcard mt-8 p-6">
              <a
                href={`mailto:${profile.email}`}
                className={`${linkClass} inline-flex min-h-11 items-center text-lead font-semibold [overflow-wrap:anywhere]`}
              >
                {profile.email}
              </a>
              <div>
                <CopyEmail
                  email={profile.email}
                  className="inline-flex min-h-11 items-center label fine:hover:text-ink"
                />
              </div>
              <ul className="mt-4 grid gap-x-6 border-t border-line pt-3 sm:grid-cols-2">
                {profile.links.map((link) => (
                  <li key={link.url}>
                    <ExternalLink
                      href={link.url}
                      className={`${linkClass} inline-flex min-h-11 items-center font-medium`}
                    >
                      {link.label}
                    </ExternalLink>
                  </li>
                ))}
                <li>
                  <Link
                    href="/resume"
                    className={`${linkClass} inline-flex min-h-11 items-center font-medium`}
                  >
                    Resume
                  </Link>
                </li>
                <li>
                  <Link
                    href="/ask"
                    className={`${linkClass} inline-flex min-h-11 items-center font-medium`}
                  >
                    Ask in public
                  </Link>
                </li>
              </ul>
            </Pinned>
          </section>
        </div>
      </div>
    </Page>
  );
}
