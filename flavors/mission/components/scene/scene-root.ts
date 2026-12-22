import { WebGLRenderer } from "three";

import { kick, motionOn, startClock } from "@/lib/scene/clock";
import { attachScene } from "@/lib/scene/dom";
import { sceneInspect } from "@/lib/scene/inspect";
import { input, sceneStore } from "@/lib/scene/store";

import { createWorld } from "./world";

type LiveTier = 1 | 2;

const DPR: Record<LiveTier, number> = { 1: 1, 2: 1.5 };

/** Turning and zooming the globe (`lib/scene/inspect.ts`), all the way round. */
const turn = sceneInspect({
  pitch: [-1.3, 1.3],
  zoom: [0.8, 1.8],
  reducedMotion: () => !motionOn(),
  onWake: () => kick(),
});

type Session = {
  canvas: HTMLCanvasElement;
  renderer: WebGLRenderer;
  world: ReturnType<typeof createWorld>;
};

let session: Session | null = null;
let size = { width: 1, height: 1 };

const fail = () => sceneStore.setState({ tier: 0, maxTier: 0 });

/** One canvas and one renderer for the whole visit; each slot borrows it. */
function ensureSession(tier: LiveTier): Session {
  if (session) return session;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.display = "block";
  canvas.addEventListener("webglcontextlost", fail);
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: tier === 2,
    powerPreference: "default",
  });
  renderer.setClearColor(0x000000, 0);
  const world = createWorld(renderer, turn);
  startClock((time) => world.frame(size.width, size.height, time), {
    sleep: true,
  });
  session = { canvas, renderer, world };
  return session;
}

/**
 * Pointer over the globe into `input.px/py`. A drag turns the globe through
 * the inspect, which also keeps the page's vertical touch scroll.
 */
function bindInput(host: HTMLElement) {
  session?.world.setHost(host);
  let downX = 0;
  let downY = 0;
  const at = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    input.px = ((e.clientX - r.left) / r.width) * 2 - 1;
    input.py = -(((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const move = (e: PointerEvent) => {
    at(e);
    input.inside = e.pointerType !== "touch";
    // Picking a satellite needs a frame; the clock sleeps again once still.
    if (input.inside) kick();
  };
  const leave = () => {
    input.inside = false;
    kick();
  };
  const down = (e: PointerEvent) => {
    downX = e.clientX;
    downY = e.clientY;
    // A tap picks too: a finger has no hover.
    if (e.pointerType === "touch") {
      at(e);
      input.inside = true;
      kick();
    }
  };
  // A click (never the end of a drag) on a satellite opens its mission.
  const click = (e: MouseEvent) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
    const sat = session?.world.picked();
    const go = sceneStore.getState().navigate;
    if (sat?.href && go) go(sat.href);
  };
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerleave", leave);
  host.addEventListener("pointerdown", down);
  host.addEventListener("click", click);
  const offTurn = turn.bindInput(host);
  return () => {
    offTurn();
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("pointerdown", down);
    host.removeEventListener("click", click);
    leave();
    session?.world.setHost(null);
  };
}

/** Lends the session canvas to `host`; see `attachScene`. */
export function mountScene(
  host: HTMLElement,
  tier: LiveTier,
  onReady: () => void
): () => void {
  let current: Session;
  try {
    current = ensureSession(tier);
  } catch {
    fail();
    return () => {};
  }
  const { canvas, renderer } = current;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, DPR[tier]));
  return attachScene(host, canvas, {
    setSize: (width, height) => {
      size = { width, height };
      renderer.setSize(width, height);
    },
    bindInput,
    onReady,
  });
}

export { enableTilt } from "@/lib/scene/dom";
