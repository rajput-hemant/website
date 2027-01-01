"use client";

import * as React from "react";
import {
  heldTool,
  holdTool,
  onTool,
  type Tool,
} from "@/flavors/ebru/lib/marbling/hand";
import {
  request,
  type BathRequest,
} from "@/flavors/ebru/lib/marbling/requests";
import { cn } from "@/flavors/ebru/lib/utils";

import { sceneStore } from "@/lib/scene/store";
import { detectTier } from "@/lib/scene/tier";
import { useRootData } from "@/components/semantic/use-root-data";

type Laid = Exclude<Tool, "hand">;

const TOOLS: { tool: Laid; name: string }[] = [
  { tool: "stylus", name: "Stylus" },
  { tool: "comb", name: "Comb" },
  { tool: "drops", name: "Drops" },
];

/**
 * The tool in hand used once from a button (the keyboard's and the screen
 * reader's way to work the bath): what it asks of the bath, and its name.
 */
const USE: Record<Laid, { what: BathRequest; label: string; voice: string }> = {
  stylus: { what: "line", label: "Draw a line", voice: "draught" },
  comb: { what: "comb", label: "Draw it through", voice: "draught" },
  drops: { what: "drop", label: "Let a drop fall", voice: "tap" },
};

/** What the hand holds, said once it changes (fine pointer, then touch). */
const SAYS: Record<Tool, [string, string]> = {
  hand: [
    "Pick up a tool, or work the size by hand: move to draw, press to comb, click to drop ink.",
    "Pick up a tool, or draw a finger sideways through the size; tap to drop ink.",
  ],
  stylus: [
    "The stylus is in hand: move it through the size to draw one line.",
    "The stylus is in hand: draw a finger through the size.",
  ],
  comb: [
    "The comb is in hand: press and draw it through the size.",
    "The comb is in hand: draw a finger through the size.",
  ],
  drops: [
    "The brush is loaded: click where a drop should fall.",
    "The brush is loaded: tap where a drop should fall.",
  ],
};

const serverTool = (): Tool => "hand";

/**
 * Whether this device has no live bath to give: no WebGL 2, data saving,
 * the scene turned off, or a scene that gave up (lost its context).
 */
const noScene = () => sceneStore.getState().maxTier === 0 || detectTier() === 0;
const serverNoScene = () => false;

/** The tools as they lie on the rest, drawn side on (160 by 40). */
function ToolArt({ tool }: { tool: Laid }) {
  if (tool === "stylus")
    return (
      <>
        <rect className="eb-wood" x="8" y="15" width="92" height="10" rx="5" />
        <rect
          className="eb-brass"
          x="99"
          y="15.5"
          width="9"
          height="9"
          rx="1"
        />
        <path className="eb-steel" d="M108 18.2 152 20 108 21.8Z" />
      </>
    );
  if (tool === "comb")
    return (
      <>
        <path
          className="eb-tines"
          d={Array.from({ length: 17 }, (_, i) => `M${15 + i * 8} 14V35`).join(
            ""
          )}
        />
        <rect className="eb-wood" x="9" y="7" width="142" height="8" rx="2" />
      </>
    );
  return (
    <>
      <rect className="eb-wood" x="8" y="17" width="82" height="7" rx="3.5" />
      <rect
        className="eb-cord"
        x="89"
        y="15.5"
        width="9"
        height="10"
        rx="1.5"
      />
      <path
        className="eb-straw"
        d="M98 18 136 7M98 19.5 139 13M98 20.5 140 20M98 21.5 139 27M98 23 136 33"
      />
      <circle className="eb-ink" cx="147" cy="21" r="4.2" />
      <circle className="eb-ink" cx="155" cy="29" r="2" />
    </>
  );
}

/** A fresh sheet lying on the rail, a corner lifted (160 by 40). */
function PaperArt() {
  return (
    <>
      <path className="eb-sheet-under" d="M30 33 40 11H136L128 33Z" />
      <path className="eb-sheet" d="M24 30 36 8H130L124 30Z" />
      <path className="eb-sheet-lift" d="M124 30 130 19 135 25Z" />
    </>
  );
}

/**
 * The tool rest under the home bath: a stylus, a comb and a brush loaded
 * with drops lie on a wooden rail, each a button the reader picks up (and
 * puts back with a second press, or Escape). The tool in hand rises off
 * the rest, and over the bath a fine pointer carries it (`[data-held]` in
 * the stage), so the bath does only that tool's work (`hand.ts`). With
 * no live bath (motion off, no WebGL, a device that keeps it still) the
 * tools lie on the rest as a picture, inert. While the live bath is still
 * being made ready they are drawn as tools and already answer: a tool
 * picked up then is in hand when the bath arrives (the bath reads the
 * hand on each of its own events), and a use pressed then waits for the
 * bath's first frame (`requests.ts`). At the rail's end lies a
 * fresh sheet: pressed, the sheet in the bath is pulled again from a clean
 * size. With a tool in hand, a button beside what the rest says uses it
 * once (a line, a pass of the comb, a drop), so the keyboard works the
 * bath with the same tools as the hand. Nothing here runs frames:
 * the tool in the bath moves only with the pointer's own events.
 */
