import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Enlarger } from "@/flavors/darkroom/components/print/enlarger";
import { TestStrip } from "@/flavors/darkroom/components/print/test-strip";
import { Page } from "@/flavors/darkroom/components/site/page";
import { SceneSlot } from "@/flavors/darkroom/components/site/scene-slot";
import { printName } from "@/flavors/darkroom/components/table/light-table";
import { Art } from "@/flavors/darkroom/components/ui/art";
import { buttonClass } from "@/flavors/darkroom/components/ui/button";
import { Container } from "@/flavors/darkroom/components/ui/container";
import { RichText } from "@/flavors/darkroom/components/ui/rich-text";
import {
  contactSheet,
  development,
  edgeCodes,
  ROLL,
  STOCK,
} from "@/flavors/darkroom/lib/roll";
import { encodeBoard } from "@/flavors/darkroom/lib/scene/prints";
import { testStrip } from "@/flavors/darkroom/lib/test-strip";

import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import { blockText } from "@/lib/data/sections";
import { pad2 } from "@/lib/pad2";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";
import { backTypes, forwardTypes } from "@/lib/showcase/view-transition";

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

/** A short name for a section with no heading: its first few words. */
const firstWords = (text: string, count = 4) => {
  const words = text.split(/\s+/).filter(Boolean);
  return words.length > count
    ? `${words.slice(0, count).join(" ")}…`
    : words.join(" ");
};

/**
 * One frame, developing. The frame grows out of the contact sheet into the
 * tray, and comes up there like a print; the enlarger beside it crops it.
 * The story is a test strip: each section an exposure, stepped across the
 * top, the one being read circled. The facts are written on the back of
 * the print, and the strip the frame was cut from is the way on.
 */
