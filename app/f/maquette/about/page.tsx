import type { Metadata } from "next";
import Link from "next/link";
import {
  LazyReviewTable,
  type ReviewItem,
} from "@/flavors/maquette/components/model/lazy-review-table";
import { CopyEmail } from "@/flavors/maquette/components/site/copy-email";
import { Page } from "@/flavors/maquette/components/site/page";
import { Container } from "@/flavors/maquette/components/ui/container";
import { ExternalLink } from "@/flavors/maquette/components/ui/external-link";
import { actionLinkClass } from "@/flavors/maquette/components/ui/link-class";
import { RichText } from "@/flavors/maquette/components/ui/rich-text";
import { SCALE } from "@/flavors/maquette/lib/model";
import { SITE } from "@/flavors/maquette/lib/sun";
import { cssVars } from "@/flavors/maquette/lib/utils";

import { sitePage } from "@/content/site";
import { getEducation, getProfile, getSkills } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The bench's boards in turn: white card, basswood, grey card, foam. */
const SAMPLE_MATERIALS: readonly ReviewItem["material"][] = [
  "card",
  "wood",
  "grey",
  "foam",
];

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/** The model shop: the wall label, the skills as material samples on the bench, the schooling in strata, the door. */
export default async function AboutPage() {
  const [profile, skills, education] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
  ]);
  // Laid down in order: the most recent stratum on top.
  const strata = [...education].sort((a, b) => b.endYear - a.endYear);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <Page>
      <Container className="pt-[clamp(1.5rem,0.75rem+2.5vw,3rem)]">
        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="caps">Room 04 · Wall label</p>
            <h1 className="mt-3 -ml-[0.04em] text-display tracking-[-0.035em]">
              {page.title}
            </h1>
            <p className="mt-5 max-w-[34ch] font-display text-lead tracking-[-0.005em]">
              {page.description}
            </p>
            <dl className="mt-8 grid grid-cols-3 gap-x-6 border-t border-line pt-3 num">
              <div>
                <dt>Studio</dt>
                <dd className="mt-1 text-sm text-ink">{profile.location}</dd>
              </div>
              <div>
                <dt>On the bench</dt>
                <dd className="mt-1 text-sm text-ink">{total} samples</dd>
              </div>
              <div>
                <dt>Scale</dt>
                <dd className="mt-1 text-sm text-ink">{SCALE}</dd>
              </div>
            </dl>
          </div>
          <section
            aria-labelledby="back-heading"
            className="mq-label self-start lg:col-span-7"
          >
            <p className="num">
              {profile.name}, {profile.location}, {SITE.lat}° N
            </p>
            <h2 id="back-heading" className="mt-6 caps">
              About the maker
            </h2>
            <RichText
              value={profile.bio}
              className="mt-4 max-w-[46ch] font-display text-[clamp(1.25rem,1rem+1vw,1.875rem)] leading-[1.25] font-light tracking-[-0.015em]"
            />
            <p className="mt-6 num">
              Card, basswood and foam. Made remote, for teams in the US and UK.
            </p>
          </section>
        </div>
      </Container>

      {skills.length > 0 ? (
        <Container
          as="section"
          aria-labelledby="shelf-heading"
          className="mt-section print:break-inside-avoid"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line pb-3">
            <h2
              id="shelf-heading"
              className="font-display text-h2 tracking-[-0.02em]"
            >
              Skills, as material samples
            </h2>
            <p className="num">
              {total} samples on {skills.length} boards
            </p>
          </div>
          <div className="mt-8">
            <LazyReviewTable
              route="about"
              items={skills.map((group, k): ReviewItem => ({
                id: `sample:${group.id}`,
                n: k + 1,
                name: group.title,
                material:
                  SAMPLE_MATERIALS[k % SAMPLE_MATERIALS.length] ?? "card",
                storeys: Math.min(
                  4,
                  Math.max(1, Math.ceil(group.items.length / 3))
                ),
              }))}
              size={{ cols: 3, rows: 2 }}
              named
              label={`${skills.length} sample boards on the bench, each as tall as its skills`}
              hint="Point at a board to lift it · click one to find it"
              stageClassName="aspect-[21/9] max-sm:aspect-[4/3]"
              frames={[
                { aspect: 21 / 9, className: "max-sm:hidden" },
                { aspect: 4 / 3, className: "sm:hidden" },
              ]}
            />
          </div>
          <ul className="mq-bench mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {skills.map((group, k) => (
              <li
                key={group.id}
                data-scene-item={`sample:${group.id}`}
                className="mq-sample"
              >
                <p className="num text-[#202326]!">Board {pad2(k + 1)}</p>
                <h3 className="mt-2 font-display text-lead">{group.title}</h3>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <li key={item} className="mq-chip">
                      {item}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </Container>
      ) : null}

      {education.length > 0 ? (
        <Container
          as="section"
          aria-labelledby="school-heading"
          className="mt-section print:break-inside-avoid"
        >
          <div className="grid gap-x-12 gap-y-6 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2
                id="school-heading"
                className="font-display text-h2 tracking-[-0.02em]"
              >
                Education, in strata
              </h2>
              <p className="mt-3 max-w-[32ch] text-soft">
                Where I learned to build, laid down in order: the most recent on
                top, each as thick as the years it took.
              </p>
            </div>
            <ol className="mq-strata lg:col-span-8">
              {strata.map((entry) => (
                <li
                  key={entry.id}
                  style={cssVars({
                    "--years": String(
                      Math.max(
                        1,
                        entry.endYear - (entry.startYear ?? entry.endYear)
                      )
                    ),
                  })}
                  className="mq-stratum"
                >
                  <span className="num text-sm text-ink">
                    {years(entry.startYear, entry.endYear)}
                  </span>
                  <span>
                    <b className="block font-display text-lead font-normal">
                      {entry.degree}
                    </b>
                    <span className="text-soft">
                      {entry.institution}, {entry.location}
                    </span>
                  </span>
                  {entry.score ? (
                    <span className="num sm:text-right">{entry.score}</span>
                  ) : null}
                </li>
              ))}
            </ol>
          </div>
        </Container>
      ) : null}

      <Container
        as="section"
        aria-labelledby="reach-heading"
        className="mt-section"
      >
        <h2
          id="reach-heading"
          className="border-b border-line pb-3 font-display text-h2 tracking-[-0.02em]"
        >
          The studio door is open
        </h2>
        <ul className="grid gap-x-10 gap-y-2 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <li>
            <a
              href={`mailto:${profile.email}`}
              className={`${actionLinkClass} text-lead break-all`}
            >
              {profile.email}
            </a>
            <div>
              <CopyEmail
                email={profile.email}
                className="inline-flex min-h-11 items-center num fine:hover:text-ink"
              />
            </div>
          </li>
          {profile.links.map((link) => (
            <li key={link.url}>
              <ExternalLink
                href={link.url}
                className="inline-flex min-h-11 items-center font-display text-lead"
              >
                {link.label}
              </ExternalLink>
            </li>
          ))}
          <li>
            <Link href="/resume" className={`${actionLinkClass} text-lead`}>
              The spec sheet (resume)
            </Link>
          </li>
          <li>
            <Link href="/ask" className={`${actionLinkClass} text-lead`}>
              Ask a question in public
            </Link>
          </li>
        </ul>
      </Container>
    </Page>
  );
}
