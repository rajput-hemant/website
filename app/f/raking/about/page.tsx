import type { Metadata } from "next";
import Link from "next/link";
import { PostRings } from "@/flavors/raking/components/about/post-rings";
import { GardenPlate } from "@/flavors/raking/components/garden/garden-plate";
import { HangingScroll } from "@/flavors/raking/components/kakejiku/hanging-scroll";
import { Seal } from "@/flavors/raking/components/kakejiku/seal";
import { CopyEmail } from "@/flavors/raking/components/site/copy-email";
import { Page } from "@/flavors/raking/components/site/page";
import { ExternalLink } from "@/flavors/raking/components/ui/external-link";
import { linkClass } from "@/flavors/raking/components/ui/link-class";
import { RichText } from "@/flavors/raking/components/ui/rich-text";
import { collection, spell } from "@/flavors/raking/lib/collection";
import { ringsOf } from "@/flavors/raking/lib/rings";

import { sitePage } from "@/content/site";
import {
  getEducation,
  getExperience,
  getProfile,
  getProjects,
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
 * The biography as a hanging scroll in an alcove: the bio, the materials
 * worked in, the training, and the seal, read top to bottom in one narrow
 * column. Beside it, on the alcove's floor board, the ways to write; on
 * the other side a window onto a small courtyard of the garden's first
 * stones, live and raked like the garden itself.
 */
export default async function AboutPage() {
  const [profile, skills, education, projects, experience] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
    getProjects(),
    getExperience(),
  ]);
  // The alcove post: a growth ring for every year the training and the
  // roles name, up to this one.
  const yearOf = (date: string) => Number(date.slice(0, 4));
  const rings = ringsOf(
    education,
    experience.map((role) => ({
      company: role.company,
      title: role.title,
      startYear: yearOf(role.startDate),
      endYear: role.endDate ? yearOf(role.endDate) : undefined,
    })),
    new Date().getFullYear()
  );
  // Through the side window: the first stones of the garden, numbered as
  // they are everywhere else.
  const courtyard = collection(projects).sources.slice(0, 3);

  return (
    <Page>
      <div className="rl-alcove">
        <HangingScroll
          aria-labelledby="about-heading"
          className="rl-alcove-scroll"
        >
          <p className="label">Biography · {profile.location}</p>
          <h1 id="about-heading" className="mt-5 text-title">
            {page.title}
          </h1>
          <RichText
            value={profile.bio}
            className="mt-8 text-[clamp(1.25rem,1rem+0.8vw,1.625rem)] leading-[1.45] tracking-[-0.01em]"
          />

          {skills.length > 0 ? (
            <section aria-labelledby="materials-heading" className="mt-14">
              <h2 id="materials-heading" className="rl-kj-head">
                Materials
              </h2>
              <dl className="mt-5 grid gap-5">
                {skills.map((group) => (
                  <div key={group.id}>
                    <dt className="label text-ink">{group.title}</dt>
                    <dd className="mt-1.5 leading-relaxed text-soft">
                      {group.items.join(" · ")}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {education.length > 0 ? (
            <section aria-labelledby="training-heading" className="mt-14">
              <h2 id="training-heading" className="rl-kj-head">
                Training
              </h2>
              <ol className="mt-5 grid gap-5">
                {education.map((entry) => (
                  <li key={entry.id}>
                    <span className="label figures">
                      {years(entry.startYear, entry.endYear)}
                      {entry.score ? ` · ${entry.score}` : ""}
                    </span>
                    <b className="mt-1 block text-lead font-normal">
                      {entry.degree}
                    </b>
                    <span className="text-soft">
                      {entry.institution}, {entry.location}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          <footer className="mt-16 flex items-end justify-end gap-4">
            <span className="caption text-lead text-soft">{profile.name}</span>
            <Seal name={profile.name} className="size-12" />
          </footer>
        </HangingScroll>

        {courtyard.length > 0 ? (
          <figure className="rl-alcove-window" data-print="hide">
            <div className="rl-window-frame">
              <GardenPlate
                sources={courtyard}
                route="about"
                idPrefix="courtyard"
                shape="tall"
                view="above"
              />
            </div>
            <figcaption className="mt-4 text-sm text-soft">
              From the upper window, looking down on the garden&apos;s{" "}
              {courtyard.length === 1
                ? "first stone"
                : `first ${spell(courtyard.length)} stones`}{" "}
              in a courtyard raked in waves.
              <span data-print="hide">
                {" "}
                Draw across the gravel to rake your own lines through them.
              </span>
            </figcaption>
          </figure>
        ) : null}

        <aside aria-labelledby="write-heading" className="rl-alcove-side">
          <h2 id="write-heading" className="label">
            Correspondence
          </h2>
          <ul className="mt-4 grid border-t border-line-strong">
            <li className="border-b border-line py-2">
              <a
                href={`mailto:${profile.email}`}
                className={`${linkClass} inline-flex min-h-11 items-center [overflow-wrap:anywhere]`}
              >
                {profile.email}
              </a>
              <CopyEmail
                email={profile.email}
                className="ml-3 inline-flex min-h-11 items-center label fine:hover:text-ink"
              />
            </li>
            {profile.links.map((link) => (
              <li key={link.url} className="border-b border-line py-2">
                <ExternalLink
                  href={link.url}
                  className={`${linkClass} inline-flex min-h-11 items-center text-lead`}
                >
                  {link.label}
                </ExternalLink>
              </li>
            ))}
            <li className="border-b border-line py-2">
              <Link
                href="/resume"
                className={`${linkClass} inline-flex min-h-11 items-center text-lead`}
              >
                The resume, mounted to print
              </Link>
            </li>
            <li className="border-b border-line py-2">
              <Link
                href="/ask"
                className={`${linkClass} inline-flex min-h-11 items-center text-lead`}
              >
                Ask in public
              </Link>
            </li>
          </ul>
        </aside>
      </div>

      {rings.length > 0 ? (
        <section
          aria-labelledby="post-heading"
          className="rl-post-room"
          data-print="hide"
        >
          <div className="rl-post-head">
            <h2 id="post-heading" className="label">
              The alcove post
            </h2>
            <p className="mt-3 max-w-[40ch] text-soft">
              The alcove&apos;s cedar post, cut across: a ring for every year of
              the training and the work, from{" "}
              <span className="figures">{rings[0]?.year}</span> at the heart to
              this year under the bark. Press a ring, or draw across the grain,
              to read its year.
            </p>
          </div>
          <PostRings rings={rings} seed={profile.name} />
        </section>
      ) : null}
    </Page>
  );
}
