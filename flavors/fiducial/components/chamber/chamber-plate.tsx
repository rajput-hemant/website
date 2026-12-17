import { LazySceneLoader } from "@/flavors/fiducial/components/scene/lazy-scene-loader";
import {
  drawChamber,
  type Drawing,
} from "@/flavors/fiducial/lib/chamber/drawing";
import type { EventSource } from "@/flavors/fiducial/lib/chamber/events";
import {
  chamberModel,
  encodeBoard,
  eventItem,
  figureOf,
} from "@/flavors/fiducial/lib/chamber/model";
import { cn, cssVars } from "@/flavors/fiducial/lib/utils";

import { PlateDrawing } from "./plate-drawing";
import { PlateHover } from "./plate-hover";

const pct = (n: number) => `${(n * 100).toFixed(2)}%`;

const f1 = (n: number) => n.toFixed(1);

/** The scanner's marks for one plate shape: leaders and pencil loops. */
function Marks({
  drawing,
  focus,
  className,
}: {
  drawing: Drawing;
  focus: number;
  className: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${drawing.width} ${drawing.height}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      focusable="false"
      className={cn("absolute inset-0 block size-full", className)}
    >
      {drawing.labels.map((l) => (
        <g
          key={l.index}
          data-scene-item={eventItem(l.index)}
          data-focus={l.index === focus ? "" : undefined}
          className="fd-mark"
        >
          <path
            d={`M${f1(l.leader[0][0])} ${f1(l.leader[0][1])}L${f1(l.leader[1][0])} ${f1(l.leader[1][1])}`}
            className="fd-leader"
          />
          <path d={l.ring} pathLength={1} className="fd-pencil" />
        </g>
      ))}
    </svg>
  );
}

/** The picture number as the film's binary data box: fourteen lamps. */
function DataBox({ value }: { value: number }) {
  return (
    <span aria-hidden className="fd-databox">
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} data-on={(value >> (13 - i)) & 1 ? "" : undefined} />
      ))}
    </span>
  );
}

/**
 * The plate: one photograph of the chamber, every project an event on it.
 * The drawing (the poster, one per plate shape), the loader that lends the
 * session's canvas to it, the scanner's marks and numbers, and the film's
 * own data along its foot. Its aspect is fixed per breakpoint (4:5 on
 * phones, 2:1 from 768px), so the poster, the canvas and the marks share
 * one layout and nothing shifts. All of it is aria-hidden: the key beside
 * it carries the names.
 */
export function ChamberPlate({
  sources,
  focus = -1,
  route,
  idPrefix = "plate",
  view = 1,
  className,
}: {
  sources: readonly EventSource[];
  /** The event this page is about, marked in pencil; -1 for none. */
  focus?: number;
  route: string;
  idPrefix?: string;
  /** The camera the picture was taken through, as the film numbers it. */
  view?: number;
  className?: string;
}) {
  const wide = chamberModel(sources, "wide");
  const tall = chamberModel(sources, "tall");
  const wideDrawing = drawChamber(wide);
  const tallDrawing = drawChamber(tall);
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={encodeBoard(sources, focus)}
      className={cn(
        "fd-plate relative aspect-[4/5] w-full overflow-hidden md:aspect-[2/1]",
        className
      )}
    >
      <div
        data-scene-poster
        aria-hidden
        className="fd-plate-layer absolute inset-0 transition-opacity duration-(--duration-ui)"
      >
        <PlateDrawing
          drawing={wideDrawing}
          id={`${idPrefix}-wide`}
          focus={focus}
          className="max-md:hidden"
        />
        <PlateDrawing
          drawing={tallDrawing}
          id={`${idPrefix}-tall`}
          focus={focus}
          className="md:hidden"
        />
      </div>
      <LazySceneLoader route={route} />
      <PlateHover />
      <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
        <Marks drawing={wideDrawing} focus={focus} className="max-md:hidden" />
        <Marks drawing={tallDrawing} focus={focus} className="md:hidden" />
        {sources.map((source, i) => {
          const w = wideDrawing.labels[i];
          const t = tallDrawing.labels[i];
          if (!w || !t) return null;
          return (
            <span
              key={`${i}-${source.slug}`}
              data-scene-item={eventItem(i)}
              data-focus={i === focus ? "" : undefined}
              data-wside={w.side}
              data-tside={t.side}
              className="fd-mark fd-tag absolute"
              style={cssVars({
                "--wx": pct(w.u),
                "--wy": pct(w.v),
                "--tx": pct(t.u),
                "--ty": pct(t.v),
              })}
            >
              <span className="fd-tag-figure">{figureOf(i)}</span>
              {source.name ? (
                <span className="fd-tag-name">{source.name}</span>
              ) : null}
            </span>
          );
        })}
        <div className="fd-strip">
          <span className="fd-strip-text">
            <span>Roll {wide.roll}</span>
            <span>Frame {wide.picture}</span>
            <span>View {view}</span>
          </span>
          <DataBox value={wide.picture} />
        </div>
      </div>
    </div>
  );
}
