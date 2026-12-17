import * as React from "react";
import { OrthographicCamera } from "@react-three/drei";
import { extend, useFrame } from "@react-three/fiber";
import {
  Euler,
  Matrix4,
  OrthographicCamera as OrthographicCameraImpl,
  Quaternion,
  Vector3,
} from "three";
import type { Group, OrthographicCamera as OrthoCamera } from "three";
import { useStore } from "zustand";

import { kick, motionOn } from "@/lib/scene/clock";
import { releaseGpu } from "@/lib/scene/release";
import { viewStore } from "@/lib/scene/views";

import { sharedLinework } from "../linework";

/**
 * Shared pieces of the Drawing Set's tracked views (audit appendix B slice
 * 7): each view draws one `[data-scene-view]` placeholder on the session's
 * fixed canvas, in CSS pixels (1 world unit = 1px of its box), through an
 * orthographic camera like the posters' axonometric.
 */

// R3F's catalogue is opt-in; drei's camera renders an <orthographicCamera>.
extend({ OrthographicCamera: OrthographicCameraImpl });

type Vec3 = [number, number, number];

/** The placeholder `id` names on this page, once it is tracked. */
export function useViewElement(id: string): HTMLElement | null {
  return useStore(
    viewStore,
    (s) => s.views.find((v) => v.id === id)?.el ?? null
  );
}

/**
 * Per-frame state for one view: its placeholder's box and the frame's
 * `dt`, whether motion is on, and a damped `approach` that keeps the
 * session clock awake until everything it moves has settled (the clock
 * sleeps once no view asks for another frame).
 */
export type ViewFrame = {
  el: HTMLElement;
  width: number;
  height: number;
  dt: number;
  motion: boolean;
  approach: (cur: number, target: number, k: number) => number;
};

export function useViewFrame(
  id: string,
  frame: (f: ViewFrame) => void,
  camera: React.RefObject<OrthoCamera | null>,
  view: { az: number; el: number }
) {
  const el = useViewElement(id);
  // One mutable frame per view, reused every frame: no per-frame allocation.
  const state = React.useRef<{ moving: boolean; dt: number } | null>(null);
  const f = React.useRef<ViewFrame | null>(null);
  useFrame((_, delta) => {
    const cam = camera.current;
    if (!el || !cam) return;
    const s = (state.current ??= { moving: false, dt: 0 });
    s.dt = Math.min(delta, 0.1);
    s.moving = false;
    const frameState = (f.current ??= {
      el,
      width: 0,
      height: 0,
      dt: 0,
      motion: false,
      approach: (cur: number, target: number, k: number) => {
        if (Math.abs(target - cur) < 1e-3) return target;
        s.moving = true;
        return cur + (target - cur) * (1 - Math.exp(-k * s.dt));
      },
    });
    frameState.el = el;
    frameState.width = el.clientWidth;
    frameState.height = el.clientHeight;
    frameState.dt = s.dt;
    frameState.motion = motionOn();
    aim(cam, view.az, view.el);
    frame(frameState);
    if (s.moving) kick();
  });
  return el;
}

/** Points an orthographic camera at the origin from `az` (from +z towards +x) and `el` above. */
function aim(cam: OrthoCamera, az: number, el: number) {
  const d = 1000;
  cam.position.set(
    d * Math.cos(el) * Math.sin(az),
    d * Math.sin(el),
    d * Math.cos(el) * Math.cos(az)
  );
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
}

/** The view's own camera: orthographic in the placeholder's CSS pixels. */
export function ViewCamera({
  ref,
}: {
  ref: React.RefObject<OrthoCamera | null>;
}) {
  return (
    <OrthographicCamera ref={ref} makeDefault near={1} far={3000} zoom={1} />
  );
}

const q = new Quaternion();
const e = new Euler();
const p3 = new Vector3();
const s3 = new Vector3();

/** A world matrix from a position, Euler rotation and scale, optionally under `parent`. */
export function compose(
  out: Matrix4,
  pos: Vec3,
  rot: Vec3 = [0, 0, 0],
  scale: Vec3 = [1, 1, 1],
  parent?: Matrix4
) {
  out.compose(p3.set(...pos), q.setFromEuler(e.set(...rot)), s3.set(...scale));
  if (parent) out.premultiply(parent);
  return out;
}

/** The element's box relative to `el`'s top-left, in CSS px. */
export function offsetIn(el: HTMLElement, child: Element) {
  const a = el.getBoundingClientRect();
  const b = child.getBoundingClientRect();
  return {
    x: b.left - a.left,
    y: b.top - a.top,
    width: b.width,
    height: b.height,
  };
}

/**
 * `measure(el)`, cached until `el` or its parent resizes: DOM layout a view
 * reads relative to its own box, which scrolling does not change.
 */
export function measured<T>(measure: (el: HTMLElement) => T) {
  let cache: { value: T } | null = null;
  return {
    read(el: HTMLElement): T {
      cache ??= { value: measure(el) };
      return cache.value;
    },
    watch(el: HTMLElement): () => void {
      cache = null;
      const reset = new ResizeObserver(() => {
        cache = null;
        kick();
      });
      reset.observe(el);
      if (el.parentElement) reset.observe(el.parentElement);
      return () => reset.disconnect();
    },
  };
}

/**
 * One view's scene, made once per placeholder: its linework, where its
 * camera looks from, the per-frame pose, and any DOM input it binds on the
 * placeholder (or around it) while tracked.
 */
export type ViewModel = {
  group: Group;
  aim: { az: number; el: number };
  frame: (f: ViewFrame) => void;
  bind?: (el: HTMLElement) => () => void;
};

/** Draws a {@link ViewModel} into the `[data-scene-view="<id>"]` placeholder. */
export function TrackedView({
  id,
  create,
}: {
  id: string;
  create: () => ViewModel;
}) {
  const camera = React.useRef<OrthoCamera>(null);
  const [view] = React.useState(create);
  const el = useViewFrame(id, view.frame, camera, view.aim);
  React.useEffect(
    () => (el && view.bind ? view.bind(el) : undefined),
    [el, view]
  );
  // Unmounted, the view's own GPU copies go; the shared materials stay.
  React.useEffect(() => () => releaseGpu(view.group, sharedLinework), [view]);
  return (
    <>
      <ViewCamera ref={camera} />
      <primitive object={view.group} />
    </>
  );
}
