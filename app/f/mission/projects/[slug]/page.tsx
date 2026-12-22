import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PatchRelief } from "@/flavors/mission/components/project/patch-relief";
import {
  SequenceRail,
  type Stage,
} from "@/flavors/mission/components/project/sequence-rail";
import { CatalogueImage } from "@/flavors/mission/components/projects/catalogue-image";
import { Page } from "@/flavors/mission/components/site/page";
import { buttonClass } from "@/flavors/mission/components/ui/button";
import { RichText } from "@/flavors/mission/components/ui/rich-text";
import {
  byLaunch,
  designation,
  designations,
  MAX_ORBITS,
  missionState,
  stateLabels,
  type MissionState,
} from "@/flavors/mission/lib/flight";
import { cn } from "@/flavors/mission/lib/utils";

import { getProjects } from "@/lib/data";
import { projectStatusLabels } from "@/lib/data/labels";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";

type Props = { params: Promise<{ slug: string }> };

/**
 * Every project is prerendered; one published after the build renders on its
 * first request once the `project` tag is expired, then stays cached.
 */
export const dynamicParams = true;

export const generateStaticParams = projectStaticParams;

/**
 * The shared project metadata, minus the site-wide card: this edition draws
 * each project's own card, with its patch (`opengraph-image.tsx` beside
 * this page), and an explicit `openGraph.images` would win over it.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { openGraph, ...rest } = await projectMetadata((await params).slug);
  if (!openGraph) return rest;
  const { images: _siteCard, ...card } = openGraph;
  return { ...rest, openGraph: card };
}

/** What each state means for the mission, read at the end of the sequence. */
const STATUS_NOTES: Record<MissionState, string> = {
  nominal: "In orbit and maintained: it still flies, and it is kept flying.",
  operational: "In orbit and in active service.",
  inflight: "Still climbing: work in progress, the last orbit not yet closed.",
  deorbited:
    "Mission complete. Archived: it decayed from orbit, and it stays on record.",
};

/** The names of the story's stages, by how many parts it has. */
function storyStages(count: number) {
  if (count === 1) return ["Flight report"];
  if (count === 2) return ["Ascent", "Orbit"];
  const names = ["Pre-launch", "Ascent", "Orbit"];
  return Array.from(
    { length: count },
    (_, i) => names[i] ?? `Extended ${i - names.length + 1}`
  );
}

/** A stage's mission time: counting down to the story, then up through it. */
const stageCode = (i: number, launchAt: number) =>
  i < launchAt
    ? `T-${launchAt - i}`
    : i === launchAt
      ? "T-0"
      : `T+${i - launchAt}`;