export function ToolRest({ className }: { className?: string }) {
  const held = React.useSyncExternalStore(onTool, heldTool, serverTool);
  const bath = useRootData("ebBath", "none");
  // Set when the device steps the live bath down to its still plate.
  const still = useRootData("ebStill", "none");
  const motion = useRootData("motion", "on");
  const none = React.useSyncExternalStore(
    sceneStore.subscribe,
    noScene,
    serverNoScene
  );
  // Kept still for good on this visit, so the tools are a picture. Until
  // the live bath is drawn (it compiles first) they wait, drawn as tools.
  const kept = still !== "none" || motion !== "on" || none;
  const live = bath !== "none" && !kept;
  const here = React.useRef<HTMLSpanElement>(null);
  // A tool picked up from the keyboard hands the focus to its use button,
  // one Tab from what it does (Escape there gives it back to the tool).
  const toUse = React.useRef(false);
  React.useEffect(() => {
    if (!toUse.current) return;
    toUse.current = false;
    here.current?.querySelector<HTMLElement>(".eb-rest-use")?.focus();
  }, [held]);

  // The page that picked a tool up puts it back when it goes.
  React.useEffect(() => () => holdTool("hand"), []);
  // A bath kept still takes no tool; one still being made ready keeps
  // the tool picked up while it waits.
  React.useEffect(() => {
    if (kept) holdTool("hand");
  }, [kept]);

  React.useEffect(() => {
    if (held === "hand") return;
    const stage = here.current
      ?.closest("figure")
      ?.querySelector<HTMLElement>(".eb-stage");
    const ghost = stage?.querySelector<HTMLElement>("[data-held-ghost]");
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // The use button goes with the tool: the keyboard keeps its place.
      const rest = here.current;
      if (rest?.querySelector(".eb-rest-use") === document.activeElement)
        rest?.querySelector<HTMLElement>(`[data-tool="${held}"]`)?.focus();
      holdTool("hand");
    };
    window.addEventListener("keydown", onKey);
    if (!stage || !ghost)
      return () => window.removeEventListener("keydown", onKey);
    stage.dataset.held = held;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") {
        delete ghost.dataset.on;
        return;
      }
      const r = stage.getBoundingClientRect();
      ghost.style.translate = `${e.clientX - r.left}px ${e.clientY - r.top}px`;
      ghost.dataset.on = "";
    };
    const leave = () => {
      delete ghost.dataset.on;
    };
    stage.addEventListener("pointermove", move, { passive: true });
    stage.addEventListener("pointerdown", move, { passive: true });
    stage.addEventListener("pointerleave", leave, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", move);
      stage.removeEventListener("pointerleave", leave);
      delete stage.dataset.held;
      delete ghost.dataset.on;
    };
  }, [held]);

  const [fine, touch] = SAYS[held];
  const use = held === "hand" ? null : USE[held];
  return (
    <span
      ref={here}
      data-print="hide"
      data-rest-live={live ? "" : undefined}
      data-rest-kept={kept ? "" : undefined}
      className={cn("eb-rest", className)}
    >
      <span
        role="group"
        aria-label="Tools for the bath"
        inert={kept}
        className="eb-rest-rail"
      >
        {TOOLS.map(({ tool, name }) => (
          <button
            key={tool}
            type="button"
            data-tool={tool}
            aria-pressed={held === tool}
            onClick={(e) => {
              const next = held === tool ? "hand" : tool;
              // A click with no pointer behind it: Enter or Space.
              toUse.current = next !== "hand" && e.detail === 0;
              holdTool(next);
            }}
            className="eb-rest-tool press"
          >
            <svg aria-hidden viewBox="0 0 160 40" className="eb-rest-art">
              <ToolArt tool={tool} />
            </svg>
            <span className="eb-rest-name">{name}</span>
          </button>
        ))}
        <button
          type="button"
          data-voice="pluck"
          onClick={() => request("again")}
          className="eb-rest-tool eb-rest-paper press"
        >
          <svg aria-hidden viewBox="0 0 160 40" className="eb-rest-art">
            <PaperArt />
          </svg>
          <span className="eb-rest-name">Pull again</span>
        </button>
      </span>
      <span className="eb-rest-says text-sm text-soft">
        {/*
         * Both sentences are always there and the page's marks choose one
         * (showcase.css), so a bath kept still says so from first paint,
         * not only once the page is live.
         */}
        <span aria-live="polite">
          <span className="eb-rest-says-live">
            <span className="fine:hidden">{touch}</span>
            <span className="hidden fine:inline">
              {fine}
              {held !== "hand" ? " Escape puts it back." : ""}
            </span>
          </span>
          <span className="eb-rest-says-kept">
            The tools rest by the bath while it is kept still.
          </span>
        </span>
        {!kept && use ? (
          <>
            {" "}
            <button
              type="button"
              data-voice={use.voice}
              onClick={() => request(use.what)}
              className="eb-rest-use press"
            >
              {use.label}
            </button>
          </>
        ) : null}
      </span>
    </span>
  );
}

/**
 * The tool in hand over the bath, for a fine pointer: drawn at the
 * pointer's tip (the rest moves it with the pointer's own events), shown
 * only while a tool is held and the pointer is over the size.
 */
export function HeldGhost() {
  return (
    <span aria-hidden data-held-ghost className="eb-held">
      <svg viewBox="-2 -58 60 60" className="eb-held-stylus">
        <path className="eb-steel-line" d="M0 0 13 -13" />
        <path className="eb-brass-line" d="M13 -13 17 -17" />
        <path className="eb-wood-line" d="M17 -17 54 -54" />
      </svg>
      <span className="eb-held-comb" />
      <svg viewBox="-30 -58 60 62" className="eb-held-drops">
        <path
          className="eb-straw-line"
          d="M-6 -22 -2 -54M0 -22 0 -56M6 -22 2 -54"
        />
        <path
          className="eb-ink"
          d="M0 -16C-4 -10 -5 -6 -5 -4A5 5 0 0 0 5 -4C5 -6 4 -10 0 -16Z"
        />
      </svg>
    </span>
  );
}
