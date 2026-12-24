"use client";

import * as React from "react";
import { linkClass } from "@/flavors/lens/components/ui/link-class";
import {
  DRAG_SLOP,
  posByDrag,
  sayAnswered,
  sayDraft,
  sayOpen,
  stationAtX,
  stationByKey,
  stationNear,
  type NoteTally,
} from "@/flavors/lens/lib/note-path";
import { cn, cssVars } from "@/flavors/lens/lib/utils";

import { useOwner } from "@/components/semantic/ask/owner-provider";
import { usePendingThreads } from "@/components/semantic/ask/pending-messages";

const stations: readonly { title: string; body: string; part: string }[] = [
  {
    title: "You write",
    body: "A question, a thought, or just hello.",
    part: "the source",
  },
  {
    title: "Read by hand",
    body: "Every note is read by hand before it appears.",
    part: "the filter",
  },
  {
    title: "Answered",
    body: "I answer myself, in the same thread.",
    part: "the lens",
  },
  {
    title: "In the open",
    body: "Once approved, a question and its replies are public.",
    part: "the screen",
  },
];

/** Where each station stands on the drawing, in its 1000-wide units. */
const X = [125, 375, 625, 875];
const AXIS = 100;

/**
 * The path of a note, as an optical bench: the note is the light, from
 * the slip at the source, through the filter (read by hand), brought to
 * focus by the lens (answered) and imaged on the screen (in the open).
 * The stations are a native radio group (one tab stop, the arrows, Home
 * and End; a tap on a station's name), and the beam is drawn as far as
 * the chosen one. A hand can carry the note along the bench: a press on
 * the drawing carries it only past 8 px sideways (a finger going up or
 * down scrolls), it settles on the nearest station when let go, and a
 * press that never travelled picks the station under it. A release
 * anywhere, a cancel or a move with no button held ends the carry. Each
 * station's note is read from the page: the form's limits and the slip's
 * draft, the signed-in owner and this browser's waiting notes, how many
 * of the latest questions are answered, and what is in the open. Nothing
 * runs at rest; on paper the four notes print as a list.
 */
