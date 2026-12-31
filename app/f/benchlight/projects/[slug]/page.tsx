import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bench } from "@/flavors/benchlight/components/bench/bench";
import { SignDrawing } from "@/flavors/benchlight/components/bench/sign-drawing";
import { Transformer } from "@/flavors/benchlight/components/bench/transformer";
import { Page } from "@/flavors/benchlight/components/site/page";
import { buttonClass } from "@/flavors/benchlight/components/ui/button";
import { Container } from "@/flavors/benchlight/components/ui/container";
import { actionLinkClass } from "@/flavors/benchlight/components/ui/link-class";
import { RichText } from "@/flavors/benchlight/components/ui/rich-text";
import {
  collection,
  STATUS_NAME,
  type Card,
} from "@/flavors/benchlight/lib/collection";
import { signItem } from "@/flavors/benchlight/lib/neon/board";
import {
  benderNote,
  FILL_GLOSS,
  fillName,
  lightName,
  metres,
  signNo,
} from "@/flavors/benchlight/lib/neon/sign";
import { readingsOf } from "@/flavors/benchlight/lib/reading";
import { cssVars } from "@/flavors/benchlight/lib/utils";

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import type { ProjectSection } from "@/lib/data/types";
import { safeHref } from "@/lib/safe-href";
import { transitionName } from "@/lib/showcase/view-transition";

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

/** A neighbouring job: its sign small, its number and its name. */
function Neighbour({
  card,
  label,
  end,
}: {
  card: Card;
  label: string;
  end?: boolean;
}) {
  const { sign } = card;
  return (
    <Link
      href={card.href}
      data-scene-item={signItem(sign.index)}
      className={`bn-card-link group grid min-h-11 grid-cols-[6rem_minmax(0,1fr)] items-center gap-4 ${end ? "sm:grid-cols-[minmax(0,1fr)_6rem] sm:text-right" : ""}`}
    >
      <span
        className={`bn-plate relative block aspect-[8/5] ${end ? "sm:order-2" : ""}`}
      >
        <SignDrawing
          sign={sign}
          uid={`near-${sign.index}`}
          className="absolute top-[10%] left-[8%] h-[80%] w-[84%]"
        />
      </span>
      <span className="grid gap-1">
        <span className="label">{label}</span>
        <span className="bn-card-name text-h3">{sign.name || "Untitled"}</span>
      </span>
    </Link>
  );
}

/** A section of the story, with its heading when it has one. */
function Part({
  section,
  level,
}: {
  section: ProjectSection;
  level: "on" | "off";
}) {
  return (
    <section
      aria-labelledby={section.heading ? `${level}-${section.id}` : undefined}
      className="bn-part"
    >
      {section.heading ? (
        <h3 id={`${level}-${section.id}`} className="text-h3">
          {section.heading}
        </h3>
      ) : null}
      <RichText value={section.body} className="mt-3" />
    </section>
  );
}

