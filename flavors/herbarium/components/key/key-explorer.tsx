"use client";

import * as React from "react";
import Link from "next/link";
import { SpecimenSheet } from "@/flavors/herbarium/components/specimen/specimen-sheet";
import { bedStore, markBed } from "@/flavors/herbarium/lib/bed";
import { roman, type SheetData } from "@/flavors/herbarium/lib/herbarium";
import {
  leadLabel,
  walkKey,
  type Couplet,
  type KeyStep,
} from "@/flavors/herbarium/lib/key";
import { cn } from "@/flavors/herbarium/lib/utils";

const SIDES: readonly ("a" | "b")[] = ["a", "b"];

/** The box round every `selector` inside `root` that is drawn, on screen. */
function unionRect(root: Element, selector: string) {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const part of root.querySelectorAll(selector)) {
    const r = part.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    left = Math.min(left, r.left);
    top = Math.min(top, r.top);
    right = Math.max(right, r.right);
    bottom = Math.max(bottom, r.bottom);
  }
  return left < right || top < bottom
    ? new DOMRect(left, top, right - left, bottom - top)
    : null;
}

const specimens = (n: number) => `${n} ${n === 1 ? "specimen" : "specimens"}`;

/**
 * The key, worked one couplet at a time. Each lead is a button that keeps
 * only the specimens it is true of; the bed beside it wilts the rest (the
 * shared `bedStore`, read by the DOM bed and the live one). The path so far
 * is a row of steps to go back to. When one specimen is left it is lifted
 * out of the bed and pressed on its sheet here, in one move: the plate
 * flies from where the plant stood in the bed to its place on the paper,
 * and the bed lets it go. Then the way to its full sheet.
 */