/**
 * One mission, read as its flight sequence: the objective, the vehicle (one
 * stage per technology aboard), the story stage by stage, then its status.
 * Each stage ends in a go/no-go poll; the rail beside it holds the patch in
 * relief, the stages as the page's navigation and a fuel line that fills as
 * the reader goes, then the launches either side on the manifest.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectShowcase(slug, byLaunch);
  if (!result) notFound();
  const { project, index, previous: prev, next, sections, figures } = result;
  const codes = designations(await getProjects());
  const state = missionState[project.status];
  const code = codes.get(project.id) ?? designation(project);
  const story = storyStages(sections.length);
  const launchAt = 2;

  const stages: Stage[] = [
    { id: "objective", code: "", name: "Objective" },
    { id: "vehicle", code: "", name: "Vehicle" },
    ...sections.map((section, i) => ({
      id: section.id,
      code: "",
      name: story[i] ?? "Flight report",
    })),
    { id: "status", code: "MET", name: "Status" },
  ].map((stage, i, all) => ({
    ...stage,
    code: i === all.length - 1 ? stage.code : stageCode(i, launchAt),
  }));
  const nextName = (i: number) => stages[i + 1]?.name.toLowerCase() ?? "";

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);
  const relief = (
    <PatchRelief
      id={`patch-${project.slug}`}
      name={project.name}
      code={code}
      state={state}
      technologies={project.stack.length}
      year={project.year}
      index={Math.max(0, index)}
      className="mx-auto w-full max-w-[19rem]"
    />
  );

  /** A stage's head: its mission time and name, then a title if the story has one. */
  const head = (i: number, title?: string, lead = false) => {
    const stage = stages[i];
    if (!stage) return null;
    return (
      <header className={cn("seq-stage-head", lead && "mb-0")}>
        <p className="label">
          <b className="font-semibold text-signal">{stage.code}</b>
          <span>{stage.name}</span>
        </p>
        <h2
          id={`${stage.id}-title`}
          tabIndex={-1}
          className={cn(
            "mt-3 outline-none",
            lead
              ? "max-w-[30ch] font-display text-[clamp(1.5rem,1.2rem+1vw,2.125rem)] leading-[1.12] font-bold tracking-[-0.02em]"
              : "text-h3"
          )}
        >
          {title ?? stage.name}
        </h2>
      </header>
    );
  };

  /** The go/no-go poll at a stage's foot. */
  const poll = (i: number) => {
    const stage = stages[i];
    if (!stage || i === stages.length - 1) return null;
    return (
      <label className="seq-poll">
        <input type="checkbox" data-go={stage.id} />
        <span className="seq-poll-box" aria-hidden />
        <span>
          <b>GO</b> for {nextName(i)}
        </span>
      </label>
    );
  };

  const orbits = Math.min(MAX_ORBITS, project.stack.length);
  const figure = project.image;

  return (
    <Page>
      <div className="mx-auto grid w-full max-w-[90rem] gap-x-10 px-gutter pt-[clamp(1.5rem,1rem+2vw,2.75rem)] lg:grid-cols-12">
        <SequenceRail
          stages={stages}
          head={relief}
          className="max-lg:order-last max-lg:mt-section lg:col-span-4 xl:col-span-3"
          foot={
            <nav aria-label="Other missions" className="seq-others">
              {prev ? (
                <Link href={`/projects/${prev.slug}`} className="seq-other">
                  <span className="label">
                    <span aria-hidden>↑ </span>Later launch ·{" "}
                    {codes.get(prev.id)}
                  </span>
                  <b>{prev.name}</b>
                </Link>
              ) : null}
              {next ? (
                <Link href={`/projects/${next.slug}`} className="seq-other">
                  <span className="label">
                    <span aria-hidden>↓ </span>Earlier launch ·{" "}
                    {codes.get(next.id)}
                  </span>
                  <b>{next.name}</b>
                </Link>
              ) : null}
              <Link
                href="/projects"
                className="rule-link inline-flex min-h-11 items-center font-display font-bold"
              >
                The full manifest
              </Link>
            </nav>
          }
        />

        <article className="min-w-0 lg:col-span-8 xl:col-span-8 xl:col-start-5">
          <header className="border-b-2 border-ink pb-6">
            <p className="flex flex-wrap gap-x-3.5 gap-y-1 label text-ink-soft">
              <b className="font-semibold text-signal">2.{index + 1}</b>
              <span>Mission {code} · flight sequence</span>
            </p>
            <h1 className="mt-3 -ml-[0.04em] text-title [overflow-wrap:anywhere]">
              {project.name}
            </h1>
          </header>

          <section
            id="objective"
            aria-labelledby="objective-title"
            className="seq-stage"
          >
            <div className="grid gap-x-8 gap-y-8 md:grid-cols-[minmax(0,1fr)_14rem]">
              {head(0, project.tagline, true)}
              <dl className="seq-facts">
                <div>
                  <dt>Designation</dt>
                  <dd>{code}</dd>
                </div>
                <div>
                  <dt>Launched</dt>
                  <dd>{project.year ?? "Undated"}</dd>
                </div>
                <div>
                  <dt>State</dt>
                  <dd className={cn(state === "inflight" && "text-signal")}>
                    {stateLabels[state]}
                  </dd>
                </div>
                <div>
                  <dt>Payload</dt>
                  <dd>{project.stack.length} aboard</dd>
                </div>
              </dl>
            </div>
            <div className="mt-8 lg:hidden">{relief}</div>
            {poll(0)}
          </section>

          <section
            id="vehicle"
            aria-labelledby="vehicle-title"
            className="seq-stage"
          >
            {head(1, "The vehicle, stage by stage")}
            {project.stack.length ? (
              <ol className="seq-vehicle">
                {project.stack.map((tech, i) => (
                  <li key={tech} data-orbit={i < orbits ? "" : undefined}>
                    <span className="label">Stage {i + 1}</span>
                    <b>{tech}</b>
                    <span className="label whitespace-nowrap">
                      {i < orbits ? (
                        <>
                          Orbit {i + 1}
                          <span className="max-sm:hidden"> on the patch</span>
                        </>
                      ) : (
                        "Aboard"
                      )}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-ink-soft">No payload recorded.</p>
            )}
            {figure ? (
              <figure className="m-0 mt-8">
                <CatalogueImage
                  image={figure}
                  sizes="(min-width: 64rem) 55vw, 100vw"
                  className="border border-rule-strong"
                />
                <figcaption className="mt-2 label">
                  <b className="font-semibold text-ink">Fig. 1</b>&nbsp;{" "}
                  {figure.alt}
                </figcaption>
              </figure>
            ) : null}
            {poll(1)}
          </section>

          {sections.map((section, i) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className="seq-stage"
            >
              {head(i + 2, section.heading)}
              <RichText
                value={section.body}
                className="max-w-[62ch] text-[1.125rem] leading-relaxed"
              />
              {figures[i] ? (
                <figure className="m-0 mt-8">
                  <CatalogueImage
                    image={figures[i].image}
                    sizes="(min-width: 64rem) 55vw, 100vw"
                    className="border border-rule-strong"
                  />
                  {figures[i].caption ? (
                    <figcaption className="mt-2 label">
                      {figures[i].caption}
                    </figcaption>
                  ) : null}
                </figure>
              ) : null}
              {poll(i + 2)}
            </section>
          ))}

          <section
            id="status"
            aria-labelledby="status-title"
            className="seq-stage"
          >
            {head(stages.length - 1, stateLabels[state])}
            <p className="flex items-start gap-3 text-lg">
              <i
                aria-hidden
                className={cn(
                  "mt-[0.55em] inline-block size-2.5 shrink-0 rounded-full",
                  state === "inflight"
                    ? "bg-signal"
                    : state === "deorbited"
                      ? "border-[1.5px] border-ink-faint"
                      : "bg-ink"
                )}
              />
              <span>
                {STATUS_NOTES[state]}{" "}
                <span className="text-ink-soft max-sm:block">
                  ({projectStatusLabels[project.status]})
                </span>
              </span>
            </p>
            {links.length > 0 ? (
              <div className="mt-8 flex flex-wrap gap-3">
                {links.map((link, i) => (
                  <a
                    key={link.href}
                    href={safeHref(link.href)}
                    target="_blank"
                    rel={EXTERNAL_REL}
                    className={buttonClass({
                      variant: i === 0 ? "signal" : "outline",
                    })}
                  >
                    {link.label} <span aria-hidden>↗</span>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ))}
              </div>
            ) : null}
          </section>
        </article>
      </div>
    </Page>
  );
}
