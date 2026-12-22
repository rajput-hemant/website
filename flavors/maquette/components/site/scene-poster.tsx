"use client";

import * as React from "react";
import {
  BAY,
  parseBoard,
  siteOf,
  type Material,
} from "@/flavors/maquette/lib/model";
import {
  modelStore,
  type ModelState,
} from "@/flavors/maquette/lib/model-store";
import { blockCenter, drawModel } from "@/flavors/maquette/lib/scene/axo";
import { placePins } from "@/flavors/maquette/lib/scene/labels";
import { poses, type SceneRoute } from "@/flavors/maquette/lib/scene/poses";
import { DEFAULT_MINUTES, lightAt } from "@/flavors/maquette/lib/sun";
import { sunStore } from "@/flavors/maquette/lib/sun-store";

import { useRootData } from "@/components/semantic/use-root-data";

import { PinLayer, type Pin, type PinPlace } from "./pin-layer";

export type { Pin };

const FILL: Record<Material, string> = {
  card: "m-card",
  grey: "m-grey",
  foam: "m-foam",
  wood: "m-wood",
};

/** Jost at 12px, about: a name's label width from its length. */
const labelWidth = (name: string) => 30 + name.length * 6.6;

/** The stage's size in CSS pixels, once measured; null during SSR and hydration. */
function useStageSize(ref: React.RefObject<HTMLElement | null>) {
  const [size, setSize] = React.useState<{ w: number; h: number } | null>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width < 1 || height < 1) return;
      const w = Math.round(width);
      const h = Math.round(height);
      setSize((old) => (old && old.w === w && old.h === h ? old : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

/** Whether the slot's live canvas has taken over (the poster is then hidden). */
function useLive(ref: React.RefObject<HTMLElement | null>) {
  const [live, setLive] = React.useState(false);
  React.useEffect(() => {
    const slot = ref.current?.closest("[data-scene-slot]");
    if (!slot) return;
    const read = () => setLive(!!slot.querySelector("[data-scene-live]"));
    read();
    const mo = new MutationObserver(read);
    mo.observe(slot, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-scene-live"],
    });
    return () => mo.disconnect();
  }, [ref]);
  return live;
}

/** The study's time, followed only while the poster is what people see. */
function usePosterMinutes(follow: boolean) {
  const subscribe = React.useCallback(
    (onChange: () => void) =>
      follow ? sunStore.subscribe(onChange) : () => {},
    [follow]
  );
  return React.useSyncExternalStore(
    subscribe,
    () => sunStore.getState().minutes,
    () => DEFAULT_MINUTES
  );
}

/**
 * A value of the model store (the project page's section plane, the work
 * page's storeys built), followed only while the poster is what people see.
 */
function usePosterModel<T>(follow: boolean, pick: (state: ModelState) => T) {
  const subscribe = React.useCallback(
    (onChange: () => void) =>
      follow ? modelStore.subscribe(onChange) : () => {},
    [follow]
  );
  return React.useSyncExternalStore(
    subscribe,
    () => pick(modelStore.getState()),
    () => pick(modelStore.getInitialState())
  );
}

const pickCut = (state: ModelState) => state.cut;
const pickBuilt = (state: ModelState) => state.built;

/**
 * The block the nearest scene item stands for, as the scene reads it:
 * `piece:<slug>` and `role:<id>` name a block by its id; a review table's
 * `card:<id>`, `test:<slug>` and `sample:<id>` are block ids themselves.
 */
export const pointedPiece = (target: EventTarget | null) => {
  if (!(target instanceof Element)) return null;
  const item =
    target.closest<HTMLElement>("[data-scene-item]")?.dataset.sceneItem;
  if (!item) return null;
  const own = item.match(/^(?:piece|role):(.+)$/)?.[1];
  if (own) return own;
  return /^(?:card|test|sample):./.test(item) ? item : null;
};

/**
 * The piece pointed at or focused anywhere on the page, so the poster lifts
 * it as the scene would. Off while the scene is live (the scene does it).
 */
function usePointedPiece(on: boolean) {
  const [piece, setPiece] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!on) return;
    const over = (e: Event) => {
      const id = pointedPiece(e.target);
      if (id) setPiece(id);
    };
    const out = (e: FocusEvent | PointerEvent) => {
      const id = pointedPiece(e.target);
      if (id && pointedPiece(e.relatedTarget) !== id) {
        setPiece((p) => (p === id ? null : p));
      }
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("focusin", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("focusout", out);
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("focusin", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("focusout", out);
      setPiece(null);
    };
  }, [on]);
  return on ? piece : null;
}

/**
 * The model drawn through the scene's own fitted camera, lit by the shadow
 * study's sun (or the lamp at night), so its shadows follow the slider as
 * the scene's do. It is the poster until the canvas is ready, and the whole
 * scene without WebGL, with the scene off, or on low power. While the live
 * canvas covers it, it stops following the sun and the pointer: nobody sees
 * it then, so it costs nothing.
 */