export function KeyExplorer({
  couplets,
  sheets,
  flora,
}: {
  couplets: readonly Couplet[];
  sheets: readonly SheetData[];
  flora: string;
}) {
  const all = React.useMemo(() => sheets.map((s) => s.slug), [sheets]);
  const [path, setPath] = React.useState<readonly KeyStep[]>([]);
  const { couplet, slugs } = walkKey(couplets, path, all);
  const found =
    couplet === null && slugs.length === 1
      ? sheets.find((s) => s.slug === slugs[0])
      : undefined;
  const headingRef = React.useRef<HTMLParagraphElement>(null);
  const moved = React.useRef(false);
  const sheetRef = React.useRef<HTMLDivElement>(null);

  const kept = slugs.length === all.length ? null : slugs;
  React.useEffect(() => {
    bedStore.setState({ alive: kept });
    markBed(document.querySelector("[data-project-list]"), kept);
  }, [kept]);
  React.useEffect(() => () => bedStore.setState({ alive: null }), []);

  // After a choice, focus moves to the new couplet's heading.
  React.useEffect(() => {
    if (moved.current) headingRef.current?.focus({ preventScroll: true });
  }, [path]);

  // Before the bed hears of it (its effects run after this), the determined
  // plant still stands where it grew: the plate on the new sheet is flown
  // from there to its place. Animations on the compositor, no frame loop.
  const pressed = found?.slug;
  React.useLayoutEffect(() => {
    if (!pressed || document.documentElement.dataset.motion !== "on") return;
    const plant = document.querySelector(`.bed-stage [data-slug="${pressed}"]`);
    const sheet = sheetRef.current;
    const plate = sheet?.querySelector(".plate");
    if (!plant || !sheet || !(plate instanceof SVGSVGElement)) return;
    // Matched by their stems, which stand the same way in both drawings.
    const from = unionRect(plant, ".stem") ?? unionRect(plant, "path");
    const to = unionRect(plate, ".stem") ?? unionRect(plate, "path");
    if (!from || !to || from.height === 0 || to.height === 0) return;
    const box = plate.getBoundingClientRect();
    const k = from.height / to.height;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.bottom - to.bottom;
    // The plate scales round its plant's foot, which lands where it stood.
    const ox = to.left + to.width / 2 - box.left;
    const oy = to.bottom - box.top;
    const flight = plate.animate(
      [
        {
          transformOrigin: `${ox}px ${oy}px`,
          transform: `translate(${dx}px, ${dy}px) scale(${k})`,
        },
        {
          transformOrigin: `${ox}px ${oy}px`,
          transform: "translate(0, -1.5%) scale(1.02)",
          offset: 0.7,
        },
        { transformOrigin: `${ox}px ${oy}px`, transform: "none" },
      ],
      { duration: 1200, easing: "cubic-bezier(0.5, 0, 0.2, 1)" }
    );
    // The sheet's writing comes up round it as it lands.
    const writing: Animation[] = [];
    for (const part of sheet.querySelector("figure")?.children ?? []) {
      if (part.contains(plate)) continue;
      writing.push(
        part.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 600,
          delay: 650,
          easing: "ease-out",
          fill: "backwards",
        })
      );
    }
    return () => {
      flight.cancel();
      for (const a of writing) a.cancel();
    };
  }, [pressed]);

  const choose = (next: readonly KeyStep[]) => {
    moved.current = true;
    setPath(next);
  };

  return (
    <section aria-labelledby="key-now" className="key-explorer">
      <div className="flex items-baseline justify-between gap-4 border-b border-line-strong pb-3">
        <p
          id="key-now"
          ref={headingRef}
          tabIndex={-1}
          className="label text-ink outline-none"
        >
          {couplet
            ? `Couplet ${couplet.n} of ${couplets.length}`
            : found
              ? "Determined"
              : "The key"}
        </p>
        <p className="label" aria-live="polite">
          {specimens(slugs.length)} left in the bed
        </p>
      </div>

      {path.length > 0 ? (
        <ol aria-label="Your path through the key" className="key-path">
          {path.map((step, i) => {
            const c = couplets[step.couplet - 1];
            if (!c) return null;
            return (
              <li key={`${step.couplet}${step.lead}`}>
                <button
                  type="button"
                  onClick={() => choose(path.slice(0, i))}
                  className="key-path__step"
                >
                  <span className="font-mono text-label text-accent">
                    {leadLabel(step.couplet, step.lead)}
                  </span>{" "}
                  {c[step.lead].text}
                  <span className="sr-only">
                    , go back to couplet {step.couplet}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      ) : null}

      {couplet ? (
        <div role="group" aria-labelledby="key-now" className="mt-5 grid gap-3">
          {SIDES.map((side) => {
            const lead = couplet[side];
            return (
              <button
                key={side}
                type="button"
                onClick={() =>
                  choose([...path, { couplet: couplet.n, lead: side }])
                }
                className="key-lead press"
              >
                <span className="key-lead__no figures">
                  {leadLabel(couplet.n, side)}.
                </span>
                <span className="key-lead__body">
                  <span className="key-lead__text">{lead.text}</span>
                  <span className="key-lead__gloss">{lead.gloss}</span>
                </span>
                <span className="key-lead__to label">
                  {lead.to === null ? "Determine" : `Go to ${lead.to}`}
                  <span className="block tracking-normal text-soft normal-case">
                    {specimens(lead.slugs.length)}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      {found ? (
        <div className="mt-5 grid gap-4">
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="stamp">
              <span>Det. {found.accession}</span>
            </span>
            <span className="text-lead">
              Tab. {roman(found.n)},{" "}
              <span className="binomial">
                {found.genus} {found.epithet}
              </span>
              : {found.name}
            </span>
          </p>
          <div ref={sheetRef}>
            <SpecimenSheet
              sheet={found}
              flora={flora}
              route="projects"
              compact
              scene={false}
            />
          </div>
          <Link
            href={`/projects/${found.slug}`}
            className="justify-self-start label text-accent underline decoration-current underline-offset-[0.35em] fine:hover:text-ink"
          >
            Open the full sheet for {found.name}
          </Link>
        </div>
      ) : null}

      {path.length > 0 ? (
        <button
          type="button"
          onClick={() => choose([])}
          className={cn(
            "mt-5 inline-flex min-h-11 items-center label text-soft underline decoration-line-strong underline-offset-[0.35em] fine:hover:text-accent"
          )}
        >
          Start again from couplet 1
        </button>
      ) : null}
    </section>
  );
}
