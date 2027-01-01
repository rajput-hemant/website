import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GardenPlate } from "@/flavors/raking/components/garden/garden-plate";
import { LightDial } from "@/flavors/raking/components/garden/light-dial";
import { StoneGlyph } from "@/flavors/raking/components/garden/stone-glyph";
import { Handscroll } from "@/flavors/raking/components/handscroll/handscroll";
import { PlanBand } from "@/flavors/raking/components/handscroll/plan-band";
import { Seal } from "@/flavors/raking/components/kakejiku/seal";
import { Page } from "@/flavors/raking/components/site/page";
import { PlainImage } from "@/flavors/raking/components/site/plain-image";
import { buttonClass } from "@/flavors/raking/components/ui/button";
import { RichText } from "@/flavors/raking/components/ui/rich-text";
import { cdnSrcSet } from "@/flavors/raking/lib/cdn-image";
import {
  capital,
  collection,
  projectHref,
} from "@/flavors/raking/lib/collection";
import {
  drawBand,
  type BandFeature,
  type BandFeatureKind,
  type BandPlacement,
} from "@/flavors/raking/lib/garden/band";
import { figureOf } from "@/flavors/raking/lib/garden/model";
import {
  FORM_NAME,
  STATUS_NAME,
  withArticle,
} from "@/flavors/raking/lib/garden/stones";
import {
  alongPanel,
  BAND_REM,
  dropLead,
  GAP_REM,
  HS_PAD_REM,
  leadPhrase,
  PANEL_REM,
  roman,
  scrollLayout,
  TAIL_REM,
  type PanelKind,
} from "@/flavors/raking/lib/handscroll";
import { cssVars } from "@/flavors/raking/lib/utils";

import { getSiteIdentity } from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import {
  loadProjectShowcase,
  projectMetadata,
  projectStaticParams,
} from "@/lib/data/project-page";
import type { ProjectSection, Image as SiteImage } from "@/lib/data/types";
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

const REM = 16;

/**
 * A part without a heading is led by its own opening phrase, set as a
 * run-in with its paragraph going on from there (`leadPhrase`), so the
 * name is complete and never said twice. A part whose text opens with no
 * such phrase is named by its numeral alone.
 */
function partLead(section: ProjectSection) {
  const [first, ...rest] = section.body;
  if (!first || first.listItem) return null;
  let text = "";
  for (const child of first.children)
    if (child._type === "span" && typeof child.text === "string")
      text += child.text;
  const phrase = leadPhrase(text);
  if (!phrase) return null;
  return {
    phrase: phrase.text,
    first: dropLead(first, phrase.length),
    rest,
  };
}

type Plate = { id: string; image: SiteImage; caption?: string | undefined };

/**
 * One project as a handscroll: read sideways, the garden running along its
 * top edge with this stone at the opening and the next one at the end, the
 * story in panels below (its own parts, split at headings or paragraphs,
 * never written for it), then its materials and a colophon with a seal.
 */
