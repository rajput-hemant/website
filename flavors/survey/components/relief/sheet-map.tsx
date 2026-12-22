"use client";

import * as React from "react";
import Link from "next/link";
import { LazySceneLoader } from "@/flavors/survey/components/scene/lazy-scene-loader";
import {
  aimLoupe,
  loupe,
  onLoupe,
  restLoupe,
} from "@/flavors/survey/lib/loupe";
import {
  heightAt,
  isoMonth,
  labelBox,
  LEADER,
  monthLabel,
  readout,
  readoutPlacement,
  screenY,
  SHEET,
  sheetBoxes,
  type Relief,
  type Site,
} from "@/flavors/survey/lib/relief";
import { FULL_SHEET, type Focus } from "@/flavors/survey/lib/scene/poses";
import {
  pingSite,
  pingSummit,
  tallyAt,
} from "@/flavors/survey/lib/sound/benchmark";
import { cn, type CssVars } from "@/flavors/survey/lib/utils";

import { formatMonthYear } from "@/lib/format";
import { useMediaQuery } from "@/components/semantic/use-media-query";

const { X0, X1, Y0, P, YS, ROW } = SHEET;
const Y1 = Y0 + P * YS;
const halo = "halo";
/** Smallest hit area in sheet units: 24px on the phone strip, where a unit is about 0.6px. */
const TARGET = 40;
const label = cn(
  halo,
  "fill-ink font-display text-[11px] tracking-[0.22em] max-md:text-[16px] max-md:tracking-[0.1em]"
);
const note = cn(
  halo,
  "fill-ink-soft font-serif text-[12.5px] italic max-md:text-[16px]"
);
const grid =
  "fill-water font-sans text-[10px] font-medium tabular-nums tracking-[0.04em] max-md:text-[14px]";

const statusNote: Partial<Record<Site["status"], string>> = {
  archived: "(site of)",
  wip: "under construction",
};

/** Where a site's name and status line are lettered, on the side `placeLabels` chose. */
function lettering(
  site: Site,
  y: number,
  tagged: boolean
): {
  x: number;
  anchor: "start" | "middle" | "end";
  name: number;
  tag: number;
} {
  switch (site.side) {
    case "l":
      return { x: site.x - 11, anchor: "end", name: y + 4.5, tag: y + 19 };
    case "a":
      return {
        x: site.x,
        anchor: "middle",
        name: y - 14 - (tagged ? 15 : 0),
        tag: y - 14,
      };
    case "b":
      return { x: site.x, anchor: "middle", name: y + 22, tag: y + 37 };
    default:
      return { x: site.x + 11, anchor: "start", name: y + 4.5, tag: y + 19 };
  }
}

function SiteSymbol({ site }: { site: Site }) {
  const { x } = site;
  const y = screenY(site.p);
  if (site.status === "archived") {
    return (
      <path
        d={`M${x - 4} ${y}H${x + 4}M${x} ${y - 4}V${y + 4}`}
        className="stroke-ink"
        strokeWidth="1.1"
      />
    );
  }
  if (site.status === "wip") {
    return (
      <rect
        x={x - 5.5}
        y={y - 5.5}
        width="11"
        height="11"
        className="fill-none stroke-ink"
        strokeWidth="1.1"
        strokeDasharray="2.5 1.8"
      />
    );
  }
  return (
    <>
      <path
        d={`M${x} ${y - 6.5}L${x + 6.5} ${y + 4.5}H${x - 6.5}Z`}
        className={
          site.status === "active" ? "fill-ink" : "fill-none stroke-ink"
        }
        strokeWidth="1.1"
      />
      <circle
        cx={x}
        cy={y + 0.8}
        r="1.3"
        className={site.status === "active" ? "fill-sheet" : "fill-ink"}
      />
    </>
  );
}

/** The drawing at full sheet shape inside a square phone slot, offset to its crop. */
const cropped =
  "max-md:inset-y-0 max-md:right-auto max-md:left-(--crop-l) max-md:w-(--crop-w)";

/**
 * The hero sheet. Under the lettering sits the ground: its flat drawing (the
 * poster, `children`) and, once WebGL is ready, the relief mesh on the same
 * oblique. Over it, real links: every summit (a role) and every site (a
 * project). The loupe follows the pointer, magnifies the relief and reads
 * out the month, the grid square and how many roles were running. Pointing
 * at a summit or site sends the loupe to it.
 */
