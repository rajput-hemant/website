import {
  guardSurface,
  releaseLost,
  watchPress,
} from "@/flavors/nephele/components/site/press";
import {
  curlInto,
  easeLift,
  LIES_FLAT,
  makeCurl,
  RESTING,
} from "@/flavors/nephele/lib/tissue";

/** How long the button's lift or lowering takes, ms. */
const TURN_MS = 760;

/**
 * The eye's distance from the plate, px, looking from over the spine: the
 * roll and the paper lying back on it stand a little larger than the plate.
 */
const EYE = 2200;

/** How far the curl may stand past the plate's top and foot, px. */
const BLEED = 14;

const round = (v: number) => Math.round(v * 10) / 10;

/** A highlight line across the roll: `peak` % of light at `at`, `width` wide (0..1 of the wash). */
const glintAt = (t: number, at: number, width: number, peak: number) =>
  peak * Math.exp(-(((t - at) / width) ** 2));

/**
 * Binds the tissue guard over a plate: the button beside the plate lifts
 * it off and lays it back, and on a pointer the sheet itself can be drawn
 * toward the spine by its free edge (a tap lifts it too). The lifted
 * paper is drawn as one continuous sheet rolling over toward the spine
 * (`lib/tissue.ts`): the part still on the plate is the whole sheet cut
 * back to the fold line, the curl one SVG surface beside it, so there is
 * no seam anywhere. The pointer is taken by the sheet's flat hit surface,
 * never by the paper, so the sheet answers the same after any number of
 * lifts. A press ends however it ends: let go anywhere (heard on the
 * window), cancelled, or lost (a move with no button down). A finger
 * moving mostly up or down is left to scroll the page. Raised, the tissue
 * lets the pointer through to the sky beneath, where it is the wind. With
 * motion off the sheet goes straight to where it is sent. Returns the
 * clean-up.
 */
