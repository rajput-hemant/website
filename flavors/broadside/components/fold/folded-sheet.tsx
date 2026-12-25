import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { CarryLanding } from "@/flavors/broadside/components/run/carry-landing";
import { CarryLink } from "@/flavors/broadside/components/run/carry-link";
import { ScenePoster } from "@/flavors/broadside/components/site/scene-poster";
import { SceneSlot } from "@/flavors/broadside/components/site/scene-slot";
import { buttonClass } from "@/flavors/broadside/components/ui/button";
import { RichText } from "@/flavors/broadside/components/ui/rich-text";
import {
  layoutSheet,
  panelNumeral,
  sheetRows,
  type PanelSpec,
  type PlacedPanel,
} from "@/flavors/broadside/lib/fold";
import type { Plate } from "@/flavors/broadside/lib/plates";
import { cn, cssVars, fitChars, pad2 } from "@/flavors/broadside/lib/utils";

import { projectStatusLabels } from "@/lib/data/labels";
import type { Figure, Project, ProjectSection } from "@/lib/data/types";
import { safeHref } from "@/lib/safe-href";

export type FoldedSheetProps = {
  project: Project;
  sections: readonly ProjectSection[];
  figures: readonly Figure[];
  /** Zero-based place in the catalogue. */
  index: number;
  total: number;
  previous: Project | undefined;
  next: Project | undefined;
  plates: readonly Plate[];
};

/** The panel ids, in reading order; the fold map and the layer use the same. */
export function sheetPanels({
  project,
  sections,
  figures,
}: Pick<FoldedSheetProps, "project" | "sections" | "figures">): PanelSpec[] {
  const sectionPanels: PanelSpec[] = sections.map((section) => ({
    id: `panel-${section.id}`,
    kind: "section",
  }));
  const figurePanels: PanelSpec[] = figures.map((figure) => ({
    id: `panel-figure-${figure.id}`,
    kind: "figure",
  }));
  const stackPanels: PanelSpec[] =
    project.stack.length > 0 ? [{ id: "panel-stack", kind: "stack" }] : [];
  return [
    { id: "panel-title", kind: "title" },
    { id: "panel-particulars", kind: "particulars" },
    ...sectionPanels,
    { id: "panel-plate", kind: "plate", size: "tall", fixed: true },
    ...figurePanels,
    ...stackPanels,
    { id: "panel-more", kind: "more" },
  ];
}

/** What a panel is called on the fold map and over its own text. */
export function panelLabel(
  panel: PanelSpec,
  sections: readonly ProjectSection[],
  figures: readonly Figure[]
): string {
  switch (panel.kind) {
    case "title":
      return "Title";
    case "particulars":
      return "Particulars";
    case "plate":
      return "The plate";
    case "stack":
      return "The stack";
    case "more":
      return "Next sheet";
    case "figure": {
      const i = figures.findIndex((f) => `panel-figure-${f.id}` === panel.id);
      return `Figure ${i + 1}`;
    }
    case "section": {
      const i = sections.findIndex((s) => `panel-${s.id}` === panel.id);
      const section = sections[i];
      if (section?.heading) return section.heading;
      return i === 0 ? "The brief" : "The brief, continued";
    }
  }
}

/**
 * The case study as a broadside folded in panels, two panels wide. Each
 * part of the project is one panel with a fixed place on the sheet; as the
 * reader scrolls, each panel unfolds from the edge it was folded against
 * (CSS 3D on the real text, driven by a scroll timeline, styles.css
 * `.fold-*`). The first panel arrives open. Reduced motion, print and
 * browsers without scroll timelines get the sheet already flat. The fold
 * map and "the whole sheet" view are wired after idle (fold-layer.tsx).
 */
export function FoldedSheet(props: FoldedSheetProps) {
  const { sections, figures } = props;
  const panels = layoutSheet(sheetPanels(props));
  return (
    <div className="fold-wrap">
      <CarryLanding />
      <FoldMap panels={panels} sections={sections} figures={figures} />
      <article
        id="sheet"
        data-fold-sheet
        aria-labelledby="panel-title-heading"
        className="fold-sheet"
        style={cssVars({ "--rows": String(sheetRows(panels)) })}
      >
        {panels.map((panel) => (
          <section
            key={panel.id}
            id={panel.id}
            data-panel={panel.kind}
            data-carry-to={panel.kind === "title" ? "" : undefined}
            data-hinge={panel.hinge}
            data-row={panel.row}
            aria-labelledby={`${panel.id}-heading`}
            className="fold-panel"
            style={cssVars({
              "--c": String(panel.col),
              "--r": String(panel.row),
              "--cs": String(panel.cols),
              "--rs": String(panel.rows),
            })}
          >
            <div className="fold-leaf">
              <span aria-hidden className="fold-n">
                {panelNumeral(panel.n)}
              </span>
              <PanelBody
                panel={panel}
                label={panelLabel(panel, sections, figures)}
                {...props}
              />
            </div>
          </section>
        ))}
      </article>
    </div>
  );
}

