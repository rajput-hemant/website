import type { Metadata } from "next";
import Link from "next/link";
import { QualificationPanel } from "@/flavors/mission/components/about/qualification-panel";
import { PatchRelief } from "@/flavors/mission/components/project/patch-relief";
import { ManualHead } from "@/flavors/mission/components/site/manual-head";
import { Page } from "@/flavors/mission/components/site/page";
import { ExternalLink } from "@/flavors/mission/components/ui/external-link";
import { RichText } from "@/flavors/mission/components/ui/rich-text";
import {
  designations,
  flightPlan,
  launchLabel,
  MAX_ORBITS,
  revision,
} from "@/flavors/mission/lib/flight";
import { qualifications } from "@/flavors/mission/lib/qualifications";
import { cn } from "@/flavors/mission/lib/utils";

import { sitePage } from "@/content/site";
import {
  getEducation,
  getExperience,
  getNow,
  getProfile,
  getProjects,
  getSiteIdentity,
  getSkills,
} from "@/lib/data";
import type { Education } from "@/lib/data/types";
import { pageMetadata } from "@/lib/metadata";
import { pad2 } from "@/lib/pad2";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** Channels the footer already carries; the dossier lists the rest. */
const IN_FOOTER = new Set(["GitHub", "LinkedIn"]);

/**
 * Training on the same time axis as Fig. 2: each course a hatched bar, the
 * ground tests before launch, then the flight itself from T-0 to today.
 */
/** Fig. 3 drawn `W` units wide; the axis starts half a year before the first entry. */
function TrainingPlot({
  education,
  launchYear,
  firstTest,
  thisYear,
  W,
  id,
  className,
}: {
  education: readonly Education[];
  launchYear: number;
  firstTest: number | null;
  thisYear: number;
  W: number;
  id: string;
  className: string;
}) {
  const begin = (e: Education) => e.startYear ?? e.endYear - 1;
  const first = Math.min(
    launchYear,
    firstTest ?? launchYear,
    ...education.map(begin)
  );
  const from = first - 0.5;
  const to = thisYear + 1.2;
  const x = (year: number) => ((year - from) / (to - from)) * W;
  const ROW = 34;
  const rows = education.length;
  const H = 34 + rows * ROW + 40;
  const flightY = 34 + rows * ROW + 4;
  const years = Array.from(
    { length: thisYear - first + 2 },
    (_, i) => first + i
  );
  const hatch = `train-hatch-${id}`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={cn("traj block h-auto w-full overflow-visible", className)}
      aria-hidden
    >
      <defs>
        <pattern
          id={hatch}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1="0" y1="0" x2="0" y2="6" className="hl" />
        </pattern>
      </defs>
      {years.map((year) => (
        <g key={year}>
          <line
            className="tk"
            x1={x(year)}
            x2={x(year)}
            y1={H - 22}
            y2={H - 16}
          />
          <text className="tx" x={x(year)} y={H - 4} textAnchor="middle">
            {W < 600 ? `’${String(year).slice(2)}` : year}
          </text>
        </g>
      ))}
      <line className="axis" x1="0" x2={W} y1={H - 22} y2={H - 22} />
      {education.map((entry, i) => {
        const a = x(begin(entry));
        const b = x(entry.endYear);
        const y = 34 + i * ROW;
        // The label starts over its bar, moved left only as far as it must
        // to stay inside the plot (9.5px mono runs about 6.6 units a letter).
        const label = entry.degree.toUpperCase();
        const lx = Math.max(0, Math.min(a, W - label.length * 6.6));
        return (
          <g key={entry.id}>
            <rect
              x={a}
              y={y - 12}
              width={Math.max(4, b - a)}
              height="12"
              fill={`url(#${hatch})`}
              stroke="currentColor"
              strokeOpacity="0.4"
            />
            <text className="tl" x={lx} y={y - 17}>
              {label}
            </text>
          </g>
        );
      })}
      {firstTest !== null ? (
        <line
          className="cont"
          x1={x(firstTest)}
          x2={x(launchYear)}
          y1={flightY}
          y2={flightY}
        />
      ) : null}
      <line
        className="arc on"
        x1={x(launchYear)}
        x2={x(thisYear + 0.95)}
        y1={flightY}
        y2={flightY}
      />
      <path className="red" d={`M${x(launchYear)} ${flightY - 1}l-4 -7h8z`} />
      <text
        className="tx t0"
        x={x(launchYear)}
        y={flightY - 12}
        textAnchor="middle"
      >
        T-0
      </text>
    </svg>
  );
}

