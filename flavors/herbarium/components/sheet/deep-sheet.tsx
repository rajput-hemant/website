"use client";

import * as React from "react";
import { LazySceneLoader } from "@/flavors/herbarium/components/scene/lazy-scene-loader";
import { Barcode } from "@/flavors/herbarium/components/specimen/barcode";
import { LazyPlate } from "@/flavors/herbarium/components/specimen/lazy-drawn";
import {
  authority,
  epithetMeaning,
  phenologyWords,
  roman,
  seasons,
  type SheetData,
} from "@/flavors/herbarium/lib/herbarium";
import {
  leafMark,
  onMark,
  resetLens,
  setLens,
  setMarkBlade,
} from "@/flavors/herbarium/lib/specimen/lens";
import { sow } from "@/flavors/herbarium/lib/specimen/sow";
import { cn, cssVars } from "@/flavors/herbarium/lib/utils";

import { sceneStore, useSceneStore } from "@/lib/scene/store";
import { useSiteIdentity } from "@/components/semantic/identity/site-identity";
import { usePanZoom } from "@/components/semantic/showcase/use-pan-zoom";
import { useMotionOn } from "@/components/semantic/use-root-data";

export type SheetPin = {
  /** The determination slip's element id, the pin's `#` target. */
  id: string;
  /** What the pin's tag says: the slip's heading, or its first words. */
  text: string;
};

const MAX_ZOOM = 6;
/** The first zoom (a button or a key) on the whole sheet: onto the marked leaf. */
const FIRST_ZOOM = 1.5;
/** How far the first drag on the whole sheet brings the lens in, and over how many px. */
const EASE_TO = 1.6;
const EASE_PX = 96;

/**
 * One specimen's sheet, full height, under a hand lens. Drag moves the
 * sheet, pinch or Ctrl/Cmd and the wheel zoom to leaf level, and the
 * buttons (or + - 0 on the focused mount) do the same. The plate is SVG, so
 * it stays sharp at any zoom; the live plant reads the same lens and frames
 * itself to match, and lags and sways when the sheet is moved. The
 * determination slips pinned around the plant are the case study's
 * sections: each pin goes to its slip beside the sheet. The fragment
 * packet glued to the sheet (`packet`) holds the habitat and the links.
 * Written tiny on the plant's largest leaf, as a collector marks a
 * specimen, is the year it was collected and the first thing in its stack
 * (`mark`): too small to read whole, found under the lens; the first
 * zoom from a button or a key goes to that leaf.
 */
