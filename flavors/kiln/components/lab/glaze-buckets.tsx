"use client";

import * as React from "react";
import Link from "next/link";
import { linkClass } from "@/flavors/kiln/components/ui/link-class";
import {
  atByDrag,
  bucketByKey,
  bucketNear,
  DRAG_SLOP,
  sayBench,
  sayBucket,
  type Bucket,
} from "@/flavors/kiln/lib/buckets";
import { cssVars } from "@/flavors/kiln/lib/utils";
import { glazes, type GlazeId } from "@/flavors/kiln/lib/vessel/glaze";

const glazeVars = (id: GlazeId) => {
  const g = glazes[id];
  return { "--g-thin": g.thin, "--g-base": g.base, "--g-pool": g.pool };
};

/** Marks the board's tiles for a dip in `bucket` (or clears them for none). */
function dipBoard(bucket: Bucket | null) {
  const carried = new Set(bucket?.tiles.map((tile) => tile.slug));
  for (const tile of document.querySelectorAll<HTMLElement>(
    "[data-lab-tile]"
  )) {
    const slug = tile.dataset.labTile ?? "";
    if (!bucket) {
      tile.removeAttribute("data-dip");
      continue;
    }
    if (carried.has(slug)) {
      tile.setAttribute("data-dip", "in");
      const vars = glazeVars(bucket.glaze);
      for (const [name, value] of Object.entries(vars)) {
        tile.style.setProperty(name, value);
      }
    } else {
      tile.setAttribute("data-dip", "out");
    }
  }
}

/**
 * The glaze buckets: a bucket on the bench for every tag the lab's tiles
 * carry, and a test tile held over them in the tongs. Choosing a bucket (a
 * native radio, so the bench is one tab stop, the arrows walk it and Home
 * and End reach its ends; a tap on a bucket picks it) plunges the tile in
 * that glaze and dips the board: every tile that carries the tag takes the
 * glaze across its foot, and the rest stand back. A hand can carry the
 * tongs instead: a press on them moves them only once it has gone 8 px
 * sideways (a finger going up or down scrolls the page), and on release
 * they settle over the nearest bucket and dip there; a press that never
 * travelled dips where they hang. A release anywhere, a cancel or a move
 * with no button held ends the carry. Nothing runs at rest: the plunge and
 * the glaze are CSS, and with motion off they are simply there.
 */