export function bindTissue(tissue: HTMLElement): () => void {
  const hit = tissue.querySelector<HTMLElement>("[data-tissue-hit]");
  const svg = tissue.querySelector<SVGSVGElement>("[data-curl]");
  const front = tissue.querySelector<SVGPathElement>("[data-curl-front]");
  const back = tissue.querySelector<SVGPathElement>("[data-curl-back]");
  const shadow = tissue.querySelector<SVGRectElement>("[data-curl-shadow]");
  const flip = tissue.querySelector<SVGRectElement>("[data-curl-flip]");
  const ink = tissue.querySelector<SVGGElement>("[data-curl-key]");
  const wash = (name: string) =>
    tissue.querySelector<SVGLinearGradientElement>(
      `[data-curl-wash="${name}"]`
    );
  const frontWash = wash("front");
  const backWash = wash("back");
  const shadowWash = wash("shadow");
  const verso = tissue.closest(".nf-verso");
  const button = verso?.querySelector<HTMLButtonElement>(
    "[data-tissue-toggle]"
  );
  if (
    !hit ||
    !svg ||
    !front ||
    !back ||
    !shadow ||
    !flip ||
    !ink ||
    !frontWash ||
    !backWash ||
    !shadowWash
  )
    return () => {};
  const frontStops = [...frontWash.querySelectorAll("stop")];
  const backStops = [...backWash.querySelectorAll("stop")];
  const shadowStops = [...shadowWash.querySelectorAll("stop")];

  let lift = RESTING;
  let frame = 0;
  const curl = makeCurl();

  /** Lays a wash's stops along `points`, from `[x1, x2]`, each toned by `tone`. */
  const lay = (
    grad: SVGLinearGradientElement,
    stops: SVGStopElement[],
    xs: Float64Array,
    n: number,
    tone: (i: number, of: number) => [number, number, number]
  ) => {
    const x1 = xs[0] ?? 0;
    const x2 = xs[n - 1] ?? 0;
    grad.setAttribute("x1", String(round(x1)));
    grad.setAttribute("x2", String(round(x2 === x1 ? x1 - 1 : x2)));
    const span = x2 - x1 || -1;
    for (let k = 0; k < stops.length; k++) {
      const stop = stops[k];
      if (!stop) continue;
      // The stop nearest its share of the points, placed where it lies.
      const i = Math.round((k / (stops.length - 1)) * (n - 1));
      const at = Math.max(0, Math.min(1, ((xs[i] ?? x1) - x1) / span));
      const [alpha, shade, glint] = tone(i, n);
      stop.setAttribute("offset", at.toFixed(3));
      stop.setAttribute("stop-opacity", alpha.toFixed(2));
      stop.style.setProperty("--shade", `${Math.round(shade)}%`);
      stop.style.setProperty("--glint", `${Math.round(glint)}%`);
    }
  };

  // Screen positions of the drawn points, reused every frame.
  const fx = new Float64Array(curl.front.length / 2);
  const bx = new Float64Array(curl.back.length / 2);

  const clear = () => {
    front.setAttribute("d", "");
    back.setAttribute("d", "");
    shadow.setAttribute("width", "0");
    flip.setAttribute("width", "0");
  };

  const draw = () => {
    const w = tissue.clientWidth;
    const h = tissue.clientHeight;
    if (!w || !h) return;
    const mid = h / 2;
    const scale = (z: number) => EYE / Math.max(EYE * 0.3, EYE - z * w);
    const sx = (p: number, z: number) => w - w * p * scale(z);
    // A band of paper from `pts` (p, z pairs): its top edge out, its foot back.
    const band = (pts: Float64Array, n: number, xs: Float64Array) => {
      if (n < 2) return "";
      let top = "";
      let foot = "";
      for (let i = 0; i < n; i++) {
        const p = pts[i * 2] ?? 0;
        const z = pts[i * 2 + 1] ?? 0;
        const k = scale(z);
        const x = sx(p, z);
        xs[i] = x;
        const yt = Math.max(-BLEED, mid - mid * k);
        const yb = Math.min(h + BLEED, mid + mid * k);
        top += `${i ? "L" : "M"}${round(x)} ${round(yt)}`;
        foot = `L${round(x)} ${round(yb)}` + foot;
      }
      return `${top}${foot}Z`;
    };
    // The fold line falls on a whole pixel, for the cut sheet and the curl
    // alike, so the two meet without a hairline.
    const foldX = Math.round(w * (1 - curl.fold));
    tissue.style.setProperty("--fold-x", `${foldX}px`);
    if (curl.frontN > 0) curl.front[0] = 1 - foldX / w;
    front.setAttribute("d", band(curl.front, curl.frontN, fx));
    back.setAttribute("d", band(curl.back, curl.backN, bx));
    const r = curl.radius;
    // The roll's near face, shaded as a cylinder lit from the front: pale
    // where it leaves the plate, a bright highlight line a third of the
    // way round, then darkening steeply as it turns away toward the crest.
    lay(frontWash, frontStops, fx, curl.frontN, (i, n) => {
      const t = n > 1 ? i / (n - 1) : 0;
      return [0.82 + 0.14 * t, 4 + 58 * t ** 1.8, glintAt(t, 0.34, 0.09, 70)];
    });
    // Over the crest, the paper's other face, the roll as the eye sees
    // it: dark at the crest, where it turns edge-on, lightening as it comes
    // round to face the eye, a highlight line along the roll's top, then
    // lying back flat.
    lay(backWash, backStops, bx, curl.backN, (i, n) => {
      const roll = Math.min(1, i / Math.max(1, n - 2));
      return [0.92, 2 + 70 * (1 - roll) ** 1.6, glintAt(roll, 0.72, 0.16, 85)];
    });
    // The roll's shadow on the plate, beyond the crest toward the free edge.
    const crestX = sx(curl.crest, r);
    const reach = Math.max(8, w * r * 1.4);
    const strength = Math.min(
      1,
      curl.frontN ? (curl.crest - curl.fold) / r : 0
    );
    shadow.setAttribute("x", String(round(crestX - reach)));
    shadow.setAttribute("y", "0");
    shadow.setAttribute("width", String(round(reach)));
    shadow.setAttribute("height", String(h));
    shadowWash.setAttribute("x1", String(round(crestX)));
    shadowWash.setAttribute("x2", String(round(crestX - reach)));
    // Dark at the roll's foot and falling off softly away from it.
    shadowStops[0]?.setAttribute("stop-opacity", (0.5 * strength).toFixed(3));
    shadowStops[1]?.setAttribute("stop-opacity", (0.2 * strength).toFixed(3));
    // The key, seen mirrored through the paper lying back on itself.
    if (curl.flipTo < curl.fold) {
      const k = scale(2 * r);
      const e = w - k * w * (2 * curl.fold + Math.PI * r - 1);
      ink.setAttribute(
        "transform",
        `matrix(${(-k).toFixed(4)} 0 0 ${k.toFixed(4)} ${round(e)} ${round(mid * (1 - k))})`
      );
      const x0 = sx(curl.fold, 2 * r);
      const x1 = sx(curl.flipTo, 2 * r);
      flip.setAttribute("x", String(round(x0)));
      flip.setAttribute("y", String(round(mid - mid * k)));
      flip.setAttribute("width", String(round(Math.max(0, x1 - x0))));
      flip.setAttribute("height", String(round(h * k)));
    } else flip.setAttribute("width", "0");
  };

  const apply = (next: number) => {
    lift = Math.max(0, Math.min(1, next));
    const flat = lift < LIES_FLAT;
    tissue.toggleAttribute("data-flat", flat);
    if (flat) clear();
    else {
      curlInto(lift, curl);
      draw();
    }
    // Wholly lifted, the roll has left the plate past the spine: nothing
    // of it is drawn, not even a hairline standing proud at the spine.
    tissue.toggleAttribute("data-away", lift > 0.999);
    const raised = lift > 0.5;
    tissue.toggleAttribute("data-lifted", raised);
    button?.setAttribute("aria-pressed", raised ? "true" : "false");
  };

  const animate = (to: number) => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (document.documentElement.dataset.motion !== "on") {
      apply(to);
      return;
    }
    const from = lift;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / TURN_MS);
      apply(easeLift(from, to, t));
      frame = t < 1 ? requestAnimationFrame(step) : 0;
    };
    frame = requestAnimationFrame(step);
  };

  const toggle = () => animate(lift > 0.5 ? RESTING : 1);

  let press: {
    id: number;
    x: number;
    y: number;
    from: number;
    dragging: boolean;
    touch: boolean;
  } | null = null;
  let unwatch = () => {};

  // Ends the press, however it ended: let go (`landed` says whether it was
  // let go on the sheet), cancelled, or lost (no button down any more).
  const finish = (how: "up" | "cancel", id: number, landed: boolean) => {
    if (!press) return;
    const dragged = press.dragging;
    press = null;
    unwatch();
    unwatch = () => {};
    if (hit.hasPointerCapture(id)) hit.releasePointerCapture(id);
    if (dragged) animate(how === "up" && lift > 0.4 ? 1 : RESTING);
    // A tap lifts the sheet only if it was let go on the sheet.
    else if (how === "up" && landed) toggle();
  };

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || lift > 0.5) return;
    unwatch();
    press = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      from: lift,
      dragging: false,
      touch: e.pointerType === "touch",
    };
    const id = e.pointerId;
    unwatch = watchPress(
      id,
      (up) => {
        const at = up.target;
        finish("up", id, at instanceof Node && hit.contains(at));
      },
      () => finish("cancel", id, false)
    );
  };
  const move = (e: PointerEvent) => {
    if (!press || e.pointerId !== press.id) return;
    // Let go where no release reached us: settle as a release off the sheet.
    if (!press.touch && releaseLost(e)) {
      finish("up", e.pointerId, false);
      return;
    }
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    if (!press.dragging) {
      const threshold = press.touch ? 10 : 4;
      if (Math.hypot(dx, dy) < threshold) return;
      if (press.touch && Math.abs(dy) > Math.abs(dx)) {
        finish("cancel", e.pointerId, false);
        return;
      }
      press.dragging = true;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      hit.setPointerCapture(e.pointerId);
    }
    const width = hit.getBoundingClientRect().width || 1;
    apply(press.from + dx / (width * 0.85));
  };

  const unguard = guardSurface(hit);
  hit.addEventListener("pointerdown", down);
  hit.addEventListener("pointermove", move);
  button?.addEventListener("click", toggle);

  return () => {
    if (frame) cancelAnimationFrame(frame);
    hit.removeEventListener("pointerdown", down);
    hit.removeEventListener("pointermove", move);
    unwatch();
    unguard();
    button?.removeEventListener("click", toggle);
  };
}