export function SheetMap({
  relief,
  board,
  focus,
  route = "home",
  crop,
  children,
}: {
  relief: Relief;
  /** `projects` makes it the atlas: the reader pans and zooms it (see `Atlas`). */
  route?: "home" | "projects";
  /**
   * On a phone the atlas is cut square to its narrow window: the drawing's
   * width and left offset in the slot (see `cropStyle`).
   */
  crop?: { width: string; left: string } | undefined;
  /** The scene board for this page (see `encodeBoard`). */
  board: string;
  focus: Focus;
  children: React.ReactNode;
}) {
  const svg = React.useRef<SVGSVGElement>(null);
  const lens = React.useRef<SVGGElement>(null);
  const where = React.useRef<SVGTextElement>(null);
  const what = React.useRef<SVGTextElement>(null);
  const titleId = React.useId();
  const cropVars: CssVars | undefined = crop && {
    "--crop-w": crop.width,
    "--crop-l": crop.left,
  };
  const descId = React.useId();
  const rest = readout(relief, focus.x, focus.p);
  const restPlace = readoutPlacement(
    focus.x,
    focus.p,
    false,
    sheetBoxes(relief)
  );
  // Larger lettering on phones puts the readout under the lens; crossing the breakpoint re-places it.
  const narrow = useMediaQuery("(width < 48rem)");

  React.useEffect(() => {
    // The readout keeps off every name on the sheet.
    const avoid = sheetBoxes(relief);
    // Only what changed is written: most steps of the lens move the ring alone.
    const last = { where: "", what: "", place: "" };
    const write = (
      el: SVGTextElement | null,
      value: string,
      y: number,
      x: number,
      anchor: string
    ) => {
      if (!el) return;
      if (el.textContent !== value) el.textContent = value;
      el.setAttribute("x", String(x));
      el.setAttribute("y", String(y));
      el.setAttribute("text-anchor", anchor);
    };
    const draw = (x: number, p: number) => {
      lens.current?.setAttribute(
        "transform",
        `translate(${x.toFixed(1)} ${screenY(p).toFixed(1)})`
      );
      tallyAt(relief, x);
      const text = readout(relief, x, p);
      const place = readoutPlacement(x, p, narrow, avoid);
      const key = `${place.x} ${place.anchor} ${place.lines.join(" ")}`;
      if (
        text.where === last.where &&
        text.what === last.what &&
        key === last.place
      ) {
        return;
      }
      last.where = text.where;
      last.what = text.what;
      last.place = key;
      write(where.current, text.where, place.lines[0], place.x, place.anchor);
      write(what.current, text.what, place.lines[1], place.x, place.anchor);
    };
    // The loupe may already have been placed by the scene loader's own effect.
    draw(loupe.x, loupe.p);
    return onLoupe(draw);
  }, [relief, narrow]);

  const aimAt = (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.target instanceof Element && event.target.closest("a")) return;
    const ctm = svg.current?.getScreenCTM();
    if (!ctm) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      ctm.inverse()
    );
    aimLoupe(
      Math.max(X0, Math.min(X1, point.x)),
      Math.max(0, Math.min(P, (point.y - Y0) / YS))
    );
  };

  const years = Array.from({ length: relief.to - relief.from }, (_, i) => ({
    year: relief.from + i,
    x: X0 + i * relief.yearW,
  }));
  const northings = [10, 8, 6, 5, 4, 2, 0];
  const theodolite = relief.props?.find((prop) => prop.kind === "theodolite");
  const instrument = theodolite && {
    x: theodolite.x,
    y: screenY(
      theodolite.p,
      heightAt(relief.summits, theodolite.x, theodolite.p)
    ),
  };

  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={board}
      style={cropVars}
      className={cn(
        "relative",
        route === "projects" &&
          "overflow-hidden outline-offset-4 focus-visible:outline-2 focus-visible:outline-water",
        crop && "max-md:aspect-square"
      )}
    >
      <div
        data-scene-poster
        aria-hidden
        className={cn(
          "absolute inset-0 transition-opacity duration-300",
          crop && cropped
        )}
      >
        <svg viewBox={`0 0 ${SHEET.W} ${SHEET.H}`} className="block size-full">
          {children}
        </svg>
      </div>
      <LazySceneLoader
        route={route}
        window={FULL_SHEET}
        focus={focus}
        interactive={false}
      />
      {/* The lettering's layer: the atlas pans and zooms it with the ground. */}
      <div
        data-atlas-layer
        className={cn("relative", crop && cn("max-md:absolute", cropped))}
      >
        <svg
          ref={svg}
          viewBox={`0 0 ${SHEET.W} ${SHEET.H}`}
          role="group"
          aria-labelledby={`${titleId} ${descId}`}
          data-cursor="none"
          onPointerMove={aimAt}
          onPointerDown={aimAt}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") restLoupe();
          }}
          className="relative block h-auto w-full touch-pan-y select-none"
        >
          <title id={titleId}>
            {`Career survey sheet, ${relief.from} to ${formatMonthYear(isoMonth(relief.today))}`}
          </title>
          <desc id={descId}>
            Relief map. Each hill is a role; its height is the months spent in
            it, with a contour every {SHEET.INTERVAL} months. One grid square
            east is one calendar year. North of the dashed boundary is
            employment, south is own work, where projects are marked as surveyed
            sites. East of today is unsurveyed.
          </desc>

          <rect
            x={X0}
            y={Y0}
            width={X1 - X0}
            height={Y1 - Y0}
            className="fill-none stroke-ink"
            strokeWidth="0.9"
            aria-hidden
          />
          <text
            aria-hidden
            className={cn(
              halo,
              "fill-water [stroke:var(--color-sea)] font-serif text-[13px] tracking-[0.12em] italic max-md:text-[16px]"
            )}
            transform={`translate(${(relief.coast + X1) / 2 + 4} ${screenY(SHEET.BOUNDARY)}) rotate(90)`}
            textAnchor="middle"
          >
            Unsurveyed beyond {formatMonthYear(isoMonth(relief.today))}
          </text>

          <g
            aria-hidden
            className="fill-ink-soft font-display text-[13px] tracking-[0.62em] max-md:text-[17px] max-md:tracking-[0.4em]"
          >
            <text
              x={X0 + relief.yearW * 1.05}
              y={screenY(ROW * 2.3)}
              textAnchor="middle"
            >
              EMPLOYMENT
            </text>
            {/* Mirrors EMPLOYMENT just south of the boundary: above every site's name, and west of the loupe's resting readout. */}
            <text
              x={X0 + relief.yearW * 1.05}
              y={screenY(SHEET.BOUNDARY + 20)}
              textAnchor="middle"
            >
              OWN WORK
            </text>
          </g>

          <g
            ref={lens}
            aria-hidden
            transform={`translate(${focus.x} ${screenY(focus.p)})`}
          >
            <ellipse
              rx="80"
              ry="72"
              className="fill-none stroke-ink"
              strokeWidth="0.9"
            />
            <ellipse
              rx="84"
              ry="76"
              className="fill-none stroke-ink opacity-50"
              strokeWidth="0.4"
            />
            <path
              d="M0 -76V-66M0 66V76M-84 0H-74M74 0H84M-5 0H5M0 -5V5"
              className="stroke-ink"
              strokeWidth="0.9"
            />
            <text
              ref={where}
              x={restPlace.x}
              y={restPlace.lines[0]}
              textAnchor={restPlace.anchor}
              className={cn(
                halo,
                "fill-ink font-sans text-[10.5px] font-semibold tracking-[0.1em] tabular-nums max-md:text-[15px]",
                // The square phone atlas has no room under the lens for it.
                crop && "max-md:hidden"
              )}
            >
              {rest.where}
            </text>
            <text
              ref={what}
              x={restPlace.x}
              y={restPlace.lines[1]}
              textAnchor={restPlace.anchor}
              className={cn(
                halo,
                "fill-ink font-serif text-[14px] italic max-md:text-[19px]",
                crop && "max-md:hidden"
              )}
            >
              {rest.what}
            </text>
          </g>

          {relief.summits.map((s) => {
            const y = screenY(s.p, s.h);
            const box = labelBox(s);
            return (
              <Link
                key={s.id}
                href={`/work#${s.id}`}
                data-scene-item={`role:${s.id}`}
                // Starts with the lettering on the map (name, height, note), so the visible text is part of the name.
                aria-label={`${s.company} ${s.h}${s.current ? " still rising" : ""}, ${s.title}, ${monthLabel(s.start)} to ${s.current ? "now" : monthLabel(s.end - 1)}, ${s.h} months${s.current ? " and counting" : ""}`}
                onPointerEnter={(event) => {
                  aimLoupe(s.x, s.p);
                  pingSummit(event, s);
                }}
                onFocus={() => aimLoupe(s.x, s.p)}
                className="group map-press outline-none"
              >
                {Math.hypot(s.label.dx, s.label.dy) > LEADER ? (
                  // A leader from the dot to a name set off it.
                  <path
                    d={`M${s.x} ${y}L${Math.min(box.x1, Math.max(box.x0, s.x))} ${Math.min(box.y1, Math.max(box.y0, y))}`}
                    className="fill-none stroke-ink-soft"
                    strokeWidth="0.6"
                  />
                ) : null}
                <circle
                  cx={s.x}
                  cy={y}
                  r="1.8"
                  className={s.current ? "fill-revision" : "fill-ink"}
                />
                {/* The spot height on the name's baseline, as a map letters a summit. */}
                <text
                  x={s.x + s.label.dx}
                  y={y + s.label.dy}
                  textAnchor="middle"
                  className={cn(
                    label,
                    s.current && "fill-revision",
                    "group-hover:fill-water group-focus-visible:fill-water"
                  )}
                >
                  {s.company.toUpperCase()}
                  <tspan
                    dx="6"
                    className={cn(
                      "font-sans font-semibold tracking-normal tabular-nums",
                      s.current ? "fill-revision" : "fill-ink"
                    )}
                  >
                    {s.h}
                  </tspan>
                </text>{" "}
                {s.current ? (
                  <text
                    x={s.x + s.label.dx}
                    y={y + s.label.dy + 15}
                    textAnchor="middle"
                    className={cn(note, "fill-revision")}
                  >
                    still rising
                  </text>
                ) : null}
                <rect
                  x={box.x0 - 4}
                  y={Math.min(box.y0, y - 4, y + 1 - TARGET / 2) - 4}
                  width={box.x1 - box.x0 + 8}
                  height={
                    Math.max(box.y1, y + 6, y + 1 + TARGET / 2) -
                    Math.min(box.y0, y - 4, y + 1 - TARGET / 2) +
                    8
                  }
                  // Transparent fill: the name and the summit are one pointer target; the stroke is the focus ring.
                  className="fill-transparent stroke-water [stroke-opacity:0] group-focus-visible:[stroke-opacity:1]"
                  strokeWidth="1.5"
                />
              </Link>
            );
          })}

          {relief.sites.map((site) => {
            const y = screenY(site.p);
            const tag = statusNote[site.status];
            const gothic = site.status === "archived";
            const at = lettering(site, y, Boolean(tag));
            return (
              <Link
                key={site.id}
                href={`/projects/${site.slug}`}
                data-scene-item={`site:${site.slug}`}
                // The atlas's condition key dims the other sites by this (see `Atlas`).
                data-site-status={
                  route === "projects" ? site.status : undefined
                }
                // The name plus any status line, as lettered on the map.
                aria-label={tag ? `${site.name} ${tag}` : site.name}
                onPointerEnter={(event) => {
                  aimLoupe(site.x, site.p);
                  pingSite(event);
                }}
                onFocus={() => aimLoupe(site.x, site.p)}
                className="group map-press transition-opacity duration-200 outline-none data-dim:opacity-25"
              >
                <desc>{`${site.year}, ${site.status === "wip" ? "in progress" : site.status}`}</desc>
                {/* 40 units: at least 24px under the finger on the folded phone strip. */}
                <circle
                  cx={site.x}
                  cy={y}
                  r="20"
                  className="fill-transparent"
                />
                <SiteSymbol site={site} />
                {/* Every site is lettered, so each mark says what it opens; the unselected ones in a lighter hand. */}
                <g>
                  <text
                    x={at.x}
                    y={at.name}
                    textAnchor={at.anchor}
                    className={cn(
                      halo,
                      "decoration-1 underline-offset-2 group-hover:fill-water group-hover:underline group-focus-visible:fill-water group-focus-visible:underline",
                      site.featured ? "fill-ink" : "fill-ink-soft",
                      gothic
                        ? site.featured
                          ? "font-gothic text-[16px] max-md:text-[21px]"
                          : "font-gothic text-[14px] max-md:text-[18px]"
                        : site.featured
                          ? "font-serif text-[14px] max-md:text-[19px]"
                          : "font-serif text-[12.5px] max-md:text-[16px]"
                    )}
                  >
                    {site.name}
                  </text>{" "}
                  {tag ? (
                    <text
                      x={at.x}
                      y={at.tag}
                      textAnchor={at.anchor}
                      className={note}
                    >
                      {tag}
                    </text>
                  ) : null}
                </g>
                <rect
                  x={site.x - 9}
                  y={y - 10}
                  width="18"
                  height="18"
                  className="fill-none stroke-water opacity-0 group-focus-visible:opacity-100"
                  strokeWidth="1.5"
                />
              </Link>
            );
          })}

          {instrument ? (
            // The theodolite at the coast is surveying today: it opens /now.
            <Link
              href="/now"
              data-scene-item="place:/now"
              aria-label="Now: what is being surveyed today"
              className="group map-press outline-none"
            >
              {/* A pointer target of 40 units round the instrument, at least 24px on any screen. */}
              <rect
                x={instrument.x - TARGET / 2}
                y={instrument.y - 10 - TARGET / 2}
                width={TARGET}
                height={TARGET}
                className="fill-transparent"
              />
              <rect
                x={instrument.x - 9}
                y={instrument.y - 24}
                width="18"
                height="28"
                className="fill-transparent stroke-water [stroke-opacity:0] group-focus-visible:[stroke-opacity:1]"
                strokeWidth="1.5"
              />
            </Link>
          ) : null}

          <g aria-hidden>
            {/* A year lettered where the coast's month is would overprint it. */}
            {years
              .filter(({ x }) => Math.abs(x + 22 - relief.coast) > 70)
              .map(({ year, x }) => (
                <text key={year} x={x + 4} y={Y1 + 28} className={grid}>
                  {year}
                </text>
              ))}
            <text
              x={relief.coast}
              y={Y1 + 28}
              textAnchor="middle"
              className={cn(grid, "fill-revision")}
            >
              {monthLabel(relief.today)}
            </text>
            <g textAnchor="end">
              {northings.map((n) => (
                <text
                  key={n}
                  x={X0 - 7}
                  y={screenY((10 - n) * ROW) + 3}
                  className={cn(grid, n === 5 && "fill-ink-soft")}
                >
                  {String(n).padStart(2, "0")}
                </text>
              ))}
            </g>
            <g transform={`translate(${X0} ${SHEET.H - 30})`}>
              <rect
                width={relief.yearW}
                height="5"
                className="fill-none stroke-ink"
                strokeWidth="0.8"
              />
              <rect width={relief.yearW / 4} height="5" className="fill-ink" />
              <rect
                x={relief.yearW / 2}
                width={relief.yearW / 4}
                height="5"
                className="fill-ink"
              />
              <text y="20" className={cn(grid, "fill-ink-soft")}>
                0
              </text>
              <text
                x={relief.yearW / 2}
                y="20"
                textAnchor="middle"
                className={cn(grid, "fill-ink-soft")}
              >
                6
              </text>
              <text
                x={relief.yearW}
                y="20"
                textAnchor="middle"
                className={cn(grid, "fill-ink-soft")}
              >
                12 MONTHS
              </text>
            </g>
            <text
              x={X1}
              y={SHEET.H - 24}
              textAnchor="end"
              className={cn(grid, "fill-ink-soft max-md:hidden")}
            >
              CONTOUR INTERVAL {SHEET.INTERVAL} MONTHS · HEIGHTS IN MONTHS IN
              ROLE
            </text>
            <g
              transform={`translate(${X1 + 20} 118)`}
              className="stroke-ink"
              strokeWidth="0.9"
            >
              <path d="M0 0V-38" />
              <path d="M0 -38L-4 -26H0Z" className="fill-ink" />
              <text
                y="-44"
                textAnchor="middle"
                stroke="none"
                className={cn(grid, "fill-ink")}
              >
                N
              </text>
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
