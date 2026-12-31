import type { Metadata } from "next";
import Link from "next/link";
import { LazyDraftLift } from "@/flavors/jacquard/components/about/lazy-draft-lift";
import { LoomDraftFigure } from "@/flavors/jacquard/components/about/loom-draft-figure";
import { CardHead } from "@/flavors/jacquard/components/site/card-head";
import { Page } from "@/flavors/jacquard/components/site/page";
import { SceneSlot } from "@/flavors/jacquard/components/site/scene-slot";
import { ExternalLink } from "@/flavors/jacquard/components/ui/external-link";
import { MuseumLabel } from "@/flavors/jacquard/components/ui/museum-label";
import { RichText } from "@/flavors/jacquard/components/ui/rich-text";
import { drawdownWeave } from "@/flavors/jacquard/lib/scene/poses";
import { count } from "@/flavors/jacquard/lib/text";
import { loomDraft } from "@/flavors/jacquard/lib/tie-up";
import { buildDraft, objectDate } from "@/flavors/jacquard/lib/weave";

import { sitePage } from "@/content/site";
import {
  getEducation,
  getExperience,
  getNow,
  getProfile,
  getProjects,
  getSkills,
} from "@/lib/data";
import { formatDate, formatMonthYear } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/**
 * About as the loom's own paperwork: the curator's note and object label
 * beside the threading draft (skills as shafts, roles as treadles), then
 * the cloth that draft weaves, its provenance and its condition report.
 */
export default async function AboutPage() {
  const [profile, skills, education, experience, projects, now] =
    await Promise.all([
      getProfile(),
      getSkills(),
      getEducation(),
      getExperience(),
      getProjects(),
      getNow(),
    ]);
  const draft = buildDraft(projects);
  const loom = loomDraft(skills, experience);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);
  const current = experience.find((role) => !role.endDate);
  const first = loom.treadles[0]?.role;

  return (
    <Page>
      <LazyDraftLift />
      <CardHead
        card={5}
        kicker="Threading draft"
        title={page.title}
        lede={`${profile.headline}. The skills below are the warp; every role pressed its own treadle.`}
        facts={[
          `${count(total, "skill")} on ${count(loom.shafts.length, "shaft")}`,
          `${count(loom.treadles.length, "treadle")}`,
          ...(first
            ? [`In practice since ${formatMonthYear(first.startDate)}`]
            : []),
        ]}
      />

      <section
        aria-labelledby="draft-heading"
        className="mx-auto mt-12 grid w-full max-w-[90rem] gap-x-14 gap-y-10 px-gutter lg:grid-cols-[minmax(15rem,20rem)_minmax(0,1fr)]"
      >
        <div className="min-w-0">
          <h2 id="draft-heading" className="label">
            Curator&rsquo;s note
          </h2>
          <RichText
            value={profile.bio}
            className="mt-4 text-[1.0625rem] leading-relaxed"
          />
          <MuseumLabel
            className="mt-8"
            rows={[
              { label: "Maker", value: profile.name },
              {
                label: "Place",
                value: `${profile.location}, working remotely`,
              },
              ...(draft.years
                ? [{ label: "Date", value: objectDate(draft.years) }]
                : []),
              {
                label: "Status",
                value: current
                  ? `On the loom: ${current.title} at ${current.company}`
                  : "Resting between projects",
              },
            ]}
          />
        </div>
        <div className="min-w-0">
          <LoomDraftFigure draft={loom} />
          <ol
            aria-label="Treadling order, oldest role first"
            className="mt-8 grid gap-x-8 sm:grid-cols-2"
          >
            {loom.treadles.map((treadle, r) => (
              <li
                key={treadle.role.id}
                data-lift-row={r}
                data-scene-item={`role:${treadle.role.id}`}
                className="grid grid-cols-[2.25rem_minmax(0,1fr)] items-baseline border-b border-rule py-2"
              >
                <span className="label">{pad2(r + 1)}</span>
                <span className="min-w-0 text-sm leading-snug">
                  <Link
                    href={`/work#${treadle.role.id}`}
                    className="thread-link inline-flex min-h-6 min-w-6 items-center font-medium"
                  >
                    {treadle.role.company}
                  </Link>
                  <span className="block text-ink-soft">
                    {treadle.lifts.length
                      ? `Lifts ${treadle.lifts
                          .map((shaft) => loom.shafts[shaft]?.title ?? "")
                          .join(", ")}`
                      : "Tied to no shaft by its own words"}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section
        aria-labelledby="object-heading"
        className="mx-auto mt-section grid w-full max-w-[90rem] gap-x-14 gap-y-12 px-gutter lg:grid-cols-[minmax(15rem,20rem)_minmax(0,1fr)]"
      >
        <div>
          <h2 id="object-heading" className="label">
            The object
          </h2>
          <SceneSlot
            route="about"
            weave={drawdownWeave(loom)}
            caption="The drawdown as cloth, frontal: one pick per role, oldest at the rod, every skill in its kind's yarn. Point at a role or a skill to find it."
            className="mt-4 w-full max-w-[18rem] lg:max-w-none"
          />
        </div>
        <div className="grid content-start gap-12 md:grid-cols-2">
          {education.length > 0 ? (
            <div>
              <h2 id="provenance-heading" className="text-h3">
                Provenance
              </h2>
              <ol
                aria-labelledby="provenance-heading"
                className="mt-4 border-t border-rule-strong"
              >
                {education.map((entry) => (
                  <li
                    key={entry.id}
                    className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 border-b border-rule py-4"
                  >
                    <span className="font-mono text-sm text-ink-soft">
                      {years(entry.startYear, entry.endYear)}
                    </span>
                    <span>
                      <b className="block font-display text-xl leading-tight font-normal">
                        {entry.degree}
                      </b>
                      <span className="text-sm text-ink-soft">
                        {entry.institution}, {entry.location}
                      </span>
                      {entry.score ? (
                        <span className="mt-1 block font-mono text-sm text-ink-soft">
                          {entry.score}
                        </span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
          <div>
            <h2 id="condition-heading" className="text-h3">
              Condition report
            </h2>
            <MuseumLabel
              wide
              className="mt-4"
              rows={[
                ...(profile.availability
                  ? [{ label: "Availability", value: profile.availability }]
                  : []),
                {
                  label: "Warp",
                  value: `${count(draft.ends.length, "technology", "technologies")} across ${count(draft.picks.length, "woven project")}`,
                },
                { label: "Last examined", value: formatDate(now.updatedAt) },
                {
                  label: "Handling",
                  value:
                    "Questions welcome, in public on the sampler board or by email",
                },
              ]}
            />
            <h2 id="enquiries-heading" className="mt-10 text-h3">
              Enquiries
            </h2>
            <ul
              aria-labelledby="enquiries-heading"
              className="mt-4 border-t border-rule-strong"
            >
              {profile.links.map((link) => (
                <li key={link.url} className="border-b border-rule py-1">
                  <ExternalLink
                    href={link.url}
                    className="inline-flex min-h-11 items-center"
                  >
                    {link.label}
                  </ExternalLink>
                </li>
              ))}
              <li className="border-b border-rule py-1">
                <Link
                  href="/resume"
                  className="thread-link inline-flex min-h-11 items-center"
                >
                  The pattern card (resume)
                </Link>
              </li>
              <li data-print="hide" className="border-b border-rule py-1">
                <Link
                  href="/ask"
                  className="thread-link inline-flex min-h-11 items-center"
                >
                  Pin a question to the sampler board
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </Page>
  );
}
