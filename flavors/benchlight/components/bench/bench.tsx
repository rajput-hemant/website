import { LazySceneLoader } from "@/flavors/benchlight/components/scene/lazy-scene-loader";
import { STATUS_NAME } from "@/flavors/benchlight/lib/collection";
import { encodeBoard, signItem } from "@/flavors/benchlight/lib/neon/board";
import {
  fillName,
  lightName,
  signNo,
  specLine,
  type Sign,
  type SignSource,
} from "@/flavors/benchlight/lib/neon/sign";
import { phoneAspect, viewOf } from "@/flavors/benchlight/lib/neon/view";
import { cn, cssVars } from "@/flavors/benchlight/lib/utils";

import { BenchDrawing } from "./bench-drawing";
import { PowerState, PowerSwitch } from "./power-switch";
import { SignHover } from "./sign-hover";

/** "auto": tall below 768px, wide from it. "tall": tall at every width. */
export type StageShape = "auto" | "tall";

const mark = (sign: Sign, focus: number) => ({
  "data-scene-item": signItem(sign.index),
  "data-focus": sign.index === focus ? "" : undefined,
});

/**
 * The bench: the pattern's paper and the sign over it, drawn still as its
 * poster through the live camera's own eye; the loader that lends the
 * session's canvas to it (the poster lies over the canvas and fades off
 * it once the bench is drawn: a true cross-fade of two images that line
 * up); and the job ticket over both. Its aspect is fixed per breakpoint
 * (framed to the page's sign on phones, 2:1 wide, 4:3 when pinned), so
 * poster, canvas and ticket share one layout and nothing shifts. It is
 * aria-hidden: the caption says what is on the bench.
 */
export function BenchStage({
  sources,
  signs,
  focus,
  route,
  shape = "auto",
  className,
}: {
  sources: readonly SignSource[];
  signs: readonly Sign[];
  /** The sign on the bench when nothing is pointed at. */
  focus: number;
  route: string;
  shape?: StageShape;
  className?: string;
}) {
  // On a phone the bench is framed to the page's own sign, so a long
  // name fills it without bare paper above and below.
  const own = signs[focus] ?? signs[0];
  const phone = own ? phoneAspect(viewOf(own)) : 1.5;
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={encodeBoard(sources, focus)}
      data-stage={shape}
      style={cssVars({ "--bn-aspect": phone.toFixed(3) })}
      className={cn(
        "bn-stage relative w-full overflow-hidden",
        shape === "auto"
          ? "aspect-(--bn-aspect) md:aspect-[2/1]"
          : "aspect-(--bn-aspect) md:aspect-[4/3]",
        className
      )}
    >
      <div
        data-scene-poster
        aria-hidden
        className="bn-poster pointer-events-none absolute inset-0 z-[1]"
      >
        {signs.map((sign) => (
          <BenchDrawing
            key={sign.index}
            sign={sign}
            uid={`bench-${route}-${sign.index}`}
            item={signItem(sign.index)}
            focused={sign.index === focus}
            className="bn-mark bn-poster-sign absolute inset-0 size-full"
          />
        ))}
      </div>
      <LazySceneLoader route={route} />
      <SignHover />
      <PowerState />
      <span aria-hidden className="pointer-events-none absolute inset-0 z-30">
        {signs.map((sign) => (
          <span
            key={sign.index}
            {...mark(sign, focus)}
            className="bn-mark bn-ticket bn-bench-ticket"
          >
            <span className="bn-ticket-no">Job {signNo(sign.index)}</span>
            <span className="bn-ticket-name">
              {sign.fill.gas}, {sign.diameter} mm
            </span>
          </span>
        ))}
      </span>
    </div>
  );
}

/**
 * What is on the bench, for the caption: one line per sign, stacked in
 * one cell so the caption never changes height; the page's pointing (or
 * the page's own sign) shows one.
 */
export function OnTheBench({
  signs,
  focus,
  className,
}: {
  signs: readonly Sign[];
  focus: number;
  className?: string;
}) {
  return (
    <span className={cn("grid", className)}>
      {signs.map((sign) => (
        <span
          key={sign.index}
          {...mark(sign, focus)}
          className="bn-mark bn-on-bench [grid-area:1/1]"
        >
          <span className="text-ink">
            No. {signNo(sign.index)}
            {sign.name ? `, ${sign.name}` : ""}
          </span>
          <span>
            {fillName(sign.fill)}, lit {lightName(sign.fill)}
            {sign.featured ? ", with a swash" : ""}
          </span>
          <span className="bn-numbers">
            {specLine(sign)} · {STATUS_NAME[sign.status] ?? sign.status}
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * The bench as a figure: the stage, then its caption (the figure's
 * number and what is on the bench), the switch, and the invitation to use
 * the lamp, shown only while the live bench is there.
 */
export function Bench({
  sources,
  signs,
  focus,
  route,
  number,
  shape = "auto",
  controls = true,
  className,
}: {
  sources: readonly SignSource[];
  signs: readonly Sign[];
  focus: number;
  route: string;
  /** The figure's number on the page: "Fig. 1". */
  number: number;
  shape?: StageShape;
  /** Its own switch in the caption; off where the page has the transformer. */
  controls?: boolean;
  className?: string;
}) {
  const stacked = shape === "tall";
  return (
    <figure className={cn("bn-bench", className)}>
      <BenchStage
        sources={sources}
        signs={signs}
        focus={focus}
        route={route}
        shape={shape}
      />
      <figcaption
        className={cn(
          "mt-5 grid gap-x-10 gap-y-4 font-sans text-sm text-soft",
          !stacked && "lg:grid-cols-12"
        )}
      >
        <span
          className={cn(
            "grid content-start gap-1",
            !stacked && "lg:col-span-7"
          )}
        >
          <span className="label">Fig. {number}. On the bench</span>
          {signs.length > 0 ? (
            <OnTheBench signs={signs} focus={focus} />
          ) : (
            <span>The bench is clear.</span>
          )}
        </span>
        <span
          data-print="hide"
          className={cn(
            "grid content-start justify-items-start gap-1",
            !stacked && "lg:col-span-5 lg:justify-items-end lg:text-right"
          )}
        >
          {controls && signs.length > 0 ? <PowerSwitch /> : null}
          <span className="bn-live-hint label">
            <span className="fine:hidden">
              Tap the bench to throw the switch
            </span>
            <span className="hidden fine:inline">
              The pointer is a hand lamp; click the bench to throw the switch
            </span>
          </span>
        </span>
      </figcaption>
    </figure>
  );
}