export function ScenePoster({
  route,
  board,
  pins = [],
}: {
  route: SceneRoute;
  board: string | null;
  pins?: readonly Pin[];
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const size = useStageSize(ref);
  const live = useLive(ref);
  const minutes = usePosterMinutes(!live);
  const night = useRootData("theme", "light") === "dark";
  const pointed = usePointedPiece(!live);
  const plan = parseBoard(board);
  const cutting = route === "project";
  const fraction = usePosterModel(cutting && !live, pickCut);
  // The work page's building stands only up to the storey being read.
  const built = usePosterModel(route === "work" && !live, pickBuilt);
  const lifted = new Set<string>();
  // The project page's piece stands on its own turntable: it is cut, not lifted.
  if (plan.focus && !cutting) lifted.add(plan.focus);
  if (pointed && !cutting) lifted.add(pointed);
  const own = cutting
    ? plan.blocks.find((b) => b.id === plan.focus)
    : undefined;
  const cut = own
    ? blockCenter(own, siteOf(plan)).x -
      (own.cols * BAY) / 2 +
      fraction * own.cols * BAY
    : null;
  const width = size?.w ?? 800;
  const height = size?.h ?? 500;
  const drawing = drawModel(
    plan,
    poses[route],
    lightAt(minutes, night),
    width,
    height,
    lifted,
    { dolly: route === "projects" ? plan.focus : null, cut, built }
  );
  const uid = React.useId().replace(/:/g, "");
  const clip = `poster-site-${uid}`;
  const pool = `poster-pool-${uid}`;
  const hatch = `poster-hatch-${uid}`;

  // Pins, placed in pixels once the stage is measured.
  let places: Map<string, PinPlace> | undefined;
  if (size) {
    const byId = new Map(drawing.blocks.map((b) => [b.id, b]));
    const phone = width < 640;
    const shown = pins.flatMap((pin) => {
      const block = byId.get(pin.id);
      return block && !block.planned ? [{ pin, block }] : [];
    });
    const placed = placePins(
      shown.map(({ pin, block }) => {
        const on = lifted.has(pin.id);
        const named = on || (!!pin.named && !phone);
        return {
          x: block.pin.x - 12,
          y: block.pin.y - 38,
          w: named ? labelWidth(pin.name) : 24,
          on,
        };
      }),
      width
    );
    places = new Map(
      shown.flatMap(({ pin }, i) => {
        const place = placed[i];
        return place ? [[pin.id, place]] : [];
      })
    );
  }

  return (
    <div ref={ref} className="absolute inset-0">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden
        focusable="false"
        className="block h-full w-full"
      >
        {night ? (
          <radialGradient id={pool}>
            <stop offset="0" stopColor="#ffe9c8" stopOpacity="0.42" />
            <stop offset="0.55" stopColor="#ffe9c8" stopOpacity="0.16" />
            <stop offset="1" stopColor="#ffe9c8" stopOpacity="0" />
          </radialGradient>
        ) : null}
        {cut !== null ? (
          <pattern
            id={hatch}
            width="6"
            height="6"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="6" height="6" className="fill-scene-cut" />
            <path d="M0 0V6" className="stroke-scene-hatch" strokeWidth="1.4" />
          </pattern>
        ) : null}
        {drawing.plinth.map((face) => (
          <g key={face.points}>
            <polygon className="fill-plinth" points={face.points} />
            <polygon points={face.points} opacity={face.shade} />
          </g>
        ))}
        <polygon className="m-site" points={drawing.card} />
        {night ? (
          <ellipse
            cx={drawing.centre.x}
            cy={drawing.centre.y}
            rx={drawing.centre.rx * 1.25}
            ry={drawing.centre.ry * 1.25}
            fill={`url(#${pool})`}
          />
        ) : null}
        {/* Shadows fall on the site card; a low sun's run off its edge is cut there. */}
        <clipPath id={clip}>
          <polygon points={drawing.card} />
        </clipPath>
        <g clipPath={`url(#${clip})`}>
          {drawing.shadows.map((points, i) => (
            <polygon key={i} className="m-shade" points={points} />
          ))}
        </g>
        {drawing.base ? (
          <polygon className="m-wood" strokeWidth={2.2} points={drawing.base} />
        ) : null}
        {drawing.blocks.map((block) => (
          <g
            key={block.id}
            data-mq-block={block.id}
            data-mq-planned={block.planned || undefined}
            opacity={block.ghosted ? 0.32 : undefined}
          >
            {block.faces.map((face) => (
              <g key={face.points}>
                <polygon
                  className={FILL[block.material]}
                  strokeWidth={0.6}
                  points={face.points}
                />
                <polygon points={face.points} opacity={face.shade} />
              </g>
            ))}
            <path
              className={block.material === "wood" ? "m-wood" : "m-line"}
              strokeWidth={block.material === "wood" ? 1.6 : 0.6}
              d={block.lines.join("")}
            />
            {block.cut ? (
              <g data-mq-cut-face>
                <polygon
                  fill={`url(#${hatch})`}
                  fillOpacity={block.cut.open ? 0.35 : 1}
                  className="stroke-ink"
                  strokeWidth={block.cut.open ? 0.8 : 1.4}
                  points={block.cut.points}
                />
                <path
                  className="stroke-ink"
                  strokeWidth={block.cut.open ? 2.2 : 0.8}
                  fill="none"
                  d={block.cut.lines}
                />
              </g>
            ) : null}
            {block.ghost ? (
              <path
                className="stroke-ink/45"
                strokeWidth={0.8}
                strokeDasharray="4 3"
                fill="none"
                d={block.ghost}
              />
            ) : null}
          </g>
        ))}
      </svg>
      {places ? <PinLayer pins={pins} places={places} /> : null}
    </div>
  );
}
