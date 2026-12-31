import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AtlasDefs } from "@/flavors/nephele/components/atlas/cloud-drawing";
import { GustButton } from "@/flavors/nephele/components/atlas/gust-button";
import { LazyPlateDrawing } from "@/flavors/nephele/components/atlas/lazy-drawings";
import { ObservedAt } from "@/flavors/nephele/components/atlas/observed-at";
import {
  CloudNumbers,
  PartsKey,
  SkyStage,
} from "@/flavors/nephele/components/atlas/sky";
import { Page } from "@/flavors/nephele/components/site/page";
import { Tissue } from "@/flavors/nephele/components/spread/tissue";
import { RichText } from "@/flavors/nephele/components/ui/rich-text";
import { levelOf, reading } from "@/flavors/nephele/lib/ascent";
import { cloudItem } from "@/flavors/nephele/lib/atlas/board";
import {
  abbreviation,
  classification,
  ETAGE_NAME,
  GENERA,
  km,
  noteOf,
  plateOf,
  roman,
  STATUS_NAME,
  type Cloud,
} from "@/flavors/nephele/lib/atlas/cloud";
import { featureOf } from "@/flavors/nephele/lib/atlas/frame";
import { collection, projectHref } from "@/flavors/nephele/lib/collection";
import {
  bindParts,
  sectionCost,
  toolsCost,
} from "@/flavors/nephele/lib/leaves";
import { platesFor } from "@/flavors/nephele/lib/station";

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { blockText } from "@/lib/data/sections";
import { safeHref } from "@/lib/safe-href";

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

/** A neighbouring plate: its cloud small, its number and its name. */
function Neighbour({
  cloud,
  label,
  end,
}: {
  cloud: Cloud;
  label: string;
  end?: boolean;
}) {
  return (
    <Link
      href={projectHref(cloud.slug)}
      data-scene-item={cloudItem(cloud.index)}
      className={`nf-plate-link group grid min-h-11 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-4 ${end ? "sm:grid-cols-[minmax(0,1fr)_4.5rem] sm:text-right" : ""}`}
    >
      <span
        className={`nf-sheet relative block aspect-square ${end ? "sm:order-2" : ""}`}
      >
        <LazyPlateDrawing
          cloud={cloud}
          id={`next-${cloud.index}`}
          className="absolute inset-[7%] block size-[86%]"
        />
      </span>
      <span className="grid gap-1">
        <span className="label">{label}</span>
        <span className="nf-plate-name text-h3">
          {cloud.name || "Untitled"}
        </span>
      </span>
    </Link>
  );
}

/** One part of the plate's text: its kicker, its heading and its body. */
type Part = {
  id: string;
  kicker: string;
  title: React.ReactNode;
  body: React.ReactNode;
};

/**
 * A leaf of the recto, with its folio: one part of the plate's text, or
 * several short ones bound together so the leaf reads as a page. The
 * first part's heading names the leaf; the others follow under their own.
 */
function Leaf({
  folio,
  of,
  parts,
}: {
  folio: number;
  of: number;
  parts: readonly Part[];
}) {
  const [first, ...rest] = parts;
  if (!first) return null;
  return (
    <section
      id={first.id}
      aria-labelledby={`${first.id}-title`}
      data-leaf={folio}
      className="nf-leaf"
    >
      <p className="label">{first.kicker}</p>
      <h2 id={`${first.id}-title`} className="mt-3 text-h2">
        {first.title}
      </h2>
      <div className="mt-6">{first.body}</div>
      {rest.map((part) => (
        <div key={part.id} id={part.id} className="nf-leaf-part">
          <p className="label">{part.kicker}</p>
          <h3 className="mt-2 text-h3">{part.title}</h3>
          <div className="mt-4">{part.body}</div>
        </div>
      ))}
      <p aria-hidden className="nf-folio figures">
        {roman(folio).toLowerCase()} / {roman(of).toLowerCase()}
      </p>
    </section>
  );
}

