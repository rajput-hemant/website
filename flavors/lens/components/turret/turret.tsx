"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { pages } from "@/flavors/lens/content";
import { pad2 } from "@/flavors/lens/lib/optics";
import {
  nearestTurn,
  objectiveAt,
  objectiveFor,
} from "@/flavors/lens/lib/turret";
import { cn, cssVars } from "@/flavors/lens/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";
import { useMediaQuery } from "@/components/semantic/use-media-query";

const hrefs = pages.map((page) => page.href);
const COUNT = pages.length;
/** Pixels of sideways drag that turn the turret one objective. */
const PER_STEP = 72;

/**
 * The objective turret: every page is an objective on a nosepiece seen
 * from the front, and the one in the beam is the page you are on. Turn it
 * by dragging sideways (it clicks into the nearest objective and goes
 * there), by the knurled ends, or by tabbing: a focused objective swings
 * into the beam and brings the next one round. The objectives in view are
 * links (five on a wide header, three on a phone), each set on a shallow
 * arc so even the outer ones stay upright and legible; the footer lists
 * every page as well.
 */
export function Turret({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  const router = useRouter();
  /* A wide header turns a five-objective arc into view; a phone shows three. */
  const reach = useMediaQuery("(min-width: 80rem)") ? 2 : 1;
  const found = objectiveFor(pathname, hrefs);
  /** The objective in the beam: the page's own, or the index on a page off the turret. */
  const current = Math.max(0, found);
  const [turn, setTurn] = React.useState(current);
  const ring = React.useRef<HTMLUListElement>(null);
  const read = React.useEffectEvent(() => ({ turn, current }));
  const go = React.useEffectEvent((landed: number) => {
    setTurn(landed);
    const page = pages[objectiveAt(landed, COUNT)];
    if (page && page.href !== hrefs[current]) router.push(page.href);
  });

  // A navigation (by any route) swings the turret to the new page.
  const [seen, setSeen] = React.useState(current);
  if (seen !== current) {
    setSeen(current);
    setTurn((from) => nearestTurn(from, current, COUNT));
  }

  const aim = (index: number) =>
    setTurn((from) => nearestTurn(from, index, COUNT));

  // Sideways drag on the turret turns it freely; letting go clicks it into
  // the nearest objective and goes there. A finger's vertical swipe scrolls.
  React.useEffect(() => {
    const found = ring.current?.parentElement;
    if (!found) return;
    const el: HTMLElement = found;
    let id = -1;
    let startX = 0;
    let startY = 0;
    let startTurn = 0;
    let live = 0;
    let dragging = false;
    let swallow = false;
    const write = (value: number) =>
      ring.current?.style.setProperty("--turn", String(value));
    const down = (event: PointerEvent) => {
      // A new press: a click left over from a drag has come or never will.
      swallow = false;
      if (id !== -1 || event.button !== 0) return;
      id = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      startTurn = read().turn;
      live = startTurn;
      dragging = false;
      // The release may land off the turret (a press that leaves before it
      // is captured), so hear it on the window until the gesture ends.
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    };
    const release = () => {
      id = -1;
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== id) return;
      // No button held: the release was lost, so this is a hover, not a turn.
      if (event.pointerType !== "touch" && event.buttons === 0) {
        up(event);
        return;
      }
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      if (!dragging) {
        const limit = event.pointerType === "touch" ? 10 : 4;
        if (Math.abs(dx) < limit) {
          if (event.pointerType === "touch" && Math.abs(dy) > limit) release();
          return;
        }
        dragging = true;
        try {
          el.setPointerCapture(id);
        } catch {
          // The pointer is already gone; the turn ends on its own.
        }
        el.dataset.dragging = "";
      }
      live = startTurn - dx / PER_STEP;
      write(live);
    };
    function up(event: PointerEvent) {
      if (event.pointerId !== id) return;
      release();
      if (!dragging) return;
      dragging = false;
      delete el.dataset.dragging;
      // A cancelled turn settles back where it was and goes nowhere.
      if (event.type !== "pointerup") {
        write(startTurn);
        return;
      }
      const landed = Math.round(live);
      write(landed);
      // A finger's drag is followed by no click, so there is none to eat.
      swallow = event.pointerType !== "touch";
      go(landed);
    }
    const click = (event: MouseEvent) => {
      if (!swallow) return;
      swallow = false;
      event.preventDefault();
      event.stopPropagation();
    };
    // A press on an objective is a turn, never a native drag of its link.
    const noNativeDrag = (event: DragEvent) => event.preventDefault();
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("click", click, true);
    el.addEventListener("dragstart", noNativeDrag);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      el.removeEventListener("click", click, true);
      el.removeEventListener("dragstart", noNativeDrag);
    };
  }, []);

  const previous = pages[(current - 1 + COUNT) % COUNT];
  const next = pages[(current + 1) % COUNT];

  return (
    <div className={cn("turret-mount", className)}>
      {previous ? (
        <Link
          href={previous.href}
          aria-label={`Previous objective: ${previous.label}`}
          className="turret-knurl"
        >
          <span aria-hidden>‹</span>
        </Link>
      ) : null}
      <div className="turret" data-turret>
        <span aria-hidden className="turret-beam" />
        <ul
          ref={ring}
          className="turret-ring"
          style={cssVars({ "--turn": String(turn), "--count": String(COUNT) })}
        >
          {pages.map((page, i) => {
            const label = (
              <>
                <span aria-hidden className="turret-power">
                  {page.plate === null ? "00" : pad2(page.plate)}
                </span>
                {page.label}
              </>
            );
            /* Only the objectives in view are links (five on a wide
               header, three on a phone): the rest are round the back.
               Tabbing swings the turret, so the next one comes round. */
            const near = Math.abs(nearestTurn(turn, i, COUNT) - turn) <= reach;
            return (
              <li
                key={page.href}
                aria-hidden={near ? undefined : true}
                className="turret-objective"
                style={cssVars({ "--i": String(i) })}
              >
                {near ? (
                  <Link
                    href={page.href}
                    aria-current={i === found ? "page" : undefined}
                    // Keyboard focus only: a mouse press focuses too, and
                    // with motion off the instant swing would carry the
                    // link out from under the pointer before the click.
                    onFocus={(event) => {
                      if (event.currentTarget.matches(":focus-visible")) aim(i);
                    }}
                    onBlur={(event) => {
                      // Moving on round the ring: the next focus aims; only
                      // leaving the turret swings it back to the page.
                      if (!ring.current?.contains(event.relatedTarget))
                        aim(current);
                    }}
                    className="turret-link"
                  >
                    {label}
                  </Link>
                ) : (
                  <span className="turret-link">{label}</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      {next ? (
        <Link
          href={next.href}
          aria-label={`Next objective: ${next.label}`}
          className="turret-knurl"
        >
          <span aria-hidden>›</span>
        </Link>
      ) : null}
    </div>
  );
}