/** The folding diagram: one cell per panel where it sits on the sheet, each a link to it. */
function FoldMap({
  panels,
  sections,
  figures,
}: {
  panels: readonly PlacedPanel[];
  sections: readonly ProjectSection[];
  figures: readonly Figure[];
}) {
  return (
    <nav aria-labelledby="fold-map-heading" className="fold-map">
      <h2 id="fold-map-heading" className="meta text-ink">
        On this sheet
      </h2>
      <ol
        data-fold-map
        className="fold-map-grid"
        style={cssVars({ "--rows": String(sheetRows(panels)) })}
      >
        {panels.map((panel) => (
          <li
            key={panel.id}
            style={cssVars({
              "--c": String(panel.col),
              "--r": String(panel.row),
              "--cs": String(panel.cols),
              "--rs": String(panel.rows),
            })}
          >
            <a href={`#${panel.id}`} data-fold-link={panel.id}>
              <span aria-hidden className="fold-map-n">
                {panelNumeral(panel.n)}
              </span>
              <span className="fold-map-label">
                {panelLabel(panel, sections, figures)}
              </span>
            </a>
          </li>
        ))}
      </ol>
      <button
        type="button"
        data-fold-whole
        disabled
        aria-pressed="false"
        className="fold-whole mt-4 inline-flex min-h-11 w-full items-center justify-between gap-3 border-y border-ink px-1 meta text-ink transition-colors duration-(--duration-ui) aria-pressed:bg-signal aria-pressed:text-on-signal fine:hover:bg-signal fine:hover:text-on-signal"
      >
        <span>See the whole sheet</span>
        <span aria-hidden>⤢</span>
      </button>
    </nav>
  );
}

function PanelBody({
  panel,
  label,
  project,
  sections,
  figures,
  index,
  total,
  previous,
  next,
  plates,
}: FoldedSheetProps & { panel: PlacedPanel; label: string }) {
  const headingId = `${panel.id}-heading`;
  const kicker = (
    <h2 id={headingId} className="meta text-ink">
      Panel {panelNumeral(panel.n)} · {label}
    </h2>
  );

  switch (panel.kind) {
    case "title":
      return (
        <div className="flex h-full flex-col justify-between gap-10">
          <p className="meta">
            Sheet <span className="text-ink">{pad2(index + 1)}</span> of{" "}
            {pad2(total)}
          </p>
          <div>
            <h1
              id={headingId}
              className="fold-title"
              style={cssVars({
                "--chars": String(fitChars(project.name, 6)),
              })}
            >
              {project.name}
            </h1>
            <p className="mt-6 max-w-[30ch] text-lead font-medium">
              {project.tagline}
            </p>
          </div>
        </div>
      );

    case "particulars": {
      const links = [
        { label: "See it live", href: project.live },
        { label: "Source on GitHub", href: project.github },
      ].filter((link): link is { label: string; href: string } =>
        Boolean(link.href)
      );
      return (
        <div className="flex h-full flex-col justify-between gap-8">
          {kicker}
          <dl className="grid grid-cols-2 gap-x-6 gap-y-6">
            <Fact label="Year" value={project.year ?? "Undated"} />
            <Fact label="State" value={projectStatusLabels[project.status]} />
            <Fact
              label="Stack"
              value={`${project.stack.length} ${project.stack.length === 1 ? "tool" : "tools"}`}
            />
            <Fact label="Sheet" value={`Nº ${pad2(index + 1)}`} />
          </dl>
          {links.length > 0 ? (
            <p className="flex flex-wrap gap-3">
              {links.map((link, i) => (
                <a
                  key={link.href}
                  href={safeHref(link.href)}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnetic
                  data-cursor="Visit"
                  className={buttonClass({
                    variant: i === 0 ? "signal" : "outline",
                  })}
                >
                  {link.label} <span aria-hidden>↗</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ))}
            </p>
          ) : null}
        </div>
      );
    }

    case "section": {
      const section = sections.find((s) => `panel-${s.id}` === panel.id);
      if (!section) return null;
      return (
        <div>
          <p className="meta">Panel {panelNumeral(panel.n)}</p>
          <h2 id={headingId} className="mt-3 text-h3">
            {label}
          </h2>
          <RichText
            value={section.body}
            className="mt-6 max-w-[36ch] text-[clamp(1.1875rem,1rem+0.6vw,1.5rem)] leading-[1.38] font-medium tracking-[-0.01em] [&_p+p]:mt-5"
          />
        </div>
      );
    }

    case "plate":
      return (
        <div className="flex h-full flex-col">
          {kicker}
          <SceneSlot
            route="project"
            lit={project.slug}
            plates={plates}
            className="fold-plate mt-4"
          />
          <p className="mt-3 serif text-[1.25rem] text-soft">
            {project.name}, printed as plate Nº {pad2(index + 1)}
          </p>
        </div>
      );

    case "figure": {
      const figure = figures.find((f) => `panel-figure-${f.id}` === panel.id);
      if (!figure) return null;
      return (
        <figure className="m-0">
          <h2 id={headingId} className="sr-only">
            {label}
          </h2>
          <Image
            src={figure.image.url}
            alt={figure.image.alt}
            width={figure.image.width}
            height={figure.image.height}
            sizes="(min-width: 64rem) 40vw, 100vw"
            className="h-auto w-full"
          />
          {figure.caption ? (
            <figcaption className="mt-3 meta">{figure.caption}</figcaption>
          ) : null}
        </figure>
      );
    }

    case "stack":
      return (
        <div>
          {kicker}
          <ol className="mt-5 gap-x-6 sm:columns-2 print:columns-1">
            {project.stack.map((item, i) => (
              <li
                key={item}
                className="flex break-inside-avoid items-baseline gap-3 border-b border-line-strong py-2.5"
              >
                <span aria-hidden className="w-6 shrink-0 meta">
                  {pad2(i + 1)}
                </span>
                <span className="min-w-0 font-display text-[clamp(1.25rem,1rem+0.8vw,1.75rem)] leading-none font-extrabold tracking-[-0.03em] [overflow-wrap:break-word] print:text-[1rem]">
                  {item}
                </span>
              </li>
            ))}
          </ol>
        </div>
      );

    case "more":
      return (
        <nav aria-labelledby={headingId} className="flex h-full flex-col">
          <h2 id={headingId} className="meta">
            Panel {panelNumeral(panel.n)} · {label}
          </h2>
          <div className="mt-5 grid flex-1 gap-px sm:grid-cols-2">
            <Sibling
              direction="previous"
              href={previous ? `/projects/${previous.slug}` : "/projects"}
              kicker={previous ? `Sheet ${pad2(index)}` : "The index"}
              title={previous ? previous.name : "All projects"}
              plate={
                previous
                  ? plates.find((p) => p.slug === previous.slug)
                  : undefined
              }
            />
            <Sibling
              direction="next"
              href={next ? `/projects/${next.slug}` : "/projects"}
              kicker={next ? `Sheet ${pad2(index + 2)}` : "The index"}
              title={next ? next.name : "All projects"}
              plate={
                next ? plates.find((p) => p.slug === next.slug) : undefined
              }
            />
          </div>
          <p className="mt-4">
            <Link
              href="/projects"
              className="inline-flex min-h-11 items-center meta text-ink underline decoration-signal-ink decoration-2 underline-offset-[0.55em]"
            >
              Every sheet, set in type
            </Link>
          </p>
        </nav>
      );
  }
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="border-t-2 border-ink pt-2">
      <dt className="meta">{label}</dt>
      <dd className="mt-1 font-display text-[clamp(1.375rem,1.1rem+0.9vw,2rem)] leading-none font-extrabold tracking-[-0.03em]">
        {value}
      </dd>
    </div>
  );
}

