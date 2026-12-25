import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WeaveFocus } from "@/flavors/jacquard/components/draft/weave-focus";
import { CatalogueImage } from "@/flavors/jacquard/components/projects/catalogue-image";
import { LazyBandProgress } from "@/flavors/jacquard/components/projects/lazy-band-progress";
import { Materials } from "@/flavors/jacquard/components/projects/swatch-card";
import {
  CardHead,
  PunchedCard,
} from "@/flavors/jacquard/components/site/card-head";
import { Page } from "@/flavors/jacquard/components/site/page";
import { ScenePoster } from "@/flavors/jacquard/components/site/scene-poster";
import { SceneSlot } from "@/flavors/jacquard/components/site/scene-slot";
import { buttonClass } from "@/flavors/jacquard/components/ui/button";
import { RichText } from "@/flavors/jacquard/components/ui/rich-text";
import { cssVars } from "@/flavors/jacquard/lib/css-vars";
import { summarize } from "@/flavors/jacquard/lib/focus";
import { twillWeave } from "@/flavors/jacquard/lib/scene/poses";
import { count } from "@/flavors/jacquard/lib/text";
import { cn } from "@/flavors/jacquard/lib/utils";
import {
  accessions,
  buildDraft,
  byYear,
  kindNames,
  pickFor,
  type Draft,
} from "@/flavors/jacquard/lib/weave";

import { getSiteIdentity } from "@/lib/data";
import { projectStatusLabels } from "@/lib/data/labels";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import type { Project } from "@/lib/data/types";
import { pad2 } from "@/lib/pad2";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";

type Props = { params: Promise<{ slug: string }> };

/**
 * Every project is prerendered; one published after the build renders on its
 * first request once the `project` tag is expired, then stays cached.
 */
export const dynamicParams = true;

export const generateStaticParams = projectStaticParams;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return projectMetadata((await params).slug);
}

/** A project's punched card: one hole per end of the warp, punched where its pick raises it. */
function pickHoles(draft: Draft, project: Project) {
  const pick = pickFor(draft, project.slug);
  return draft.ends.map((end) => ({
    on: pick?.ends.includes(end.index) ?? false,
    kind: end.kind,
  }));
}

/**
 * One project, read as cloth woven by scroll: the page's punched card is
 * this project's pick, the cloth hangs on the loom beside the text and is
 * woven a pick at a time as the reader goes down, and each part of the
 * case study is a band with its selvedge label. The neighbouring cards in
 * the chain sit at the foot, half pulled out.
 */