/**
 * One plate, as an atlas spreads it: on the verso the sky with the cloud
 * (live when the scene is up) under a tissue guard that carries the key,
 * lifted by drag or by its button; on the recto the text, a leaf at a
 * time: the observation, the story in its parts, and what it was made
 * with. On a phone the pages come one after the other and the leaves
 * swipe sideways; the page itself always scrolls.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectShowcase(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index, sections } = result;
  const c = collection(projects);
  const cloud = c.clouds[index];
  if (!cloud) notFound();
  const prev = c.clouds[index - 1];
  const next = c.clouds[index + 1];
  const count = c.clouds.length;
  const genus = GENERA[cloud.genus];

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const facts: { term: string; value: string }[] = [
    { term: "Genus", value: `${genus.name} (${genus.abbr})` },
    { term: "Species", value: cloud.species },
    { term: "Étage", value: ETAGE_NAME[genus.etage] },
    { term: "Met at", value: reading(levelOf(cloud)) },
    { term: "Base", value: km(cloud.base) },
    { term: "Summit", value: km(cloud.top) },
    { term: "Across", value: km(cloud.across) },
    { term: "Feature", value: featureOf(cloud) },
    { term: "Made", value: cloud.year ? String(cloud.year) : "Undated" },
    { term: "Status", value: STATUS_NAME[cloud.status] ?? cloud.status },
  ];

  const story = sections.filter((section) => section.body.length > 0);
  const image = project.image;
  const parts: Part[] = [
    ...story.map((section, i) => ({
      id: section.id,
      kicker: `The work, ${roman(i + 1).toLowerCase()}`,
      title: section.heading ?? (i === 0 ? "What it is" : "Further notes"),
      body: (
        <>
          {i === 0 && image ? (
            <Image
              src={image.url}
              alt={image.alt}
              width={image.width}
              height={image.height}
              placeholder={image.blurDataUrl ? "blur" : "empty"}
              {...(image.blurDataUrl !== undefined && {
                blurDataURL: image.blurDataUrl,
              })}
              sizes="(min-width: 64rem) 45vw, 100vw"
              className="mb-6 h-auto w-full"
            />
          ) : null}
          <RichText value={section.body} className="text-lead" />
        </>
      ),
    })),
    {
      id: "made-with",
      kicker: "The instruments",
      title: "Made with",
      body: (
        <>
          {project.stack.length > 0 ? (
            <ul className="nf-leaf-stack">
              {project.stack.map((item) => {
                // The other plates the same instrument was used on.
                const also = platesFor(item, c.projects)
                  .filter((p) => p.slug !== project.slug)
                  .map((p) => plateOf(c.projects.indexOf(p)));
                return (
                  <li key={item}>
                    <span>{item}</span>
                    <span className="nf-leaf-also label">
                      {also.length > 0
                        ? `Also Pl. ${also.join(", ")}`
                        : "This plate only"}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-soft">No tools named.</p>
          )}
          <div className="mt-6 text-sm text-soft">
            <p>
              {project.stack.length === 1
                ? "One tool sets"
                : `${project.stack.length} tools set`}{" "}
              its species, <span className="italic">{cloud.species}</span>.
            </p>
            <CloudNumbers cloud={cloud} className="mt-2" />
          </div>
        </>
      ),
    },
  ];
  // Short parts share a leaf, so no leaf is mostly blank paper.
  const bound = bindParts([
    ...story.map((section, i) =>
      sectionCost(
        section.body.reduce((n, block) => n + blockText(block).length, 0),
        i === 0 && !!image
      )
    ),
    toolsCost(project.stack.length),
  ]).map((group) =>
    group.flatMap((i) => {
      const part = parts[i];
      return part ? [part] : [];
    })
  );
  const leaves = 1 + bound.length;

  return (
    <Page>
      <AtlasDefs />
      <article aria-labelledby="plate-title" className="nf-atlas">
        <header className="nf-atlas-head">
          <p className="label">
            <Link
              href="/projects"
              className="inline-flex min-h-11 items-center fine:hover:text-accent"
            >
              The ascent
            </Link>{" "}
            <span aria-hidden>/</span> Plate {plateOf(index)} of{" "}
            {plateOf(count - 1)}
          </p>
          <h1 id="plate-title" className="text-title">
            {project.name}
          </h1>
          <p className="nf-atlas-line text-lead text-soft">{project.tagline}</p>
          {links.length > 0 ? (
            <ul data-print="hide" className="nf-atlas-links">
              {links.map((link) => (
                <li key={link.href}>
                  <a
                    href={safeHref(link.href)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="nf-atlas-link"
                  >
                    {link.label} <span aria-hidden>↗</span>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </header>

        <div className="nf-spread">
          <div className="nf-verso">
            <figure className="nf-sky nf-verso-plate">
              <div className="nf-verso-frame" data-tissue-frame>
                <SkyStage
                  sources={c.sources}
                  clouds={c.clouds}
                  focus={index}
                  route="project"
                  idPrefix="project"
                  shape="tall"
                  className="nf-verso-stage"
                />
                <Tissue cloud={cloud} />
              </div>
              <figcaption className="nf-verso-caption">
                <span className="label">
                  Pl. {plateOf(index)}, under its tissue
                </span>
                <span className="caption text-ink italic">
                  {classification(cloud)} ({abbreviation(cloud)})
                </span>
                <PartsKey clouds={c.clouds} focus={index} />
                <span className="text-faint">
                  <ObservedAt storm={cloud.genus === "cumulonimbus"} />
                </span>
              </figcaption>
            </figure>
            <div data-print="hide" className="nf-verso-tools">
              <button
                type="button"
                data-tissue-toggle
                aria-pressed="false"
                data-voice="hang"
                className="nf-tissue-button press"
              >
                <span aria-hidden className="nf-tissue-glyph" />
                Lift the tissue
              </button>
              <span className="nf-live-hint">
                <GustButton />
              </span>
            </div>
          </div>

          <div className="nf-recto">
            <div
              className="nf-leaves"
              data-leaves
              role="region"
              aria-label={`${project.name}, the text in ${leaves} leaves`}
              tabIndex={0}
            >
              <Leaf
                folio={1}
                of={leaves}
                parts={[
                  {
                    id: "observation",
                    kicker: "The observation",
                    title: (
                      <span className="italic">{classification(cloud)}</span>
                    ),
                    body: (
                      <>
                        <p className="text-lead">{noteOf(cloud)}</p>
                        <dl className="nf-leaf-facts">
                          {facts.map((fact) => (
                            <div key={fact.term}>
                              <dt className="label">{fact.term}</dt>
                              <dd className="figures">{fact.value}</dd>
                            </div>
                          ))}
                        </dl>
                      </>
                    ),
                  },
                ]}
              />
              {bound.map((group, i) => (
                <Leaf
                  key={group[0]?.id ?? i}
                  folio={i + 2}
                  of={leaves}
                  parts={group}
                />
              ))}
            </div>
            <div data-print="hide" className="nf-turns">
              <button
                type="button"
                data-leaf-turn="-1"
                className="nf-turn press"
                disabled
              >
                <span aria-hidden>←</span> Turn back
              </button>
              <span className="nf-turn-count label figures" data-leaf-count>
                Leaf 1 of {leaves}
              </span>
              <button
                type="button"
                data-leaf-turn="1"
                className="nf-turn press"
              >
                Turn the leaf <span aria-hidden>→</span>
              </button>
            </div>
          </div>
        </div>

        <nav
          aria-label="Neighbouring plates"
          data-print="hide"
          className="nf-atlas-neighbours"
        >
          {prev ? (
            <Neighbour cloud={prev} label={`← Plate ${plateOf(index - 1)}`} />
          ) : (
            <span />
          )}
          <Link href="/projects" className="nf-atlas-back label">
            Back to the ascent
          </Link>
          {next ? (
            <Neighbour
              cloud={next}
              label={`Plate ${plateOf(index + 1)} →`}
              end
            />
          ) : (
            <span />
          )}
        </nav>
      </article>
    </Page>
  );
}