export function DeepSheet({
  sheet,
  flora,
  pins,
  packet,
  mark,
}: {
  sheet: SheetData;
  flora: string;
  pins: readonly SheetPin[];
  packet: React.ReactNode;
  /** The first technology in the project's stack, for the leaf's mark. */
  mark?: string | undefined;
}) {
  const { name: collector, initials } = useSiteIdentity();
  const motion = useMotionOn();
  const live = useSceneStore((s) => s.live);
  // Bumped when the plate is in (it hydrates once the grower has loaded,
  // or draws then after a client-side visit), so the leaf mark finds it.
  const [drawn, setDrawn] = React.useState(0);
  const onDrawn = React.useCallback(() => setDrawn((n) => n + 1), []);
  const words = phenologyWords[sheet.phenology];
  const id = React.useId();
  const mountRef = React.useRef<HTMLDivElement | null>(null);
  const pinsRef = React.useRef<HTMLDivElement>(null);
  const readoutRef = React.useRef<HTMLSpanElement>(null);
  const markRef = React.useRef<HTMLSpanElement>(null);
  /** The marked leaf's centre, in the sheet's own px (the lens at x1). */
  const leaf = React.useRef<{ x: number; y: number } | null>(null);

  const lensMoved = React.useCallback(
    (t: { x: number; y: number; scale: number }) => {
      const mount = mountRef.current;
      const layer = pinsRef.current;
      // The plate's outlines divide by it, so they stay hairlines at any zoom.
      mount?.style.setProperty("--lens", String(t.scale));
      if (layer) {
        layer.style.transform = `translate3d(${t.x}px, ${t.y}px, 0) scale(${t.scale})`;
        layer.style.setProperty("--lens", String(t.scale));
      }
      if (readoutRef.current) {
        readoutRef.current.textContent = `\u00d7${t.scale.toFixed(1)}`;
      }
      setLens(
        t.x,
        t.y,
        t.scale,
        mount?.clientWidth ?? 0,
        mount?.clientHeight ?? 0
      );
    },
    []
  );

  const pz = usePanZoom({
    minScale: 1,
    maxScale: MAX_ZOOM,
    keyZoom: 1.5,
    bounds: (scale) => {
      const w = mountRef.current?.clientWidth ?? 0;
      const h = mountRef.current?.clientHeight ?? 0;
      return { minX: w * (1 - scale), maxX: 0, minY: h * (1 - scale), maxY: 0 };
    },
    onChange: lensMoved,
  });
  const { viewportRef, contentRef, viewportProps, zoomBy, reset } = pz;
  const mount = React.useCallback(
    (el: HTMLDivElement | null) => {
      mountRef.current = el;
      viewportRef(el);
    },
    [viewportRef]
  );

  React.useLayoutEffect(() => {
    sceneStore.setState({ board: sheet.board });
  }, [sheet.board]);
  // A press on a pin is a click on its link, not the start of a drag: the
  // mount captures its pointers, which would take the click from the pin.
  React.useEffect(() => {
    const layer = pinsRef.current;
    if (!layer) return;
    const keep = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest(".det-pin")) {
        event.stopPropagation();
      }
    };
    layer.addEventListener("pointerdown", keep);
    return () => layer.removeEventListener("pointerdown", keep);
  }, []);

  // The whole sheet has nowhere to pan, so the first drag on it brings the
  // lens in round the point pressed as the pointer travels (to x1.6 over
  // about 100px), and the same drag goes on to move the magnified sheet.
  // Pointer driven: nothing animates on its own, so no frame is spent.
  const easeStart = React.useEffectEvent(() => pz.get().scale <= 1.001);
  const easeTo = React.useEffectEvent(
    (target: number, ax: number, ay: number) => {
      const t = pz.get();
      if (target <= t.scale) return;
      const ratio = target / t.scale;
      pz.set({
        scale: target,
        x: ax - (ax - t.x) * ratio,
        y: ay - (ay - t.y) * ratio,
      });
    }
  );
  React.useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    let id = -1;
    let sx = 0;
    let sy = 0;
    let ax = 0;
    let ay = 0;
    const end = () => {
      id = -1;
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    function up(event: PointerEvent) {
      if (event.pointerId === id) end();
    }
    const down = (event: PointerEvent) => {
      if (id !== -1) {
        // A second finger: a pinch, which zooms on its own.
        end();
        return;
      }
      if (!event.isPrimary || event.button > 0 || !easeStart()) return;
      const rect = el.getBoundingClientRect();
      id = event.pointerId;
      sx = event.clientX;
      sy = event.clientY;
      ax = sx - rect.left;
      ay = sy - rect.top;
      // The release can land anywhere: listen on the window until it does.
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== id) return;
      // No button held: the release was lost, so this press is over.
      if (event.buttons === 0) {
        end();
        return;
      }
      const d = Math.hypot(event.clientX - sx, event.clientY - sy);
      if (d < 3) return;
      const p = Math.min(1, d / EASE_PX);
      easeTo(1 + (EASE_TO - 1) * p * p * (3 - 2 * p), ax, ay);
      if (p >= 1) end();
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      end();
    };
  }, []);

  // The mark goes on the largest leaf, where the plate draws it; found again
  // whenever the mount changes size.
  const lensNow = React.useEffectEvent(() => pz.get().scale);
  React.useLayoutEffect(() => {
    const el = mountRef.current;
    const note = markRef.current;
    if (!el || !note) return;
    const place = () => {
      const content = el.querySelector<HTMLElement>(".deep-sheet__plate");
      const box = content?.getBoundingClientRect();
      if (!content || !box) return;
      const scale = lensNow();
      // The largest leaf not lying under another (the plate draws the far
      // ones first), so the mark is never hidden in a crowd of leaves.
      const paths = [
        ...content.querySelectorAll<SVGPathElement>(".plate .blade"),
      ];
      const rects = paths.map((b) => b.getBoundingClientRect());
      const under = (r: DOMRect, i: number) => {
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        return rects.some(
          (o, j) =>
            j > i && cx > o.left && cx < o.right && cy > o.top && cy < o.bottom
        );
      };
      let best = -1;
      const area = (i: number) =>
        (rects[i]?.width ?? 0) * (rects[i]?.height ?? 0);
      for (const pass of [true, false]) {
        for (const [i, r] of rects.entries()) {
          if (pass && under(r, i)) continue;
          if (best < 0 || area(i) > area(best)) best = i;
        }
        if (best >= 0) break;
      }
      const path = paths[best];
      const r = rects[best];
      if (!path || !r || r.width === 0) {
        note.hidden = true;
        leaf.current = null;
        setMarkBlade(-1);
        return;
      }
      // On the middle of its midrib, where the live plant's leaf is tracked.
      const [mx, my] = (path.dataset.mid ?? "").split(" ").map(Number);
      const ctm = path.getScreenCTM();
      const at =
        ctm && mx !== undefined && my !== undefined && Number.isFinite(my)
          ? new DOMPoint(mx, my).matrixTransform(ctm)
          : { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      const x = (at.x - box.left) / scale;
      const y = (at.y - box.top) / scale;
      setMarkBlade(Number(path.dataset.leaf ?? -1));
      leaf.current = { x, y };
      note.hidden = false;
      note.style.left = `${x}px`;
      note.style.top = `${y}px`;
    };
    place();
    const sized = new ResizeObserver(place);
    sized.observe(el);
    // The live plant carries the leaf as it turns and sways: so does the mark.
    const off = onMark(() => {
      note.style.setProperty("--mx", `${leafMark.dx}px`);
      note.style.setProperty("--my", `${leafMark.dy}px`);
    });
    return () => {
      sized.disconnect();
      off();
      setMarkBlade(-1);
    };
  }, [sheet.board, drawn]);

  // The first Ctrl or Cmd and wheel (or trackpad pinch) from the whole sheet
  // aims at the marked leaf as the + button does: as the lens comes in to
  // x1.5 the leaf is drawn to the middle; past that it zooms round the pointer.
  const aiming = React.useRef(false);
  const aim = React.useEffectEvent((event: WheelEvent, el: HTMLElement) => {
    if (!(event.ctrlKey || event.metaKey)) return;
    const t = pz.get();
    const at = leaf.current;
    if (t.scale <= 1.001) aiming.current = event.deltaY < 0 && at !== null;
    if (!aiming.current || !at || t.scale >= FIRST_ZOOM) {
      aiming.current = false;
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    const scale = Math.min(
      FIRST_ZOOM,
      Math.max(1, t.scale * Math.exp(-event.deltaY * 0.0025))
    );
    const p = (scale - 1) / (FIRST_ZOOM - 1);
    pz.set({
      scale,
      x: at.x + (el.clientWidth / 2 - at.x) * p - at.x * scale,
      y: at.y + (el.clientHeight / 2 - at.y) * p - at.y * scale,
    });
  });
  React.useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const wheel = (event: WheelEvent) => aim(event, el);
    el.addEventListener("wheel", wheel, { capture: true, passive: false });
    return () => el.removeEventListener("wheel", wheel, { capture: true });
  }, []);

  // The first zoom on the whole sheet lands on the marked leaf, not on the
  // paper at the middle; after that, the buttons and keys zoom round it.
  const zoomIn = () => {
    const t = pz.get();
    const el = mountRef.current;
    const at = leaf.current;
    if (t.scale > 1.001 || !el || !at) {
      zoomBy(FIRST_ZOOM);
      return;
    }
    pz.set({
      scale: FIRST_ZOOM,
      x: el.clientWidth / 2 - at.x * FIRST_ZOOM,
      y: el.clientHeight / 2 - at.y * FIRST_ZOOM,
    });
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (
      event.target === event.currentTarget &&
      (event.key === "+" || event.key === "=") &&
      pz.get().scale <= 1.001
    ) {
      event.preventDefault();
      zoomIn();
      return;
    }
    viewportProps.onKeyDown(event);
  };

  // Every other sheet is seen whole.
  React.useEffect(() => resetLens, []);

  return (
    <figure
      aria-labelledby={`${id}-name`}
      aria-describedby={`${id}-desc`}
      className="deep-sheet sheet @container"
    >
      <div className="flex items-start justify-between gap-4">
        <p className="label">
          Herbarium {initials}
          <span aria-hidden> &middot; </span>
          {flora}
        </p>
        <p className="label text-ink">Tab. {roman(sheet.n)}</p>
      </div>

      <div
        ref={mount}
        {...viewportProps}
        onKeyDown={onKeyDown}
        role="group"
        aria-roledescription="zoomable sheet"
        aria-label="The specimen under the hand lens. Drag to bring the lens in and move the sheet; plus, minus and 0 zoom in, out and back."
        data-scene-slot
        data-scene-board={sheet.board}
        className="deep-sheet__mount"
      >
        <div
          ref={contentRef}
          data-scene-poster
          aria-hidden
          className="deep-sheet__plate"
        >
          <LazyPlate board={sheet.board} onReady={onDrawn} />
        </div>
        {motion ? <LazySceneLoader route="project" /> : null}
        <div ref={pinsRef} className="deep-sheet__pins">
          <span ref={markRef} aria-hidden hidden className="leaf-mark">
            <span>
              leg. {initials}, {sheet.year ?? "s.d."}
            </span>
            {mark ? <span>{mark}</span> : null}
          </span>
          {pins.map((pin, i) => (
            <a
              key={pin.id}
              href={`#${pin.id}`}
              className="det-pin"
              data-side={i % 2 ? "right" : "left"}
              style={cssVars({
                "--y": `${14 + (i * 66) / Math.max(pins.length - 1, 1)}%`,
                "--tilt": `${i % 2 ? 2.5 : -2}deg`,
              })}
            >
              <span className="det-pin__no figures">Det. {roman(i + 1)}</span>
              <span className="det-pin__text">{pin.text}</span>
            </a>
          ))}
        </div>
      </div>

      <div className="deep-sheet__tools" data-print="hide">
        <span className="label">
          Hand lens{" "}
          <span ref={readoutRef} className="text-ink figures">
            {"\u00d71.0"}
          </span>
        </span>
        <span className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => zoomBy(1 / 1.5)}
            className="lens-button"
            aria-label="Zoom out"
          >
            &minus;
          </button>
          <button
            type="button"
            onClick={zoomIn}
            className="lens-button"
            aria-label="Zoom in"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => reset()}
            className="lens-button lens-button--wide"
          >
            Whole sheet
          </button>
          {/* Always laid out, so the row never reflows when the scene arrives. */}
          <button
            type="button"
            onClick={sow}
            disabled={!(motion && live)}
            aria-hidden={motion && live ? undefined : true}
            tabIndex={motion && live ? undefined : -1}
            className={cn(
              "lens-button lens-button--wide",
              !(motion && live) && "invisible"
            )}
          >
            Sow again
          </button>
        </span>
      </div>

      <p id={`${id}-desc`} className="sr-only">
        A drawing of a plant grown from the project&rsquo;s data:{" "}
        {epithetMeaning(sheet.epithet)}, {words.word.toLowerCase()} (
        {words.meaning.toLowerCase()}), {seasons(sheet.age)} of growth, and the
        nodes on its stem counted from the {sheet.stack} technologies in its
        stack.
      </p>

      <figcaption className="deep-sheet__foot">
        <div className="grid gap-3">
          <div className="deep-sheet__packet">{packet}</div>
          <div className="deep-sheet__marks">
            <p className="stamp">
              <span>{sheet.accession}</span>
              <span>Herb. {initials}</span>
            </p>
            <Barcode code={sheet.accession} />
          </div>
        </div>
        <div className="deep-sheet__label">
          <p className="label">Herbarium of {collector}</p>
          <p id={`${id}-name`} className="mt-1.5 text-h3 leading-tight">
            <span className="binomial">
              {sheet.genus} {sheet.epithet}
            </span>{" "}
            <span className="block text-sm text-soft">
              {authority(initials)}
            </span>
          </p>
          <dl className="mt-2.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-0.5 text-sm">
            <dt className="label leading-[1.6]">Common name</dt>
            <dd>{sheet.name}</dd>
            <dt className="label leading-[1.6]">Collected</dt>
            <dd className="figures">
              {sheet.year ?? "Undated"}, {seasons(sheet.age)}
            </dd>
            <dt className="label leading-[1.6]">Phenology</dt>
            <dd>
              {words.word}{" "}
              <span className="text-soft">({words.meaning.toLowerCase()})</span>
            </dd>
          </dl>
        </div>
      </figcaption>
    </figure>
  );
}