export default async function ProjectPage({ params }: Props) {
  const site = await getSiteIdentity();
  const { slug } = await params;
  const result = await loadProjectShowcase(slug, byYear);
  if (!result) notFound();
  const { project, projects, sections, figures, previous, next } = result;
  const draft = buildDraft(projects);
  const pick = pickFor(draft, project.slug);
  const numbers = accessions(projects, site.initials);
  const accession = numbers.get(project.slug) ?? "";
  const kinds = [
    ...new Set(pick?.ends.flatMap((e) => draft.ends[e]?.kind ?? []) ?? []),
  ];
  const status = projectStatusLabels[project.status];

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const bands = sections.map((section, i) => ({
    ...section,
    band: `band-${section.id}`,
    label: section.heading ?? `Band ${pad2(i + 1)}`,
  }));

  return (
    <Page>
      <WeaveFocus summary={summarize(draft)} />
      <LazyBandProgress ids={bands.map((band) => band.band)} />
      {/* The loom stays on screen; paper gets this project's cloth, whole,
          beside the title. */}
      <div
        aria-hidden
        data-print-cloth
        className="float-right mt-6 mr-gutter hidden aspect-[5/6] w-[48mm] print:block"
      >
        <ScenePoster route="project" weave={twillWeave(draft, pick)} whole />
      </div>
      <CardHead
        card={2}
        kicker={`${pick ? `Pick ${pad2(pick.index + 1)} · ` : ""}${accession}`}
        title={project.name}
        lede={project.tagline}
        ends
        holes={pickHoles(draft, project)}
        facts={[
          `${project.year ?? "Undated"} · ${status}`,
          pick
            ? `${pick.ends.length} of ${draft.ends.length} ends`
            : "No stack recorded",
          ...(kinds.length
            ? [kinds.map((kind) => kindNames[kind]).join(", ")]
            : []),
        ]}
      >
        {links.length > 0 ? (
          <div className="mt-7 flex flex-wrap gap-3">
            {links.map((link, i) => (
              <a
                key={link.href}
                href={safeHref(link.href)}
                target="_blank"
                rel={EXTERNAL_REL}
                className={buttonClass({
                  variant: i === 0 ? "ink" : "outline",
                })}
              >
                {link.label} <span aria-hidden>↗</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ))}
          </div>
        ) : null}
      </CardHead>

      <div className="mx-auto mt-14 grid w-full max-w-[90rem] gap-x-14 gap-y-10 px-gutter lg:grid-cols-[minmax(16rem,22rem)_minmax(0,1fr)]">
        {/* On a phone the cloth stays with the text: a strip under the top
            of the screen while the bands are read, the cloth small at its
            left and the gauge filling beside it. From lg it hangs in the
            sticky aside with its caption and materials. */}
        <aside
          aria-label="The cloth on the loom"
          data-print="hide"
          className="z-20 max-lg:sticky max-lg:top-0 max-lg:-mx-gutter max-lg:flex max-lg:items-center max-lg:gap-4 max-lg:border-b max-lg:border-rule max-lg:bg-ground/95 max-lg:px-gutter max-lg:py-2 max-lg:backdrop-blur-sm lg:sticky lg:top-6 lg:self-start"
        >
          <SceneSlot
            route="project"
            weave={twillWeave(draft, pick)}
            caption={`${project.name}'s pick, stepped as a twill in the yarns of its materials, woven as you read. Drag it round to see the floats on the back.`}
            className="w-full max-lg:w-[4.5rem] max-lg:shrink-0 lg:max-w-none max-lg:[&_[data-scene-hint]]:hidden max-lg:[&_figcaption]:sr-only"
          />
          <div className="min-w-0 max-lg:flex-1">
            <p className="label lg:hidden">Woven as you read</p>
            <div
              data-band-gauge
              aria-hidden
              className="band-gauge h-1 overflow-hidden rounded-full bg-rule max-lg:mt-2 lg:mt-5"
            >
              <i className="block h-full origin-left bg-madder" />
            </div>
          </div>
          <div className="mt-6 max-lg:hidden">
            <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-y-2 border-t border-rule pt-4 text-sm leading-snug">
              <dt className="label leading-[1.9]">Materials</dt>
              <dd className="min-w-0">
                {project.stack.length ? (
                  <Materials draft={draft} stack={project.stack} />
                ) : (
                  "Not recorded"
                )}
              </dd>
              <dt className="label leading-[1.9]">Selvedge</dt>
              <dd className="font-mono text-[0.8125rem]">
                {project.name} · {accession}
              </dd>
            </dl>
          </div>
        </aside>

        <article aria-labelledby="note-heading" className="min-w-0">
          <h2 id="note-heading" className="sr-only">
            Case study
          </h2>
          {project.image ? (
            <CatalogueImage
              image={project.image}
              sizes="(min-width: 64rem) 60vw, 100vw"
              className="mb-12 rounded-[3px] shadow-card"
            />
          ) : null}
          {/* Each band is a stretch of cloth tall enough to weave over, so a
              short story still weaves pick by pick: the bands share about a
              screen and a tenth of reading between them. */}
          <ol
            className="bands grid"
            style={cssVars({
              "--band-min": `max(12rem, ${Math.round(110 / Math.max(1, bands.length))}vh)`,
            })}
          >
            {bands.map((band, i) => (
              <li
                key={band.id}
                id={band.band}
                className="band group/band grid scroll-mt-8 grid-cols-[1.25rem_minmax(0,1fr)] gap-x-5 border-t border-rule py-9 sm:gap-x-8 lg:min-h-[var(--band-min)]"
              >
                {/* The selvedge runs the band's whole length, its number
                    read up from the foot; it sizes to its label, never clips. */}
                <span
                  aria-hidden
                  className="selvedge-label flex min-h-[5.5rem] flex-col items-center self-start rounded-[1px] bg-ink py-3 text-ground"
                >
                  <span className="rotate-180 font-mono text-[0.5625rem] leading-5 tracking-[0.24em] whitespace-nowrap uppercase [writing-mode:vertical-rl]">
                    Band {pad2(i + 1)}
                  </span>
                </span>
                <div className="min-w-0">
                  {band.heading ? (
                    <h3 className="text-h3">{band.heading}</h3>
                  ) : null}
                  <RichText
                    value={band.body}
                    className={
                      band.heading
                        ? "mt-4 max-w-[62ch] text-[1.125rem] leading-relaxed"
                        : "max-w-[62ch] text-[1.125rem] leading-relaxed"
                    }
                  />
                </div>
              </li>
            ))}
          </ol>
          {figures.length > 0 ? (
            <div className="mt-6 grid gap-8">
              {figures.map((figure) => (
                <figure key={figure.id} className="m-0">
                  <CatalogueImage
                    image={figure.image}
                    sizes="(min-width: 64rem) 60vw, 100vw"
                    className="rounded-[3px] shadow-card"
                  />
                  {figure.caption ? (
                    <figcaption className="mt-2 text-sm text-ink-soft">
                      {figure.caption}
                    </figcaption>
                  ) : null}
                </figure>
              ))}
            </div>
          ) : null}
          <div className="mt-8 lg:hidden">
            <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-y-2 border-t border-rule pt-4 text-sm leading-snug">
              <dt className="label leading-[1.9]">Materials</dt>
              <dd className="min-w-0">
                {project.stack.length ? (
                  <Materials draft={draft} stack={project.stack} />
                ) : (
                  "Not recorded"
                )}
              </dd>
              <dt className="label leading-[1.9]">Selvedge</dt>
              <dd className="font-mono text-[0.8125rem]">
                {project.name} · {accession}
              </dd>
            </dl>
          </div>
          <p className="mt-2 border-t border-rule-strong pt-4 label">
            Fell · {count(bands.length, "band")} woven
          </p>
        </article>
      </div>

      <nav
        aria-label="Neighbouring cards"
        data-print="hide"
        className="mx-auto mt-10 w-full max-w-[90rem] px-gutter"
      >
        <p className="label">The chain either side</p>
        <ul className="mt-4 grid gap-5 sm:grid-cols-2">
          {[
            { project: previous, dir: "Previous" },
            { project: next, dir: "Next" },
          ].map(({ project: other, dir }) =>
            other ? (
              <li key={dir} className={dir === "Next" ? "sm:text-right" : ""}>
                <Link
                  href={`/projects/${other.slug}`}
                  className="neighbour group block min-h-11"
                >
                  <span className="block label">
                    {dir === "Previous" ? "← " : ""}
                    {dir} · {numbers.get(other.slug)}
                    {dir === "Next" ? " →" : ""}
                  </span>
                  <span className="mt-1 block font-display text-h3 transition-colors duration-(--duration-ui) ease-out fine:group-hover:text-madder">
                    {other.name}
                  </span>
                  <PunchedCard
                    holes={pickHoles(draft, other)}
                    className="mt-3 transition-transform duration-300 ease-out motion:fine:group-hover:-translate-y-1"
                  />
                </Link>
              </li>
            ) : (
              <li
                key={dir}
                className={cn(
                  "text-ink-faint",
                  dir === "Next" && "sm:text-right"
                )}
              >
                <span className="block label">
                  {dir === "Previous" ? "First card" : "Last card"}
                </span>
                <span className="mt-1 block font-display text-h3">
                  {dir === "Previous"
                    ? "The chain starts here"
                    : "The chain ends here"}
                </span>
                <PunchedCard
                  holes={draft.ends.map(() => ({ on: false }))}
                  className={cn(
                    "mt-3 opacity-60",
                    dir === "Next" && "sm:ml-auto"
                  )}
                />
              </li>
            )
          )}
        </ul>
        <p className="mt-8">
          <Link
            href="/projects"
            className="thread-link inline-flex min-h-11 items-center font-medium"
          >
            The whole drawdown
          </Link>
        </p>
      </nav>
    </Page>
  );
}