export function NotePath({
  tally,
  publishedSlugs,
  limits,
}: {
  tally: NoteTally;
  publishedSlugs: readonly string[];
  limits: { min: number; max: number };
}) {
  const id = React.useId();
  const [at, setAt] = React.useState(0);
  const [length, setLength] = React.useState(0);
  const bench = React.useRef<HTMLDivElement>(null);
  const radios = React.useRef<(HTMLInputElement | null)[]>([]);
  const { owner } = useOwner();
  const waiting = usePendingThreads(publishedSlugs).length;

  // The slip at the source follows the note being written above.
  React.useEffect(() => {
    const write = (e: Event) => {
      const field = e.target;
      if (!(field instanceof HTMLTextAreaElement)) return;
      if (!field.closest("#start")) return;
      setLength(field.value.trim().length);
    };
    document.addEventListener("input", write);
    return () => document.removeEventListener("input", write);
  }, []);

  // The hand on the bench.
  React.useEffect(() => {
    const host = bench.current;
    if (!host) return;
    let press: {
      id: number;
      x: number;
      y: number;
      from: number;
      pos: number;
      moving: boolean;
    } | null = null;

    const release = (settle: boolean) => {
      if (!press) return;
      const { moving, pos } = press;
      press = null;
      host.removeAttribute("data-carrying");
      host.style.removeProperty("--at");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      if (settle && moving) setAt(stationNear(pos));
    };
    function move(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      // No button held: the release happened where no event reached us.
      if (e.buttons === 0) {
        release(true);
        return;
      }
      const dx = e.clientX - press.x;
      const dy = e.clientY - press.y;
      if (!press.moving) {
        if (Math.abs(dx) <= DRAG_SLOP) {
          // A finger that sets off up or down is scrolling; let it.
          if (Math.abs(dy) > DRAG_SLOP) release(false);
          return;
        }
        if (Math.abs(dy) > Math.abs(dx)) {
          release(false);
          return;
        }
        press.moving = true;
        host?.setAttribute("data-carrying", "");
      }
      press.pos = posByDrag(press.from, dx, host?.clientWidth ?? 0);
      host?.style.setProperty("--at", press.pos.toFixed(4));
    }
    function up(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      if (!press.moving && host) {
        const box = host.getBoundingClientRect();
        const station = stationAtX(e.clientX - box.left, box.width);
        release(false);
        setAt(station);
        return;
      }
      release(true);
    }
    function cancel(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      // The browser took the gesture (a scroll): the note goes back.
      release(false);
    }
    const down = (e: PointerEvent) => {
      if (press || e.button !== 0) return;
      const from = Number(host.dataset.at ?? "0");
      press = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        from,
        pos: from,
        moving: false,
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
    };
    const noDrag = (e: DragEvent) => e.preventDefault();
    host.addEventListener("pointerdown", down);
    host.addEventListener("dragstart", noDrag);
    return () => {
      release(false);
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("dragstart", noDrag);
    };
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLFieldSetElement>) => {
    if (!(e.target instanceof HTMLInputElement)) return;
    const next = stationByKey(e.key);
    if (next === null) return;
    e.preventDefault();
    setAt(next);
    radios.current[next]?.focus();
  };

  const notes: readonly React.ReactNode[] = [
    <>
      <p>
        Between {limits.min} and {limits.max} characters. Sign it, or it goes up
        as Anonymous.
      </p>
      <p className="figures">{sayDraft(length, limits.min, limits.max)}</p>
      <p>
        <a href="#start" className={linkClass}>
          Write on the slip
        </a>
      </p>
    </>,
    <>
      <p>
        {owner
          ? "Signed in as the author: your notes skip the filter and go up at once."
          : "Nothing is public until it is approved; meanwhile yours stays in view in this browser."}
      </p>
      {waiting > 0 ? (
        <p>
          {waiting === 1
            ? "One of yours, sent from this browser, is waiting to be read."
            : `${waiting} of yours, sent from this browser, are waiting to be read.`}
        </p>
      ) : null}
    </>,
    <>
      <p className="figures">{sayAnswered(tally)}</p>
    </>,
    <>
      <p className="figures">{sayOpen(tally)}</p>
      {tally.total > 0 ? (
        <p>
          <a href="#questions-heading" className={linkClass}>
            Read them
          </a>
        </p>
      ) : null}
    </>,
  ];

  return (
    <section aria-labelledby={`${id}-h`} className="note-path">
      <h2 id={`${id}-h`} className="micro">
        <span className="text-ink">The path</span> of a note
      </h2>
      <div
        ref={bench}
        aria-hidden
        data-at={at}
        data-print="hide"
        className={cn("path-bench", length > 0 && "is-written")}
        style={cssVars({ "--at": String(at) })}
      >
        <svg viewBox="0 0 1000 220" focusable="false" className="path-drawing">
          <defs>
            <clipPath id={`${id}-beam`}>
              <rect x="0" y="0" height="220" className="path-reveal" />
            </clipPath>
          </defs>
          <rect
            x="40"
            y="194"
            width="920"
            height="7"
            rx="2"
            className="path-rail"
          />
          {X.map((x) => (
            <g key={x}>
              <line x1={x} y1="172" x2={x} y2="194" className="path-post" />
              <rect
                x={x - 18}
                y="190"
                width="36"
                height="12"
                rx="2"
                className="path-carrier"
              />
            </g>
          ))}
          <line x1="40" y1={AXIS} x2="960" y2={AXIS} className="path-axis" />
          <g clipPath={`url(#${id}-beam)`}>
            <path
              d={`M 155 ${AXIS} L 375 64 M 155 ${AXIS} L 375 ${AXIS} M 155 ${AXIS} L 375 136`}
              className="path-ray is-raw"
            />
            <path
              d={`M 375 64 L 625 64 L 875 ${AXIS} M 375 ${AXIS} L 875 ${AXIS} M 375 136 L 625 136 L 875 ${AXIS}`}
              className="path-ray"
            />
          </g>
          {/* The slip at the source, with the lines being written on it. */}
          <g className="path-slip">
            <rect x="95" y="58" width="60" height="84" rx="3" />
            <path d="M 104 78 h 40 M 104 92 h 34 M 104 106 h 40 M 104 120 h 22" />
          </g>
          <rect
            x="369"
            y="44"
            width="12"
            height="112"
            rx="2"
            className="path-filter"
          />
          <path
            d="M 625 30 Q 660 100 625 170 Q 590 100 625 30 Z"
            className="path-lens"
          />
          <rect
            x="871"
            y="40"
            width="8"
            height="120"
            rx="1"
            className="path-screen"
          />
          <circle cx="875" cy={AXIS} r="7" className="path-spot" />
        </svg>
        <span className="path-note" title="Carry the note">
          <span className="path-front" />
        </span>
      </div>
      <fieldset className="path-stations" onKeyDown={onKeyDown}>
        <legend className="sr-only">Follow a note along the bench</legend>
        {stations.map((station, i) => (
          <label key={station.title} className="path-station">
            <input
              ref={(el) => {
                radios.current[i] = el;
              }}
              type="radio"
              name={`${id}-station`}
              value={i}
              checked={at === i}
              onChange={() => setAt(i)}
              aria-describedby={`${id}-note-${i}`}
              className="sr-only"
            />
            <span aria-hidden className="path-station-no micro">
              0{i + 1} · {station.part}
            </span>
            <span className="path-station-title">{station.title}</span>
          </label>
        ))}
      </fieldset>
      <div className="path-notes">
        {stations.map((station, i) => (
          <div
            key={station.title}
            id={`${id}-note-${i}`}
            className={cn("path-note-text", at === i && "is-on")}
          >
            <p className="text-lead">
              <span className="sr-only print:not-sr-only">
                {station.title}:{" "}
              </span>
              {station.body}
            </p>
            <div className="mt-2 grid gap-1 text-sm text-soft">{notes[i]}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
