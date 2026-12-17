import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bench } from "@/flavors/benchlight/components/bench/bench";
import { SignDrawing } from "@/flavors/benchlight/components/bench/sign-drawing";
import { Page } from "@/flavors/benchlight/components/site/page";
import { buttonClass } from "@/flavors/benchlight/components/ui/button";
import { Container } from "@/flavors/benchlight/components/ui/container";
import { actionLinkClass } from "@/flavors/benchlight/components/ui/link-class";
import { PageHeader } from "@/flavors/benchlight/components/ui/page-header";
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

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectPage,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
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

/** One job: its sign on the bench, its story, its work order, and its neighbours. */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectPage(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index } = result;
  const c = collection(projects);
  const card = c.cards[index];
  if (!card) notFound();
  const { sign } = card;
  const prev = c.cards[index - 1];
  const next = c.cards[index + 1];
  const count = c.signs.length;

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const facts: { term: string; value: string }[] = [
    { term: "Gas", value: sign.fill.gas },
    { term: "Glass", value: sign.fill.glass },
    { term: "Bore", value: `${sign.diameter} mm` },
    { term: "Tube", value: metres(sign.stats.tube) },
    { term: "Bends", value: String(sign.stats.ribbon + sign.stats.crossfire) },
    { term: "Electrodes", value: String(sign.stats.electrodes) },
  ];

  return (
    <Page>
      <PageHeader
        part={`Job ${signNo(index)} of ${signNo(count - 1)}`}
        title={project.name}
        lede={project.tagline}
        meta={[
          { label: "Made", value: card.year ?? "Undated" },
          {
            label: "Status",
            value: STATUS_NAME[sign.status] ?? sign.status,
          },
          { label: "Tools", value: String(project.stack.length) },
        ]}
        aside={
          <section aria-labelledby="note-heading" className="lg:pt-1">
            <h2 id="note-heading" className="label">
              Work order
            </h2>
            <p className="mt-3 text-h3">
              {fillName(sign.fill)}, lit {lightName(sign.fill)}
            </p>
            <p className="mt-2 max-w-[52ch] text-sm text-soft">
              {FILL_GLOSS[sign.fill.key]}
            </p>
            <p className="mt-3 max-w-[52ch] text-sm text-soft">
              {benderNote(sign)}
            </p>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 border-t border-line sm:grid-cols-3 print:grid-cols-3">
              {facts.map((fact) => (
                <div key={fact.term} className="border-b border-line py-2.5">
                  <dt className="label">{fact.term}</dt>
                  <dd className="mt-1 text-sm figures">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        }
      >
        {links.length > 0 ? (
          <div data-print="hide" className="mt-9 flex flex-wrap gap-3">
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
      </PageHeader>

      <div className="bn-figure mt-[clamp(2.5rem,1rem+4vw,5rem)] print:mt-8">
        <Bench
          sources={c.sources}
          signs={c.signs}
          focus={index}
          route="project"
          number={1}
        />
      </div>

      <Container className="mt-section grid gap-x-12 gap-y-14 lg:grid-cols-12 print:mt-10 print:grid-cols-2 print:gap-x-8">
        <section aria-labelledby="story-heading" className="lg:col-span-6">
          <h2 id="story-heading" className="label">
            About the work
          </h2>
          {project.image ? (
            <div className="mt-6">
              <Image
                src={project.image.url}
                alt={project.image.alt}
                width={project.image.width}
                height={project.image.height}
                placeholder={project.image.blurDataUrl ? "blur" : "empty"}
                {...(project.image.blurDataUrl !== undefined && {
                  blurDataURL: project.image.blurDataUrl,
                })}
                sizes="(min-width: 64rem) 50vw, 100vw"
                className="h-auto w-full"
              />
            </div>
          ) : null}
          <RichText value={project.description} className="mt-6 text-lead" />
          {project.stack.length > 0 ? (
            <div className="mt-12">
              <h2 className="label">Made with</h2>
              <ul className="mt-2 grid grid-cols-2 gap-x-5 border-t border-line">
                {project.stack.map((item) => (
                  <li
                    key={item}
                    className="border-b border-line py-2.5 text-sm"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
        <aside
          aria-labelledby="drawing-heading"
          className="print-keep lg:col-span-5 lg:col-start-8"
        >
          <h2 id="drawing-heading" className="label">
            The pattern, No. {signNo(index)}
          </h2>
          <figure className="mt-4">
            <span className="bn-plate relative block aspect-[8/5]">
              <SignDrawing
                sign={sign}
                uid={`pattern-${sign.index}`}
                className="absolute top-[7%] left-[6%] h-[81%] w-[88%]"
              />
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
            </figcaption>
          </figure>
        </aside>
      </Container>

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
            Every sign
          </Link>
          {next ? (
            <Neighbour
              card={next}
              label={`No. ${signNo(index + 1)} →`}
              end
            />
          ) : null}
        </div>
      </Container>
    </Page>
  );
}