/**
 * One job, read two ways. Its sign on the bench, and under it the
 * transformer: off, the page is the pattern, the spec and how the work
 * was made; on, the sign lights and the page turns to what the work does
 * and what came of it. The story's sections fall to the reading they
 * belong to (lib/reading.ts); nothing is written that the project does
 * not say.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectShowcase(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index, sections, figures } = result;
  const c = collection(projects);
  const card = c.cards[index];
  if (!card) notFound();
  const { sign } = card;
  const prev = c.cards[index - 1];
  const next = c.cards[index + 1];
  const count = c.signs.length;
  const { off, on } = readingsOf(sections, project.stack);

  // The source is how it was made: it hangs in the unlit reading.
  const links = [
    { label: "See it live", href: project.live },
    ...(project.live
      ? []
      : [{ label: "Source on GitHub", href: project.github }]),
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const facts: { term: string; value: string }[] = [
    { term: "Gas", value: sign.fill.gas },
    { term: "Glass", value: sign.fill.glass },
    { term: "Bore", value: `${sign.diameter} mm` },
    { term: "Tube", value: metres(sign.stats.tube) },
    { term: "Bends", value: String(sign.stats.ribbon + sign.stats.crossfire) },
    { term: "Electrodes", value: String(sign.stats.electrodes) },
  ];
  const status = STATUS_NAME[sign.status] ?? sign.status;

  return (
    <Page>
      <Container className="bn-job-head pt-[clamp(2rem,1rem+3vw,4rem)]">
        <p className="bn-job-line">
          <Link href="/projects" className="bn-job-back">
            <span aria-hidden>←</span> The wall
          </Link>
          <span>
            Job {signNo(index)} of {signNo(count - 1)}
          </span>
          <span>{status}</span>
          <span>{card.year ?? "Undated"}</span>
        </p>
        <h1 className="bn-job-name">{project.name}</h1>
        <p className="bn-job-tagline">{project.tagline}</p>
      </Container>

      {/*
       * The sign the wall's tag opened, laid on the bench (wall.tsx): it
       * lands on the box the bench draws it in. The stage draws only the
       * signs this page can point at, its own and its two neighbours.
       */}
      <div className="bn-figure mt-[clamp(1.5rem,1rem+2vw,3rem)] print:mt-6">
        <Bench
          sources={c.sources}
          signs={c.signs.filter((s) => Math.abs(s.index - index) <= 1)}
          focus={index}
          route="project"
          number={1}
          controls={false}
          lift={transitionName("bn-sign", project.slug)}
        />
      </div>

      <div
        className="bn-reading mt-[clamp(3rem,2rem+3vw,5rem)]"
        style={cssVars({ "--bn-glow": sign.fill.lit })}
      >
        <Container className="bn-reading-bar">
          <Transformer />
          <p id="reading-note" className="bn-reading-note">
            One page, two readings. With the transformer off you read the
            pattern: the spec and how the work was made. Switch it on and the
            sign lights; the page turns to what the work does.
          </p>
        </Container>

        <Container className="bn-faces">
          <section aria-labelledby="face-off" className="bn-face bn-face-off">
            <h2 id="face-off" className="bn-face-head">
              <span className="bn-face-pos">Off</span> The pattern, and how it
              was made
            </h2>
            <div className="bn-face-grid">
              <figure className="bn-face-figure print-keep">
                <span className="bn-plate relative block aspect-[8/5]">
                  <SignDrawing
                    sign={sign}
                    uid={`pattern-${sign.index}`}
                    className="absolute top-[7%] left-[6%] h-[81%] w-[88%]"
                  />
                  <span aria-hidden className="bn-plate-no">
                    No. {signNo(index)}
                  </span>
                </span>
                <figcaption className="mt-4 grid gap-1 text-sm text-soft">
                  <span className="text-ink">
                    {sign.monogram
                      ? `Monogram: ${sign.legend.join("")}`
                      : `Legend: ${sign.legend.join(" / ")}`}
                  </span>
                  <span>
                    Drawn full size at a 64 mm x-height; dashed runs are the
                    back-bends, painted out.
                  </span>
                  <span className="bn-face-note">{benderNote(sign)}</span>
                </figcaption>
              </figure>
              <div className="bn-face-making min-w-0">
                {off.length > 0 ? (
                  <div className="bn-face-story">
                    <h3 className="label">From the job notes</h3>
                    {off.map((section) => (
                      <Part key={section.id} section={section} level="off" />
                    ))}
                  </div>
                ) : null}
                {project.stack.length > 0 ? (
                  <div className="bn-made-with print-keep">
                    <h3 className="label">Made with</h3>
                    <ul className="bn-stack">
                      {project.stack.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {project.github ? (
                  <p data-print="hide" className="mt-6">
                    <a
                      href={safeHref(project.github)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={actionLinkClass}
                    >
                      Read the source <span aria-hidden>↗</span>
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </p>
                ) : null}
                <div className="bn-work-order print-keep">
                  <h3 className="label">Work order</h3>
                  <p className="mt-3 text-h3">
                    {fillName(sign.fill)}, lit {lightName(sign.fill)}
                  </p>
                  <p className="mt-2 max-w-[52ch] text-sm text-soft">
                    {FILL_GLOSS[sign.fill.key]}
                  </p>
                  <dl className="bn-spec">
                    {facts.map((fact) => (
                      <div key={fact.term}>
                        <dt className="label">{fact.term}</dt>
                        <dd className="mt-1 text-sm figures">{fact.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </div>
          </section>

          <section aria-labelledby="face-on" className="bn-face bn-face-on">
            <h2 id="face-on" className="bn-face-head">
              <span className="bn-face-pos">On</span> What it does, and what
              came of it
            </h2>
            <div className="bn-face-grid">
              <div className="bn-face-story min-w-0">
                <h3 className="label">From the brief</h3>
                {on.map((section) => (
                  <Part key={section.id} section={section} level="on" />
                ))}
                {links.length > 0 ? (
                  <div data-print="hide" className="mt-10 flex flex-wrap gap-3">
                    {links.map((link, i) => (
                      <a
                        key={link.href}
                        href={safeHref(link.href)}
                        target="_blank"
                        rel="noopener noreferrer"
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
              </div>
              <div className="min-w-0">
                {project.image ? (
                  <Image
                    src={project.image.url}
                    alt={project.image.alt}
                    width={project.image.width}
                    height={project.image.height}
                    placeholder={project.image.blurDataUrl ? "blur" : "empty"}
                    {...(project.image.blurDataUrl !== undefined && {
                      blurDataURL: project.image.blurDataUrl,
                    })}
                    sizes="(min-width: 64rem) 40vw, 100vw"
                    className="mb-8 h-auto w-full"
                  />
                ) : (
                  <figure className="bn-face-lit print-keep mb-8">
                    <span className="bn-plate bn-plate-lit relative block aspect-[8/5]">
                      <SignDrawing
                        sign={sign}
                        uid={`lit-${sign.index}`}
                        className="absolute top-[7%] left-[6%] h-[81%] w-[88%]"
                      />
                    </span>
                    <figcaption className="mt-3 text-sm text-soft">
                      No. {signNo(index)} lit: {fillName(sign.fill)}, burning{" "}
                      {lightName(sign.fill)}.
                    </figcaption>
                  </figure>
                )}
                {figures.map((figure) => (
                  <figure key={figure.id} className="mb-8">
                    <Image
                      src={figure.image.url}
                      alt={figure.image.alt}
                      width={figure.image.width}
                      height={figure.image.height}
                      sizes="(min-width: 64rem) 40vw, 100vw"
                      className="h-auto w-full"
                    />
                    {figure.caption ? (
                      <figcaption className="mt-2 text-sm text-soft">
                        {figure.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                ))}
                <dl className="bn-spec bn-spec-on">
                  <div>
                    <dt className="label">Status</dt>
                    <dd className="mt-1 text-sm">{status}</dd>
                  </div>
                  <div>
                    <dt className="label">Made</dt>
                    <dd className="mt-1 text-sm figures">
                      {card.year ?? "Undated"}
                    </dd>
                  </div>
                  <div>
                    <dt className="label">Tools</dt>
                    <dd className="mt-1 text-sm figures">
                      {project.stack.length}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>
        </Container>
      </div>

      <Container
        as="nav"
        aria-label="Neighbouring signs"
        data-print="hide"
        className="mt-section"
      >
        <div className="grid items-center gap-6 border-t border-line-strong pt-6 sm:grid-cols-3">
          {prev ? (
            <Neighbour card={prev} label={`← No. ${signNo(index - 1)}`} />
          ) : (
            <span />
          )}
          <Link
            href="/projects"
            className={`${actionLinkClass} self-center sm:justify-self-center`}
          >
            Back to the wall
          </Link>
          {next ? (
            <Neighbour card={next} label={`No. ${signNo(index + 1)} →`} end />
          ) : null}
        </div>
      </Container>
    </Page>
  );
}