function Sibling({
  direction,
  href,
  kicker,
  title,
  plate,
}: {
  direction: "previous" | "next";
  href: string;
  kicker: string;
  title: string;
  /** The sheet's plate, drawn small in the corner and carried into it when opened. */
  plate?: Plate | undefined;
}) {
  const ahead = direction === "next";
  return (
    <CarryLink
      href={href}
      data-cursor={ahead ? "Next" : "Back"}
      className={cn(
        "group [container-type:inline-size] grid min-h-32 content-between gap-4 p-4",
        ahead
          ? "bg-signal text-on-signal sm:text-right"
          : "shadow-[inset_0_0_0_1px_var(--color-line-strong)]"
      )}
    >
      <span
        className={cn(
          "flex items-start justify-between gap-3",
          ahead && "sm:flex-row-reverse"
        )}
      >
        <span className={cn("meta", ahead && "text-on-signal")}>
          {ahead ? `${kicker} →` : `← ${kicker}`}
        </span>
        {plate ? (
          <span
            aria-hidden
            data-carry-from
            className="sibling-plate relative block aspect-[3/4] w-14 shrink-0 print:hidden"
          >
            <ScenePoster plate={plate} route="projects" />
          </span>
        ) : null}
      </span>
      {/* Fitted to its longest word, so a long name never breaks inside one. */}
      <span
        style={cssVars({ "--chars": String(fitChars(title, 6)) })}
        className="min-w-0 font-display text-[length:min(clamp(1.5rem,1rem+1.3vw,2.25rem),calc(100cqi/(var(--chars)*0.6)))] leading-[0.95] font-extrabold tracking-[-0.03em] [font-stretch:82%] underline decoration-transparent decoration-[0.06em] underline-offset-[0.12em] fine:group-hover:decoration-current"
      >
        {title}
      </span>
    </CarryLink>
  );
}
