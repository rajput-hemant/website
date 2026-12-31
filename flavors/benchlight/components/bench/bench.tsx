import { LazySceneLoader } from "@/flavors/benchlight/components/scene/lazy-scene-loader";
import { STATUS_NAME } from "@/flavors/benchlight/lib/collection";
import { BEND_START } from "@/flavors/benchlight/lib/neon/bend";
import { encodeBoard, signItem } from "@/flavors/benchlight/lib/neon/board";
import {
  fillName,
  lightName,
  signNo,
  specLine,
  type Sign,
  type SignSource,
} from "@/flavors/benchlight/lib/neon/sign";
import { liftOf } from "@/flavors/benchlight/lib/neon/svg";
import { phoneAspect, viewOf } from "@/flavors/benchlight/lib/neon/view";
import { cn, cssVars } from "@/flavors/benchlight/lib/utils";
import { WALL_MARGIN } from "@/flavors/benchlight/lib/wall";

import { SharedTransition } from "@/components/semantic/showcase/view-transition";

import { BenchDrawing } from "./bench-drawing";
import { BendControl } from "./bend-control";
import { PowerState, PowerSwitch } from "./power-switch";
import { SignHover } from "./sign-hover";
import { StepDownNote } from "./step-down-note";

/** "auto": tall below 768px, wide from it. "tall": tall at every width. */
export type StageShape = "auto" | "tall";

const mark = (sign: Sign, focus: number, phone: number) => ({
  "data-scene-item": signItem(sign.index),
  "data-focus": sign.index === focus ? "" : undefined,
  "data-phone": sign.index === phone ? "" : undefined,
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
  phone = focus,
  route,
  shape = "auto",
  bend = false,
  lift,
  className,
}: {
  sources: readonly SignSource[];
  /**
   * The signs the stage can show (by their `index`): every sign where the
   * page points at them all, or only those a page can point at.
   */
  signs: readonly Sign[];
  /** The sign on the bench when nothing is pointed at. */
  focus: number;
  /** The sign a phone's bench opens on instead; the page's own by default. */
  phone?: number;
  route: string;
  shape?: StageShape;
  /** The sign is still being bent: the reader feeds the tube (About). */
  bend?: boolean;
  /**
   * The view transition name of the sign lifted off the wall onto this
   * bench (the project page): it lands on the box the bench draws it in.
   */
  lift?: string | undefined;
  className?: string;
}) {
  // On a phone the bench is framed to the sign it opens on, so the name
  // fills it without bare paper above and below.
  const at = (index: number) => signs.find((s) => s.index === index);
  const own = at(phone) ?? at(focus) ?? signs[0];
  const aspect = own ? phoneAspect(viewOf(own)) : 1.5;
  const landing = at(focus);
  const land = lift && landing ? liftOf(landing, WALL_MARGIN) : null;
  return (
    <div
      data-scene-slot
      data-scene-route={route}
      data-scene-board={encodeBoard(sources, focus, phone, bend)}
      data-stage={shape}
      data-bend={bend ? "" : undefined}
      style={cssVars({
        "--bn-aspect": aspect.toFixed(3),
        ...(bend ? { "--bn-bent": String(BEND_START) } : {}),
      })}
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
            phone={sign.index === phone}
            className="bn-mark bn-poster-sign absolute inset-0 size-full"
          />
        ))}
      </div>
      {lift && land ? (
        // The poster's frame (its view box, fitted as `meet` fits it), and
        // in it the box the sign's face is drawn in: the wall's hung sign
        // lands there. Empty, so the bench itself is what is seen after.
        <span
          aria-hidden
          className="bn-lift-frame"
          style={cssVars({ "--bn-frame": String(land.aspect) })}
        >
          <SharedTransition name={lift} share="bn-lift">
            <span
              className="bn-lift-box"
              style={{
                left: `${land.left}%`,
                top: `${land.top}%`,
                width: `${land.width}%`,
                height: `${land.height}%`,
              }}
            />
          </SharedTransition>
        </span>
      ) : null}
      <LazySceneLoader route={route} />
      <SignHover />
      <PowerState clickable={!bend} />
      <StepDownNote />
      <span aria-hidden className="pointer-events-none absolute inset-0 z-30">
        {signs.map((sign) => (
          <span
            key={sign.index}
            {...mark(sign, focus, phone)}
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
  phone = focus,
  className,
}: {
  signs: readonly Sign[];
  focus: number;
  phone?: number;
  className?: string;
}) {
  return (
    <span className={cn("grid", className)}>
      {signs.map((sign) => (
        <span
          key={sign.index}
          {...mark(sign, focus, phone)}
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
  phone = focus,
  route,
  number,
  shape = "auto",
  controls = true,
  bend,
  lift,
  className,
}: {
  sources: readonly SignSource[];
  signs: readonly Sign[];
  focus: number;
  /** The sign a phone's bench opens on instead; the page's own by default. */
  phone?: number;
  route: string;
  /** The figure's number on the page: "Fig. 1". */
  number: number;
  shape?: StageShape;
  /** Its own switch in the caption; off where the page has the transformer. */
  controls?: boolean;
  /** A bending bench: the caption's control feeds the tube, naming this. */
  bend?: string | undefined;
  /** The view transition name of the sign lifted onto this bench. */
  lift?: string | undefined;
  className?: string;
}) {
  const stacked = shape === "tall";
  return (
    <figure className={cn("bn-bench", className)}>
      <BenchStage
        sources={sources}
        signs={signs}
        focus={focus}
        phone={phone}
        route={route}
        shape={shape}
        bend={bend !== undefined}
        lift={lift}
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
            <OnTheBench signs={signs} focus={focus} phone={phone} />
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
          {bend !== undefined && signs.length > 0 ? (
            <>
              <BendControl label={bend} />
              <span className="bn-live-hint label">
                <span className="fine:hidden">
                  Drag across the bench to feed the tube
                </span>
                <span className="hidden fine:inline">
                  Drag across the bench to feed the tube through the burner
                </span>
              </span>
            </>
          ) : (
            <>
              {controls && signs.length > 0 ? <PowerSwitch /> : null}
              <span className="bn-live-hint label">
                <span className="bn-lamp-hint">
                  The pointer is a hand lamp;{" "}
                </span>
                {/* By pointer, in CSS alone, so the server's text is already
                    the right one: a finger, a mouse or pen, or both. */}
                <span className="bn-hint-touch">
                  Tap the bench to throw the switch
                </span>
                <span className="bn-hint-fine">
                  click the bench to throw the switch
                </span>
                <span className="bn-hint-both">
                  click or tap the bench to throw the switch
                </span>
                <span className="bn-walk-hint">
                  <span className="bn-hint-touch">
                    , swipe sideways to walk round it
                  </span>
                  <span className="bn-hint-fine bn-hint-both">
                    , drag to walk round it
                  </span>
                </span>
              </span>
            </>
          )}
        </span>
      </figcaption>
    </figure>
  );
}