export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const [result, site] = await Promise.all([
    loadProjectShowcase(slug, orderProjectsForCatalog),
    getSiteIdentity(),
  ]);
  if (!result) notFound();
  const { project, projects, index, previous: prev, next, sections } = result;
  const c = collection(projects);
  const stone = c.stones[index];
  if (!stone) notFound();
  const nextStone = next ? c.stones[index + 1] : undefined;

  const plates: Plate[] = [
    ...(project.image
      ? [{ id: "image", image: project.image, caption: undefined }]
      : []),
    ...result.figures,
  ];

  const kinds: PanelKind[] = [
    "opening",
    "plate",
    ...sections.map((): PanelKind => "part"),
    ...plates.map((): PanelKind => "figure"),
    "materials",
    "end",
  ];
  const layout = scrollLayout(kinds);
  const placements: BandPlacement[] = [
    { stone, along: alongPanel(layout, 0, 0.62), across: 0.52 },
    ...(nextStone
      ? [
          {
            stone: nextStone,
            along: alongPanel(layout, kinds.length - 1, 0.7),
            across: 0.46,
          },
        ]
      : []),
  ];
  // Each panel's stretch of the band holds its own piece of the garden.
  const PART_PATTERNS: BandFeatureKind[] = ["waves", "checker", "slant"];
  let part = 0;
  const features: BandFeature[] = kinds.flatMap((kind, i): BandFeature[] => {
    const from = alongPanel(layout, i, 0);
    const to = alongPanel(layout, i, 1);
    if (kind === "plate") return [{ kind: "moss", from, to }];
    if (kind === "figure") return [{ kind: "pool", from, to }];
    if (kind === "materials") return [{ kind: "rake", from, to }];
    if (kind === "end" && !nextStone) return [{ kind: "pool", from, to }];
    if (kind !== "part") return [];
    const n = part++;
    return [
      {
        kind: PART_PATTERNS[n % PART_PATTERNS.length] ?? "waves",
        from,
        to,
        mark: roman(n + 1),
      },
    ];
  });
  const band = drawBand(
    layout.total * REM,
    BAND_REM * REM,
    placements,
    features
  );
  // The short band the stacked scroll opens with: this stone only.
  const short = drawBand(48 * REM, BAND_REM * REM, [
    { stone, along: 0.5, across: 0.52 },
  ]);

  const links = [
    { label: "See it live", href: project.live },
    { label: "Source on GitHub", href: project.github },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const width = (i: number) =>
    cssVars({ "--w": `${layout.widths[i] ?? 28}rem` });
  let panel = 0;

  return (
    <Page>
      <Handscroll
        label={`${project.name}, a handscroll`}
        count={kinds.length}
        className="mt-[clamp(1.5rem,0.5rem+2vw,3rem)]"
      >
        <div
          className="rl-hs-track"
          style={cssVars({
            "--track": `${layout.total}rem`,
            "--end-min": `${PANEL_REM.end}rem`,
            "--end-spread": `${HS_PAD_REM + PANEL_REM.materials + GAP_REM + TAIL_REM}rem`,
            "--end-alone": `${HS_PAD_REM + TAIL_REM}rem`,
          })}
        >
          <div data-hs-band className="rl-hs-band">
            <PlanBand band={band} focus={index} className="rl-hs-band-long" />
            <PlanBand
              band={short}
              focus={index}
              align="middle"
              className="rl-hs-band-short"
            />
          </div>

          <header data-hs-panel className="rl-hs-panel" style={width(panel++)}>
            <p className="label">
              Stone {figureOf(index)} of {figureOf(c.stones.length - 1)}
            </p>
            <h1 className="mt-5 text-title [overflow-wrap:anywhere]">
              {project.name}
            </h1>
            <p className="mt-6 max-w-[30ch] text-lead text-soft">
              {project.tagline}
            </p>
            <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-line pt-4 text-sm">
              <div>
                <dt className="label">Made</dt>
                <dd className="mt-1 figures">{stone.year ?? "Undated"}</dd>
              </div>
              <div>
                <dt className="label">Status</dt>
                <dd className="mt-1">
                  {STATUS_NAME[stone.status] ?? stone.status}
                </dd>
              </div>
              <div>
                <dt className="label">Set as</dt>
                <dd className="mt-1">{capital(FORM_NAME[stone.form])}</dd>
              </div>
            </dl>
            {links.length > 0 ? (
              <div className="mt-8 flex flex-wrap gap-3">
                {links.map((link, i) => (
                  <a
                    key={link.href}
                    href={safeHref(link.href)}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-print-url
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
          </header>

          <figure
            data-hs-panel
            className="rl-hs-panel rl-hs-plate"
            style={width(panel++)}
          >
            <GardenPlate
              sources={c.sources}
              focus={index}
              route="project"
              idPrefix="project"
              view="stone"
            />
            <LightDial id="project-light" className="rl-hs-plate-dial" />
            <figcaption className="mt-4 max-w-[60ch] text-sm text-soft">
              <span className="text-ink">Stone {figureOf(index)}</span>, seen
              close from the gravel and ringed in red, its neighbours round it.
              <span data-print="hide">
                {" "}
                Draw across the gravel to rake it; move the sun to light it at
                another hour.
              </span>
            </figcaption>
          </figure>

          {sections.map((section, i) => (
            <section
              key={section.id}
              id={section.id}
              data-hs-panel
              aria-labelledby={`${section.id}-heading`}
              className="rl-hs-panel rl-hs-part"
              style={width(panel++)}
            >
              <p aria-hidden className="rl-hs-numeral">
                {roman(i + 1)}
              </p>
              <PartText section={section} index={i} />
            </section>
          ))}

          {plates.map((plate) => (
            <figure
              key={plate.id}
              data-hs-panel
              className="rl-hs-panel"
              style={width(panel++)}
            >
              {/* A plain image with the CDN's own widths: no image runtime. */}
              <PlainImage
                src={plate.image.url}
                {...cdnSrcSet(plate.image.url)}
                sizes="(min-width: 64rem) 36rem, 100vw"
                alt={plate.image.alt}
                width={plate.image.width}
                height={plate.image.height}
                loading="lazy"
                decoding="async"
                className="h-auto w-full"
                style={
                  plate.image.blurDataUrl
                    ? {
                        backgroundImage: `url(${plate.image.blurDataUrl})`,
                        backgroundSize: "cover",
                      }
                    : undefined
                }
              />
              {plate.caption ? (
                <figcaption className="mt-3 text-sm text-soft">
                  {plate.caption}
                </figcaption>
              ) : null}
            </figure>
          ))}

          <section
            data-hs-panel
            aria-labelledby="materials-heading"
            className="rl-hs-panel rl-hs-matter"
            style={width(panel++)}
          >
            <h2 id="materials-heading" className="label">
              Materials
            </h2>
            <div className="mt-5 grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-5">
              <StoneGlyph stone={stone} className="size-16" />
              <p className="text-sm text-soft">
                {capital(withArticle(FORM_NAME[stone.form]))},{" "}
                {stone.year ?? "undated"}.{" "}
                {project.stack.length > 0
                  ? `Its size is read from the ${project.stack.length} ${project.stack.length === 1 ? "tool" : "tools"} it was made with.`
                  : "Set at the smallest size: no tools are named."}
              </p>
            </div>
            {project.stack.length > 0 ? (
              <ul className="rl-hs-materials mt-6 border-t border-line">
                {project.stack.map((item) => (
                  <li
                    key={item}
                    className="border-b border-line py-2.5 text-lead"
                  >
                    {item}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          <nav
            data-hs-panel
            aria-label="Neighbouring stones"
            className="rl-hs-panel rl-hs-end"
            style={width(panel++)}
          >
            <div className="rl-hs-end-body">
              <div>
                <div className="flex items-start gap-5">
                  <Seal name={site.name} className="size-14 flex-none" />
                  <p className="text-sm text-soft">
                    {project.name}, stone {figureOf(index)} in the garden of{" "}
                    {site.name}.
                  </p>
                </div>
                {next ? (
                  <Link
                    href={projectHref(next.slug)}
                    className="rl-hs-next group mt-8 grid gap-y-2 border-t border-line-strong pt-5"
                  >
                    {nextStone ? (
                      <StoneGlyph
                        stone={nextStone}
                        className="rl-hs-next-glyph"
                      />
                    ) : null}
                    <span className="label">
                      Next, stone {figureOf(index + 1)} →
                    </span>
                    <span className="text-h3 [overflow-wrap:anywhere] transition-colors duration-(--duration-ui) fine:group-hover:text-accent">
                      {next.name}
                    </span>
                    {next.tagline ? (
                      <span className="text-sm text-soft">{next.tagline}</span>
                    ) : null}
                  </Link>
                ) : null}
              </div>
              <ul className="rl-hs-end-list grid content-start gap-1 border-t border-line-strong">
                {prev ? (
                  <li>
                    <Link
                      href={projectHref(prev.slug)}
                      className="group grid min-h-11 gap-1 border-b border-line py-4"
                    >
                      <span className="label">
                        ← Before, stone {figureOf(index - 1)}
                      </span>
                      <span className="text-h3 transition-colors duration-(--duration-ui) fine:group-hover:text-accent">
                        {prev.name}
                      </span>
                    </Link>
                  </li>
                ) : null}
                <li>
                  <Link
                    href="/projects"
                    className="flex min-h-14 items-center justify-between border-b border-line text-lead transition-colors duration-(--duration-ui) fine:hover:text-accent"
                  >
                    Back to the veranda{" "}
                    <span aria-hidden className="label">
                      All
                    </span>
                  </Link>
                </li>
              </ul>
            </div>
          </nav>
        </div>
      </Handscroll>
    </Page>
  );
}

/** A part's name and text: its heading, or a run-in lead, or its numeral. */
function PartText({
  section,
  index,
}: {
  section: ProjectSection;
  index: number;
}) {
  const id = `${section.id}-heading`;
  if (section.heading) {
    return (
      <>
        <h2 id={id} className="mt-3 text-h3">
          {section.heading}
        </h2>
        <RichText value={section.body} className="mt-5 text-lead" />
      </>
    );
  }
  const lead = partLead(section);
  if (!lead) {
    return (
      <>
        <h2 id={id} className="sr-only">
          Section {index + 1}
        </h2>
        <RichText value={section.body} className="mt-5 text-lead" />
      </>
    );
  }
  return (
    <div className="rl-hs-runin mt-4 max-w-[62ch] text-lead">
      <h2 id={id}>{lead.phrase}</h2>
      <RichText value={[lead.first]} className="contents" />
      {lead.rest.length > 0 ? (
        <RichText value={lead.rest} className="mt-4" />
      ) : null}
    </div>
  );
}