function TrainingStrip({
  education,
  launchYear,
  firstTest,
  thisYear,
}: {
  education: readonly Education[];
  launchYear: number;
  firstTest: number | null;
  thisYear: number;
}) {
  const props = { education, launchYear, firstTest, thisYear };
  // A wide plot and a narrow one, as Fig. 2 does: the narrow one is drawn
  // at a phone's own width, so its type stays at reading size.
  return (
    <figure className="m-0">
      <TrainingPlot
        {...props}
        W={960}
        id="w"
        className="train-wide max-md:hidden"
      />
      <TrainingPlot
        {...props}
        W={360}
        id="n"
        className="train-narrow md:hidden"
      />
      <figcaption className="mt-2 label">
        <b className="font-semibold text-ink">Fig. 3</b>&nbsp; Training before
        launch, the ground tests (dotted) and the flight (red), in years.
      </figcaption>
    </figure>
  );
}

/**
 * The crew dossier: a personnel record set as a filled-in form, the crew
 * patch in relief, the remarks as numbered crew notes, qualifications as a
 * panel of lamps lit by the missions and phases that flew them, and
 * training on the flight's own time axis.
 */
export default async function AboutPage() {
  const [profile, skills, education, experience, projects, now, site] =
    await Promise.all([
      getProfile(),
      getSkills(),
      getEducation(),
      getExperience(),
      getProjects(),
      getNow(),
      getSiteIdentity(),
    ]);
  const flight = flightPlan(experience, projects, new Date());
  const codes = designations(projects);
  const groups = qualifications(skills, projects, experience, flight, codes);
  const current = flight.phases.findLast((p) => p.b === null);
  const { plan } = revision(now.updatedAt, site.initials);
  const launchYear = Math.floor(flight.t0 / 12);
  const notes = profile.bio;
  const links = profile.links.filter((link) => !IN_FOOTER.has(link.label));
  const thisYear = Number(now.updatedAt.slice(0, 4));

  const fields: { label: string; value: React.ReactNode; wide?: boolean }[] = [
    { label: "Name", value: profile.name, wide: true },
    { label: "Designation", value: plan },
    { label: "Launch site", value: profile.location },
    { label: "T-0", value: launchLabel(flight) },
    {
      label: "Status",
      value: (
        <span className={profile.availability ? "text-signal" : undefined}>
          {profile.availability ?? "Busy, but reading mail"}
        </span>
      ),
    },
    {
      label: "Current assignment",
      value: current
        ? `${current.code} ${current.company}, ${current.title}`
        : "Between phases",
      wide: true,
    },
    { label: "Missions flown", value: projects.length },
    { label: "Phases flown", value: flight.phases.length },
  ];

  return (
    <Page>
      <ManualHead
        section="5.0"
        job="Crew dossier · personnel record"
        title={page.title}
        lede="The record behind the flight: who, from where, qualified on what, and trained how."
      />

      <section
        aria-labelledby="record-heading"
        className="mx-auto mt-10 grid w-full max-w-[90rem] gap-x-8 gap-y-10 px-gutter lg:grid-cols-12"
      >
        <div className="min-w-0 lg:col-span-8">
          <h2 id="record-heading" className="dossier-title">
            <b>5.1</b> Personnel record · form {plan}
          </h2>
          <dl className="dossier">
            {fields.map((field, i) => (
              <div key={field.label} data-wide={field.wide ? "" : undefined}>
                <dt>
                  <span>{pad2(i + 1)}</span> {field.label}
                </dt>
                <dd>{field.value}</dd>
              </div>
            ))}
            <div data-wide="" data-tall="">
              <dt>
                <span>{pad2(fields.length + 1)}</span> Remarks
              </dt>
              <dd>
                <ol className="dossier-notes">
                  {notes.map((block, i) => (
                    <li key={block._key ?? i}>
                      <span aria-hidden className="label">
                        N-{pad2(i + 1)}
                      </span>
                      <RichText value={[block]} />
                    </li>
                  ))}
                </ol>
              </dd>
            </div>
          </dl>
        </div>
        <figure className="m-0 lg:col-span-4">
          <p className="label text-ink-soft">
            <b className="font-semibold text-ink">Fig. 1</b>&nbsp; Crew patch
          </p>
          <PatchRelief
            id="crew-patch"
            name={profile.name}
            code={plan}
            state={current ? "inflight" : "nominal"}
            technologies={Math.min(MAX_ORBITS, flight.phases.length)}
            year={launchYear}
            index={0}
            className="mx-auto mt-4 w-full max-w-[20rem]"
          />
          <figcaption className="mt-4 label">
            One orbit per phase flown, up to five; tilt it.
          </figcaption>
        </figure>
      </section>

      {skills.length > 0 ? (
        <section
          aria-labelledby="quals-heading"
          className="mx-auto mt-section w-full max-w-[90rem] px-gutter"
        >
          <h2 id="quals-heading" className="dossier-title">
            <b>5.2</b> Qualifications
          </h2>
          <QualificationPanel groups={groups} />
        </section>
      ) : null}

      {education.length > 0 ? (
        <section
          aria-labelledby="training-heading"
          className="mx-auto mt-section w-full max-w-[90rem] px-gutter"
        >
          <h2 id="training-heading" className="dossier-title">
            <b>5.3</b> Training
          </h2>
          <ol className="mt-4 grid gap-x-8 md:grid-cols-2">
            {education.map((entry) => (
              <li
                key={entry.id}
                className="grid gap-1 border-b border-rule py-4"
              >
                <span className="label">
                  {entry.startYear && entry.startYear !== entry.endYear
                    ? `${entry.startYear} TO ${entry.endYear}`
                    : entry.endYear}
                  {entry.score ? ` · ${entry.score}` : ""}
                </span>
                <b className="font-display text-xl font-bold">{entry.degree}</b>
                <span className="text-ink-soft">
                  {entry.institution}, {entry.location}
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-8">
            <TrainingStrip
              education={education}
              launchYear={launchYear}
              firstTest={flight.pre?.from ?? null}
              thisYear={thisYear}
            />
          </div>
        </section>
      ) : null}

      <section
        aria-labelledby="links-heading"
        className="mx-auto mt-section w-full max-w-[90rem] px-gutter"
      >
        <h2 id="links-heading" className="dossier-title">
          <b>5.4</b> Further records
        </h2>
        <ul className="mt-2 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          <li className="border-b border-rule py-1">
            <Link
              href="/resume"
              className="rule-link inline-flex min-h-11 items-center"
            >
              The crew record (resume)
            </Link>
          </li>
          <li className="border-b border-rule py-1">
            <Link
              href="/work"
              className="rule-link inline-flex min-h-11 items-center"
            >
              Every phase, briefed
            </Link>
          </li>
          <li className="border-b border-rule py-1">
            <Link
              href="/ask"
              className="rule-link inline-flex min-h-11 items-center"
            >
              Open a channel on capcom
            </Link>
          </li>
          {links.map((link) => (
            <li key={link.url} className="border-b border-rule py-1">
              <ExternalLink
                href={link.url}
                className="inline-flex min-h-11 items-center"
              >
                {link.label}
              </ExternalLink>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}