export function GlazeBuckets({
  buckets,
  board,
}: {
  buckets: Bucket[];
  /** How many tiles hang on the board. */
  board: number;
}) {
  const [picked, setPicked] = React.useState<number | null>(null);
  const [dips, setDips] = React.useState(0);
  const id = React.useId();
  const bench = React.useRef<HTMLDivElement>(null);
  const tongs = React.useRef<HTMLDivElement>(null);
  const radios = React.useRef<(HTMLInputElement | null)[]>([]);
  const n = buckets.length;
  const bucket = picked === null ? null : (buckets[picked] ?? null);
  const parked = picked ?? 0;

  const choose = React.useCallback((i: number) => {
    setPicked(i);
    setDips((d) => d + 1);
  }, []);

  React.useEffect(() => {
    dipBoard(bucket);
  }, [bucket]);
  // Leaving the page washes the board.
  React.useEffect(() => () => dipBoard(null), []);

  // The tongs, carried by hand.
  React.useEffect(() => {
    const host = tongs.current;
    const row = bench.current;
    if (!host || !row) return;
    let press: {
      id: number;
      x: number;
      y: number;
      from: number;
      at: number;
      moving: boolean;
    } | null = null;

    const release = (settle: boolean) => {
      if (!press) return;
      const { moving, at, from } = press;
      press = null;
      row.removeAttribute("data-carrying");
      row.style.removeProperty("--at");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      if (!settle) return;
      choose(moving ? bucketNear(at, n) : from);
    };
    function move(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      // No button held: the release happened where no event reached us.
      if (e.buttons === 0) {
        release(press.moving);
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
        row?.setAttribute("data-carrying", "");
      }
      press.at = atByDrag(press.from, dx, row?.clientWidth ?? 0, n);
      row?.style.setProperty("--at", press.at.toFixed(4));
    }
    function up(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      release(true);
    }
    function cancel(e: PointerEvent) {
      if (!press || e.pointerId !== press.id) return;
      // The browser took the gesture (a scroll): the tongs go back.
      release(false);
    }
    const down = (e: PointerEvent) => {
      if (press || e.button !== 0) return;
      const from = Number(row.dataset.parked ?? "0");
      press = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        from,
        at: from,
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
  }, [choose, n]);

  if (n === 0) return null;

  const onKeyDown = (e: React.KeyboardEvent<HTMLFieldSetElement>) => {
    if (!(e.target instanceof HTMLInputElement)) return;
    const next = bucketByKey(e.key, n);
    if (next === null) return;
    e.preventDefault();
    choose(next);
    radios.current[next]?.focus();
  };

  return (
    <section aria-labelledby={`${id}-h`} data-print="hide" className="buckets">
      <div className="buckets-bench">
        <h2 id={`${id}-h`} className="label text-ink">
          The glaze buckets
        </h2>
        <p className="mt-1 max-w-[52ch] text-sm text-soft">
          A bucket for every tag the tiles carry. Dip the board in one and each
          tile that carries it takes the glaze. Pick a bucket, or carry the
          tongs over it.
        </p>
        <div className="bucket-scroll">
          <div
            ref={bench}
            data-parked={parked}
            className="bucket-bay"
            style={cssVars({ "--n": String(n), "--parked": String(parked) })}
          >
            <div
              ref={tongs}
              aria-hidden
              data-tongs
              className="tongs"
              title="Carry the tongs"
            >
              <svg viewBox="0 0 48 64" focusable="false" className="tongs-arms">
                <circle cx="24" cy="8" r="6" />
                <path d="M21 13 L12 60 M27 13 L36 60" />
                <path d="M10 60 h6 M32 60 h6" />
              </svg>
              <span
                key={dips}
                className="tongs-tile"
                data-plunge={dips > 0 ? "" : undefined}
                style={bucket ? cssVars(glazeVars(bucket.glaze)) : undefined}
              >
                <span
                  className="tongs-glaze"
                  data-on={bucket ? "" : undefined}
                />
              </span>
            </div>
            <fieldset className="bucket-row" onKeyDown={onKeyDown}>
              <legend className="sr-only">Dip the board in a glaze</legend>
              {buckets.map((b, i) => (
                <label
                  key={b.tag}
                  className="bucket"
                  style={cssVars(glazeVars(b.glaze))}
                >
                  <input
                    ref={(el) => {
                      radios.current[i] = el;
                    }}
                    type="radio"
                    name={`${id}-bucket`}
                    value={b.tag}
                    checked={picked === i}
                    onChange={() => choose(i)}
                    className="sr-only"
                  />
                  <BucketDrawing />
                  <span className="bucket-tag">{b.tag}</span>
                  <span className="bucket-count label figures">
                    {b.tiles.length} {b.tiles.length === 1 ? "tile" : "tiles"}
                  </span>
                </label>
              ))}
            </fieldset>
          </div>
        </div>
      </div>
      <div className="buckets-reading">
        <div aria-live="polite" className="bucket-reading">
          {bucket ? (
            <>
              <p className="font-display text-[clamp(1.75rem,1.4rem+1vw,2.25rem)] leading-none font-semibold">
                {bucket.tag}
              </p>
              <p className="mt-2 label">
                {glazes[bucket.glaze].name} <span aria-hidden>·</span>{" "}
                {glazes[bucket.glaze].note}
              </p>
              <p className="mt-3 text-soft">{sayBucket(bucket, board)}</p>
              <p className="mt-2">
                <span className="hand text-soft">Dipped, </span>
                {bucket.tiles.map((tile, i) => (
                  <React.Fragment key={tile.slug}>
                    {i > 0 ? ", " : null}
                    <Link href={`/lab/${tile.slug}`} className={linkClass}>
                      {tile.title}
                    </Link>{" "}
                    <span className="text-soft figures">({tile.year})</span>
                  </React.Fragment>
                ))}
              </p>
            </>
          ) : (
            <>
              <p className="font-display text-[clamp(1.75rem,1.4rem+1vw,2.25rem)] leading-none font-semibold">
                The board is bare
              </p>
              <p className="mt-3 text-soft">{sayBench(buckets, board)}</p>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            // The button disables itself: hand focus to the bench first.
            radios.current[0]?.focus({ preventScroll: true });
            setPicked(null);
          }}
          disabled={picked === null}
          className="bucket-wash"
        >
          Wash the board
        </button>
      </div>
    </section>
  );
}

/** A glaze bucket seen a little from above: its rim, the glaze's surface and a run down its side. */
function BucketDrawing() {
  return (
    <svg
      viewBox="0 0 120 104"
      aria-hidden
      focusable="false"
      className="bucket-drawing"
    >
      <ellipse cx="60" cy="24" rx="48" ry="13" className="bucket-inside" />
      <ellipse cx="60" cy="28" rx="42" ry="9.5" className="bucket-glaze" />
      <ellipse cx="48" cy="26.5" rx="16" ry="3" className="bucket-sheen" />
      <ellipse cx="60" cy="28" rx="42" ry="9.5" className="bucket-ripple" />
      <path
        d="M12 24 A48 13 0 0 0 108 24 L99 94 A39 9 0 0 1 21 94 Z"
        className="bucket-body"
      />
      <path
        d="M30 34.5 C30 44 33 50 31.5 58 C30.5 63 27 63 26.5 58 C26 50 27 42 25.5 33.2 Z"
        className="bucket-run"
      />
      <path d="M14 30 Q60 74 106 30" className="bucket-bail" />
      <path d="M12 24 A48 13 0 0 0 108 24" className="bucket-rim" />
      <path d="M12 24 A48 13 0 0 1 108 24" className="bucket-rim back" />
    </svg>
  );
}
