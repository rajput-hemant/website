import type { Metadata } from "next";
import Link from "next/link";
import { MobileFrame } from "@/flavors/equipoise/components/mobile/mobile-frame";
import { PaintLegend } from "@/flavors/equipoise/components/mobile/paint-legend";
import { PushButton } from "@/flavors/equipoise/components/mobile/push-button";
import { Specimen } from "@/flavors/equipoise/components/mobile/specimen";
import { Page } from "@/flavors/equipoise/components/site/page";
import {
  capital,
  collection,
  plural,
  spell,
  yearSpan,
} from "@/flavors/equipoise/lib/collection";
import { STATUS_NAME } from "@/flavors/equipoise/lib/mobile/elements";
import { FRAME_ASPECT } from "@/flavors/equipoise/lib/mobile/frame";
import { figureOf } from "@/flavors/equipoise/lib/mobile/labels";
import { elementItem } from "@/flavors/equipoise/lib/mobile/model";

import { sitePage } from "@/content/site";
import { getProjects } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { forwardTypes } from "@/lib/showcase/view-transition";
import { ProjectList } from "@/components/semantic/showcase/project-list";

const page = sitePage("/projects");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

/** The phone's frame, then the one the hall gets from lg, beside the catalogue. */
const HALL = [FRAME_ASPECT, 1.2];

/**
 * The hall: the whole mobile, to push and to choose from, held in view
 * from lg while the catalogue beside it scrolls: the wall text, the label
 * of whichever sheet is turned to you (CSS shows the one the scene marks
 * active, so it needs no script), then the checklist, every element as a
 * plain link, the page a reader without the scene gets. Pointing at a row
 * turns its sheet in the frame beside it. On phones the hall runs edge to
 * edge above the catalogue.
 */
export default async function ProjectsPage() {
  const c = collection(await getProjects());
  const count = c.elements.length;
  const live = c.elements.filter(
    (el) => el.status === "active" || el.status === "maintained"
  ).length;

  return (
    <Page>
      <div className="eq-hallway mx-auto max-w-[96rem] lg:grid lg:grid-cols-12 lg:gap-x-12 lg:px-gutter lg:pt-6">
        <section
          aria-label="The mobile"
          className="eq-hall relative lg:sticky lg:top-6 lg:col-span-7 lg:self-start"
        >
          <MobileFrame
            sources={c.sources}
            route="projects"
            aspects={HALL}
            links={c.entries.map((entry) => entry.href)}
          />
          <p
            aria-hidden
            className="eq-live-only pointer-events-none absolute right-4 bottom-3 z-30 caption text-sm text-soft max-lg:hidden"
          >
            <span className="hidden fine:inline">
              Take hold of a sheet, or push it; choose one and it turns to you.
            </span>
            <span className="fine:hidden">
              Drag a sheet to carry it, swipe to push; tap one and it turns to
              you.
            </span>
          </p>
        </section>

        <div className="eq-hall-text min-w-0 px-gutter pt-8 lg:col-span-5 lg:px-0 lg:pt-2">
          <p className="label">Equipoise · Elements</p>
          <h1 className="mt-4 text-title">{page.title}</h1>
          <p className="mt-6 max-w-[40ch] text-lead text-soft">
            {page.description}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-3">
            <PaintLegend elements={c.elements} />
            <PushButton />
          </div>

          <div className="eq-plaques mt-10 grid">
            <div className="eq-plaque eq-plaque-rest panel p-6">
              <p className="label">Wall label</p>
              <p className="mt-3 text-lead">
                <span className="font-semibold">Equipoise</span>,{" "}
                <span className="caption">{yearSpan(c)}</span>
              </p>
              <p className="mt-2 max-w-[48ch] text-sm">
                Painted sheet and steel wire, {plural(count, "element")}.
              </p>
              <p className="mt-3 max-w-[48ch] caption text-sm text-soft">
                {capital(plural(count, "sheet"))}, {yearSpan(c)}, {spell(live)}{" "}
                still moving. The colour is a sheet&apos;s status, its area
                grows with every year since it was made, and its outline is cut
                from its name; turn one and its back is painted darker with its
                years. Every arm balances what it carries.
              </p>
              {/*
                Two hints in one cell, the live scene's and the drawing's:
                only the one that is true shows, and the cell keeps the
                taller one's height, so nothing shifts when the scene comes
                up or steps down.
              */}
              <p
                data-print="hide"
                className="eq-hint-swap mt-3 grid max-w-[48ch] text-sm text-soft"
              >
                <span className="eq-hint-live">
                  <span className="hidden fine:inline">
                    Point at a sheet, click one, or focus a name in the
                    checklist, and its label hangs here. Press and drag a sheet
                    to take hold of it on its wire.
                  </span>
                  <span className="fine:hidden">
                    Tap a sheet and its label hangs here; tap it again to open
                    it. Drag one sideways to carry it on its wire.
                  </span>
                </span>
                <span className="eq-hint-still">
                  <span className="hidden fine:inline">
                    The drawing hangs still. Point at a sheet or a name in the
                    checklist and its label hangs here; click a sheet to open
                    it.
                  </span>
                  <span className="fine:hidden">
                    The drawing hangs still. Tap a sheet in it, or a name in the
                    checklist, to open it.
                  </span>
                </span>
              </p>
            </div>
            {c.entries.map(({ element, tagline, href }) => (
              <div
                key={`${element.index}-${element.slug}`}
                data-scene-item={elementItem(element.index)}
                className="eq-plaque panel grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-5 p-6"
              >
                <Specimen
                  element={element}
                  size={72}
                  className="size-[4.5rem]"
                />
                <div className="min-w-0">
                  <p className="label">
                    Element {figureOf(element.index)} of {count}
                  </p>
                  <p className="mt-2 text-h3 font-semibold tracking-[-0.02em]">
                    {element.name}
                  </p>
                  <p className="mt-1 text-sm text-soft">{tagline}</p>
                  <p className="mt-2 caption text-sm">
                    {STATUS_NAME[element.status]}, {element.year ?? "undated"}
                  </p>
                  <Link
                    href={href}
                    transitionTypes={forwardTypes()}
                    tabIndex={-1}
                    className="mt-3 inline-flex min-h-11 items-center label text-red"
                  >
                    Open the element&nbsp;<span aria-hidden>→</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <section aria-labelledby="checklist-heading" className="mt-12">
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-line-strong pb-3">
              <h2 id="checklist-heading" className="text-h3">
                Checklist
              </h2>
              <p className="caption text-sm text-soft">
                In the order they hang, oldest at the top
              </p>
            </div>
            {count === 0 ? (
              <p className="mt-6 caption text-lead text-soft">
                Nothing hangs here yet. The wire is up, waiting for its first
                sheet.
              </p>
            ) : (
              <ProjectList
                projects={c.projects}
                label="Every element"
                transitionTypes={forwardTypes()}
                className="eq-checklist"
                classNames={{
                  item: "eq-check",
                  link: "eq-check-link",
                  name: "eq-check-name",
                  tagline: "eq-check-tagline",
                  year: "eq-check-year figures",
                  status: "eq-check-status label",
                }}
                statusLabel={(status) => STATUS_NAME[status]}
                renderExtra={(_, i) => {
                  const element = c.elements[i];
                  return element ? (
                    <span aria-hidden className="eq-check-mark">
                      <Specimen
                        element={element}
                        size={40}
                        className="size-10"
                      />
                      <span className="figures">{figureOf(i)}</span>
                    </span>
                  ) : null;
                }}
              />
            )}
          </section>
        </div>
      </div>
    </Page>
  );
}