/** Unexposed leader frames, so a strip near the roll's ends keeps five. */
function leader(count: number, side: string) {
  return Array.from({ length: count }, (_, i) => (
    <li key={`${side}-${i}`} aria-hidden className="min-w-0">
      <span className="block aspect-[3/2] bg-unexposed" />
    </li>
  ));
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const result = await loadProjectShowcase(slug, orderProjectsForCatalog);
  if (!result) notFound();
  const { project, projects, index, sections, figures } = result;
  const roll = contactSheet(projects);
  const frame = roll[index];
  if (!frame) notFound();
  const { n } = frame;
  const stage = development[project.status];
  const codes = edgeCodes(n, n === roll.length);
  const exposures = sections.map((section, i) => ({
    id: section.id,
    label:
      section.heading ??
      (firstWords(section.body[0] ? blockText(section.body[0]) : "") ||
        `Exposure ${i + 1}`),
  }));
  const near = roll.slice(Math.max(0, index - 2), index + 3);
  const prints = [
    ...(project.image ? [{ id: "image", image: project.image }] : []),
    ...figures,
  ];
  // The strip steps through the sections, then what follows them on the
  // page, five steps at least; anything short of five stays unexposed.
  const strip = testStrip(exposures, [
    ...(prints.length > 0 ? [{ id: "work-prints", label: "Work prints" }] : []),
    { id: "on-the-back", label: "On the back" },
    { id: "cut-from", label: "The strip it was cut from" },
  ]);
  // Near either end of the roll the strip runs into leader: blank frames.
  const leadBefore = Math.max(0, 2 - index);
  const leadAfter = Math.max(0, 5 - near.length - leadBefore);
  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  return (
    <Page>
      <Container className="pt-[clamp(1.25rem,0.8rem+1.6vw,2.5rem)]">
        <div className="develop-in grid gap-x-10 gap-y-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-end print:grid-cols-[minmax(0,1fr)_15rem] print:items-start">
          <div className="min-w-0">
            <p className="edge">
              Roll {ROLL} <span aria-hidden>/</span> Frame {pad2(n)} of{" "}
              {pad2(roll.length)} <span aria-hidden>/</span> In the developer
            </p>
            <h1 className="mt-3 -ml-[0.04em] text-display [overflow-wrap:anywhere]">
              {project.name}
            </h1>
          </div>
          <p className="max-w-[34rem] text-[clamp(1.25rem,1rem+0.8vw,1.625rem)] leading-[1.24] font-medium tracking-[-0.018em] lg:pb-2">
            {project.tagline}
          </p>
          {/* Paper has no tray: the frame prints at the head instead, cut from
              the roll with its rebate, as it sits on the contact sheet. */}
          <figure
            aria-hidden
            className="print-frame m-0 hidden print:col-start-2 print:row-span-2 print:row-start-1 print:grid print:gap-2 print:self-start"
          >
            <div className="frame">
              <div className="frame-band top">
                <span>{STOCK}</span>
                <span className="dx" />
              </div>
              <span className="relative block aspect-[3/2] bg-img-lo">
                <Art archetype={frame.archetype} seed={frame.seed} />
              </span>
              <div className="frame-band bot">
                <span className="frame-code">{codes.arrow}</span>
                <span className="frame-code">{codes.half}</span>
              </div>
            </div>
            <figcaption className="edge">
              Frame {pad2(n)} of {pad2(roll.length)}, printed up
              <br />
              {stage.word} ({stage.meaning.toLowerCase()})
            </figcaption>
          </figure>
        </div>

        <Enlarger className="mx-auto mt-6 max-w-[min(62rem,calc(52svh*1.39+6.25rem))]">
          <SceneSlot
            route="project"
            board={encodeBoard([frame])}
            shared={printName(project.slug)}
            label={`Frame ${n}, printed up${frame.select ? ", a select" : ""}`}
            className="min-w-0"
          />
        </Enlarger>

        <TestStrip
          exposures={strip.steps}
          unexposed={strip.unexposed}
          className="sticky top-0 z-10 -mx-gutter mt-10 bg-ground/92 px-gutter backdrop-blur-sm"
        />

        <div className="mx-auto mt-[clamp(2.5rem,2rem+2vw,4rem)] grid max-w-[48rem] gap-y-[clamp(2.5rem,2rem+2vw,4rem)] print:mt-6 print:gap-y-6">
          <article
            aria-label={`The story of ${project.name}`}
            className="grid content-start gap-[clamp(2.5rem,2rem+2vw,4rem)]"
          >
            {sections.map((section, i) => (
              <section
                key={section.id}
                id={section.id}
                aria-labelledby={`${section.id}-heading`}
                className="develop-on-view scroll-mt-28"
              >
                <p className="edge">
                  Exposure {i + 1} of {sections.length}
                </p>
                <h2
                  id={`${section.id}-heading`}
                  className={section.heading ? "mt-2 text-h3" : "sr-only"}
                >
                  {section.heading ?? `Exposure ${i + 1}`}
                </h2>
                <RichText
                  value={section.body}
                  className="mt-3 max-w-[62ch] text-lead"
                />
              </section>
            ))}

            {prints.map((print, i) => (
              <figure
                key={print.id}
                id={i === 0 ? "work-prints" : undefined}
                className="work-print print-keep m-0 scroll-mt-28"
              >
                <div className="rounded-[2px] bg-[#fbf3ec] p-[clamp(0.75rem,0.4rem+1.6vw,2rem)] shadow-sheet">
                  <Image
                    src={print.image.url}
                    alt={print.image.alt}
                    width={print.image.width}
                    height={print.image.height}
                    placeholder={print.image.blurDataUrl ? "blur" : "empty"}
                    {...(print.image.blurDataUrl !== undefined && {
                      blurDataURL: print.image.blurDataUrl,
                    })}
                    sizes="(min-width: 64rem) 55vw, 100vw"
                    className="h-auto w-full"
                  />
                  <p
                    aria-hidden
                    className="mt-3 flex justify-between font-edge text-[0.75rem] tracking-[0.14em] text-[#5a3a2c] uppercase"
                  >
                    <span>{STOCK}</span>
                    <span>
                      {codes.arrow} / {codes.half}
                    </span>
                  </p>
                </div>
                {"caption" in print && print.caption ? (
                  <figcaption className="mt-3 text-sm text-soft">
                    {print.caption}
                  </figcaption>
                ) : null}
              </figure>
            ))}
          </article>

          <aside
            id="on-the-back"
            aria-labelledby="back-heading"
            className="print-keep scroll-mt-28"
          >
            <div className="back-of-print rounded-[2px] px-6 pt-5 pb-6">
              <h2 id="back-heading" className="edge">
                On the back
              </h2>
              <dl className="mt-4 grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 gap-y-3 text-[0.9375rem] sm:grid-cols-[6rem_minmax(0,1fr)_6rem_minmax(0,1fr)]">
                <dt className="edge">Frame</dt>
                <dd className="font-semibold">
                  {codes.arrow} / {codes.half}, roll {ROLL}
                </dd>
                <dt className="edge">Shot</dt>
                <dd className="font-semibold">{project.year ?? "Undated"}</dd>
                <dt className="edge">Status</dt>
                <dd className="font-semibold">
                  {stage.word} ({stage.meaning.toLowerCase()})
                </dd>
                {project.stack.length > 0 ? (
                  <>
                    <dt className="edge">Shot on</dt>
                    <dd className="font-semibold">
                      {project.stack.join(", ")}
                    </dd>
                  </>
                ) : null}
              </dl>
              {links.length > 0 ? (
                <div className="mt-6 flex flex-wrap gap-3">
                  {links.map((link, i) => (
                    <a
                      key={link.href}
                      href={safeHref(link.href)}
                      target="_blank"
                      rel={EXTERNAL_REL}
                      className={buttonClass({
                        variant: i === 0 ? "ink" : "outline",
                        size: "sm",
                      })}
                    >
                      {link.label} <span aria-hidden>↗</span>
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ))}
                </div>
              ) : null}
              <p
                aria-hidden
                className="mt-6 -rotate-2 hand text-[0.9375rem] leading-10 print:mt-3 print:leading-7"
              >
                {stage.tag}, {project.year ?? `roll ${ROLL}`}
              </p>
            </div>
          </aside>
        </div>

        <nav
          id="cut-from"
          data-print="hide"
          aria-label="The strip it was cut from"
          className="mt-section scroll-mt-28"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 pb-4">
            <p className="edge">
              Frames {pad2(near[0]?.n ?? n)} to {pad2(near.at(-1)?.n ?? n)} of
              the roll
            </p>
            <Link
              href="/projects"
              transitionTypes={backTypes()}
              className="inline-flex min-h-11 items-center font-semibold underline decoration-line-strong underline-offset-[0.25em] fine:hover:decoration-grease"
            >
              Back to the light table
            </Link>
          </div>
          <ol className="perfs grid grid-cols-[repeat(5,minmax(8.5rem,1fr))] gap-x-1.5 overflow-x-auto px-2 py-6.5">
            {leader(leadBefore, "before")}
            {near.map((item) => {
              const here = item.n === n;
              const body = (
                <>
                  <span
                    aria-hidden
                    className="relative block aspect-[3/2] bg-img-lo"
                  >
                    <Art archetype={item.archetype} seed={item.seed} />
                  </span>
                  <span className="flex justify-between gap-2 pt-2 edge text-[0.75rem] text-edge-ink">
                    <span aria-hidden>▸{item.n}</span>
                    <span className="truncate text-ink">
                      {item.project.name}
                    </span>
                  </span>
                </>
              );
              return (
                <li key={item.project.id} className="relative min-w-0">
                  {here ? (
                    <span aria-current="page" className="near-here block">
                      {body}
                    </span>
                  ) : (
                    <Link
                      href={`/projects/${item.project.slug}`}
                      transitionTypes={
                        item.n > n ? forwardTypes() : backTypes()
                      }
                      className="block opacity-75 transition-opacity duration-(--duration-ui) fine:hover:opacity-100"
                    >
                      {body}
                    </Link>
                  )}
                </li>
              );
            })}
            {leader(leadAfter, "after")}
          </ol>
        </nav>
      </Container>
    </Page>
  );
}
