import * as React from "react";
import { createPrint } from "@/flavors/press/components/scene/print";
import {
  asSceneRoute,
  posesFor,
  pressShown,
  printFor,
  samePrint,
  type PrintContent,
} from "@/flavors/press/lib/scene/poses";
import {
  POSTER_H,
  POSTER_W,
  PRESS,
} from "@/flavors/press/lib/scene/poster-projection";
import { springStep } from "@/flavors/press/lib/scene/spring";
import { ITEM, VIEW_EVENT } from "@/flavors/press/lib/scene/views";
import { paperFlex, pressVoices } from "@/flavors/press/lib/sound/voices";
import { useFrame } from "@react-three/fiber";
import {
  BackSide,
  BoxGeometry,
  BufferAttribute,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Vector3,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { clamp, dampKey } from "@/lib/scene/math";
import { createCssPoint, projectToCss } from "@/lib/scene/project-point";
import { releaseGpu } from "@/lib/scene/release";
import { useSceneSlot } from "@/lib/scene/session";
import { input, sceneStore, type SceneState } from "@/lib/scene/store";
import {
  createGrainPool,
  isSoundOn,
  startLoop,
  type LoopHandle,
} from "@/lib/sound";
import { useSiteIdentity } from "@/components/semantic/identity/site-identity";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

/** Sheet width and depth, drum radius, mesh segments. */
const { W, D, R } = PRESS;
const SEG = 32;
/** How far back into the nip a new sheet starts when the route changes. */
const FEED = 1.7;
const FOV = PRESS.FOV;
/** The poster's drawing aspect; slots narrower than this pull the camera back. */
const FIT_ASPECT = POSTER_W / POSTER_H;
/** The camera the poster is projected through too (lib/scene/poster-projection.ts). */
const AIM = new Vector3(...PRESS.AIM);
const VIEW = new Vector3(...PRESS.VIEW).normalize();
/** Peel past this and let go: the page turns to the next sheet. */
const TURN = 0.92;
/** The sheet-in view transition's delay (styles.css `.page-in`), in seconds. */
const SHEET_IN_DELAY = 0.06;
/** Drag speed, in CSS px per second, that flexes the paper at full level. */
const FLEX_SPEED = 900;
/** How far a fully read page feeds its sheet out of the nip. */
const READ_OUT = 0.5;

/** The press's damped values, in the order they are stepped. */
const KEYS = ["feed", "peel", "yaw", "pitch", "mis"] satisfies Key[];
type Key = "feed" | "peel" | "yaw" | "pitch" | "mis";

export function createWorld(initials: string) {
  const poses = posesFor(initials);
  const root = new Group();
  root.add(new HemisphereLight(0xffffff, 0x9aa0a8, 1.9));
  const sun = new DirectionalLight(0xffffff, 1.4);
  sun.position.set(-2.5, 5, 3.5);
  root.add(sun);

  const rig = new Group();
  root.add(rig);

  const mat = (roughness = 0.6) => new MeshStandardMaterial({ roughness });
  // The drums carry a wet ink film: smoother than the paper, so the key
  // light lays a highlight band along each one. No environment map: its
  // prefilter cost a long task on software GL for a highlight the key gives.
  const film = () =>
    new MeshStandardMaterial({
      roughness: 0.3,
    });
  const ink1 = film();
  const ink2 = film();
  const shade = mat(0.95);
  const key = new MeshStandardMaterial({
    roughness: 0.32,
    metalness: 0.25,
  });

  const drum = (ink: MeshStandardMaterial, y: number) => {
    const group = new Group();
    group.position.y = y;
    const body = new Mesh(
      new CylinderGeometry(R, R, 3.4, 64).rotateZ(Math.PI / 2),
      [ink, shade, shade]
    );
    const seam = new Mesh(new BoxGeometry(3.41, 0.035, 0.07), key);
    seam.position.y = R;
    const axle = new Mesh(
      new CylinderGeometry(0.07, 0.07, 3.9, 20).rotateZ(Math.PI / 2),
      key
    );
    group.add(body, seam, axle);
    // Bearer rings at both ends: the steel the drums ride on.
    for (const x of [-1.66, 1.66]) {
      const bearer = new Mesh(bearerGeo, key);
      bearer.position.x = x;
      group.add(bearer);
    }
    rig.add(group);
    return group;
  };
  const bearerGeo = new CylinderGeometry(
    R + 0.025,
    R + 0.025,
    0.07,
    48
  ).rotateZ(Math.PI / 2);
  const d1 = drum(ink1, R + 0.005);
  const d2 = drum(ink2, -R - 0.005);

  // The side frames that hold both drums, with a cap over the axles.
  const frameGeo = new BoxGeometry(0.09, 4 * R + 0.42, 0.62);
  for (const x of [-PRESS.FRAME_X, PRESS.FRAME_X]) {
    const side = new Mesh(frameGeo, shade);
    side.position.set(x, 0, 0);
    rig.add(side);
  }

  // A soft contact shade under the press, baked once: no shadow maps.
  const ground = new Mesh(
    new PlaneGeometry(5.2, 4.4).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({
      map: contactShade(),
      color: 0x0b1020,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  ground.position.set(0, -2 * R - 0.24, 0.9);
  ground.renderOrder = -1;
  rig.add(ground);

  // The next sheet waits on the feed board behind the drums.
  const board = new Mesh(
    new PlaneGeometry(W, PRESS.BOARD_DEPTH).translate(
      0,
      PRESS.BOARD_DEPTH / 2,
      0
    ),
    new MeshStandardMaterial({ roughness: 0.95, side: DoubleSide })
  );
  board.rotation.x = PRESS.BOARD_TILT;
  // The board's lip, which squares the waiting sheet.
  const lip = new Mesh(
    new BoxGeometry(W + 0.12, 0.05, 0.05).translate(0, 1.72, 0),
    key
  );
  board.add(lip);
  rig.add(board);

  const print = createPrint();
  const clip0 = new Plane(new Vector3(0, 0, 1), 0);
  const clip = clip0.clone();
  const geo = new PlaneGeometry(W, D, SEG, SEG)
    .rotateX(-Math.PI / 2)
    .translate(0, 0, D / 2);
  // One position buffer, owned here, so the bend writes into it directly.
  const pos = Float32Array.from(geo.getAttribute("position").array);
  const flat = pos.slice();
  const position = new BufferAttribute(pos, 3);
  geo.setAttribute("position", position);
  const front = new Mesh(
    geo,
    new MeshStandardMaterial({
      map: print.texture,
      roughness: 0.92,
      clippingPlanes: [clip],
    })
  );
  front.material.onBeforeCompile = print.compile;
  const back = new Mesh(
    geo,
    new MeshStandardMaterial({
      roughness: 0.95,
      side: BackSide,
      clippingPlanes: [clip],
    })
  );
  const sheet = new Group();
  sheet.position.y = 0.004;
  sheet.add(front, back);
  rig.add(sheet);

  // Curls the far corner back along the diagonal: `p` 0 lies flat, 1 is peeled.
  const cx = W / 2;
  const cz = D;
  const nl = Math.hypot(W, D);
  const nx = -W / nl;
  const nz = -D / nl;
  function bend(p: number) {
    const reach = 0.06 + p * 1.15;
    const r = 0.16 + p * 0.14;
    for (let i = 0; i < pos.length; i += 3) {
      const x = flat[i] ?? 0;
      const z = flat[i + 2] ?? 0;
      const q = reach - ((x - cx) * nx + (z - cz) * nz);
      let k = 0;
      let h = 0;
      if (q > 0) {
        const th = q / r;
        const along = th < Math.PI ? r * Math.sin(th) : -(q - Math.PI * r);
        h = th < Math.PI ? r * (1 - Math.cos(th)) : 2 * r;
        k = q - along;
      }
      pos[i] = x + nx * k;
      pos[i + 1] = h;
      pos[i + 2] = z + nz * k;
    }
    position.needsUpdate = true;
    geo.computeVertexNormals();
  }

  let pose = poses[asSceneRoute(sceneStore.getState().route)];
  const printOf = () => {
    const { hovered, items } = sceneStore.getState();
    return printFor(pose, hovered, items);
  };
  let content = printOf();
  // The furthest the visitor has read this page's section, 0..1.
  let read = 0;
  const S: Record<Key, number> = {
    feed: motionOn() ? -FEED : 0,
    peel: pose.peel,
    yaw: pose.yaw,
    pitch: 0,
    mis: 1,
  };
  // Each frame's targets, reused.
  const T: Record<Key, number> = { feed: 0, peel: 0, yaw: 0, pitch: 0, mis: 1 };
  let drawnPeel = -1;
  let printed: PrintContent | null = null;
  // The peel's speed, per second: carried from the drag into the release.
  let peelV = 0;
  let armed = false;
  // The sheet feed has its own budget, so the link's platen kiss a few ms
  // earlier never makes the click limiter drop it.
  const feeds = createGrainPool({ maxPerSecond: 2, minGap: 0.25 });
  let flex: LoopHandle | null = null;
  let lastPull = 0;

  const colours = () => {
    ink1.color.set(tokenColor("--color-pink", "#ff48b0"));
    ink2.color.set(tokenColor("--color-blue", "#3255a4"));
    key.color.set(tokenColor("--color-ink", "#2a4690"));
    const paper = tokenColor("--color-shade", "#d6d9d3");
    shade.color.set(paper);
    back.material.color.set(paper);
    board.material.color.set(paper);
    print.colours();
    kick();
  };
  colours();

  void document.fonts?.ready
    .then(() => {
      printed = null;
      kick();
    })
    .catch(() => {});

  /** Whether this route draws the press at all (`pressShown`). */
  let shown = pressShown(asSceneRoute(sceneStore.getState().route));
  root.visible = shown;

  /** What the press last heard from the store, so a remount can catch up. */
  let heard = sceneStore.getState();
  const hear = (state: SceneState, prev: SceneState) => {
    heard = state;
    if (state.route !== prev.route) {
      const route = asSceneRoute(state.route);
      pose = poses[route];
      shown = pressShown(route);
      root.visible = shown;
      // A new page feeds a new sheet out of the nip, a link or a peel turn
      // alike. The sound lands with the sheet-in view transition. An inner
      // sheet draws no press, so it feeds nothing and stays silent.
      if (shown && motionOn()) S.feed = -FEED;
      if (shown && isSoundOn()) {
        feeds.play(pressVoices.feed, {
          delay: motionOn() ? SHEET_IN_DELAY : 0,
        });
      }
      read = 0;
    } else if (
      pose.reads &&
      state.progress !== prev.progress &&
      state.progress > read
    ) {
      // Only a change counts: until this page reports its own progress the
      // store still holds the last page's.
      read = state.progress;
    }
    // Read with the press out of view, the sheet is already out when it
    // comes back: nothing animates under the scroll back up.
    if (pose.reads && !state.visible && state.route === prev.route) {
      S.feed = read * READ_OUT;
    }
    if (
      state.route !== prev.route ||
      state.hovered !== prev.hovered ||
      state.items !== prev.items
    ) {
      content = printOf();
    }
    kick();
  };

  // A spoiled ball in the 404's bin: the press prints the next sheet.
  const refeed = () => {
    if (motionOn()) S.feed = -FEED;
    if (isSoundOn()) feeds.play(pressVoices.feed);
    kick();
  };

  /**
   * Theme, store and the 404's refeed, bound while the press is mounted.
   * Attaching again (a remount) first hears whatever the store said
   * meanwhile; detaching also frees the GPU copies, which three.js uploads
   * again if the press is drawn after a later attach.
   */
  function attach() {
    colours();
    const now = sceneStore.getState();
    if (now !== heard) hear(now, heard);
    const offTheme = watchTheme(colours);
    const offStore = sceneStore.subscribe(hear);
    addEventListener(VIEW_EVENT.feed, refeed);
    kick();
    return () => {
      flex?.stop(0);
      flex = null;
      removeEventListener(VIEW_EVENT.feed, refeed);
      offStore();
      offTheme();
      releaseGpu(root);
    };
  }

  function frame(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    delta: number
  ) {
    // An inner sheet: nothing of the press to step or draw.
    if (!shown) {
      armed = false;
      settle(false);
      return;
    }
    const live = motionOn();
    const dt = Math.min(delta, 1 / 20);
    const hoveredId = sceneStore.getState().hovered;
    const hovered = hoveredId !== null;
    // Over the resume's print button the corner lies flat: the final print.
    const rest = hoveredId === ITEM.print ? 0 : pose.peel;
    const peelTarget = input.dragging
      ? clamp(pose.peel + Math.hypot(input.dragX, input.dragY) / 220, 0, 1)
      : rest;
    if (input.dragging && live) armed = peelTarget >= TURN;
    else if (armed) {
      armed = false;
      sceneStore.getState().navigate?.(pose.next);
    }
    // Paper flex follows drag speed while a mouse or pen peel is drawn:
    // never under reduced motion (no peel), on touch or in a hidden tab.
    const pull = Math.hypot(input.dragX, input.dragY);
    if (
      live &&
      input.dragging &&
      input.inside &&
      isSoundOn() &&
      !document.hidden
    ) {
      flex ??= startLoop(paperFlex);
      const speed = Math.abs(pull - lastPull) / Math.max(dt, 1e-3);
      const level = clamp(speed / FLEX_SPEED, 0, 1);
      flex.setLevel(level);
      flex.setRate(0.9 + 0.2 * level);
    } else if (flex) {
      flex.stop();
      flex = null;
    }
    lastPull = pull;
    const lean = live && input.inside && !input.dragging;
    // Written in place: no object or array a frame.
    T.feed = pose.reads ? read * READ_OUT : 0;
    T.peel = live ? peelTarget : pose.peel;
    T.yaw = pose.yaw + (lean ? input.px * 0.14 : 0) + (live ? input.tiltX : 0);
    T.pitch = (lean ? -input.py * 0.05 : 0) + (live ? input.tiltY * 0.2 : 0);
    T.mis = hovered ? 0 : 1;

    let busy = false;
    for (const k of KEYS) {
      const target = T[k];
      if (!live) {
        S[k] = target;
      } else if (k === "peel" && !input.dragging) {
        // Let go, the corner springs back with the momentum of the release.
        const next = springStep(S.peel, peelV, target, dt);
        S.peel = next ? next[0] : target;
        peelV = next ? next[1] : 0;
        busy = next !== null || busy;
      } else {
        const before = S[k];
        busy =
          dampKey(S, k, target, k === "feed" ? 0.07 : 0.14, dt, 5e-4) || busy;
        if (k === "peel") peelV = (S.peel - before) / Math.max(dt, 1e-3);
      }
    }
    if (!live) peelV = 0;

    rig.rotation.set(S.pitch, S.yaw, 0);
    sheet.position.z = S.feed;
    d1.rotation.x = -S.feed / R;
    d2.rotation.x = S.feed / R;
    if (S.peel !== drawnPeel) {
      bend(clamp(S.peel, 0, 1));
      drawnPeel = S.peel;
    }
    if (!printed || !samePrint(printed, content)) {
      print.draw(content);
      printed = content;
    }
    print.register(pose, S.mis);
    rig.updateMatrixWorld();
    clip.copy(clip0).applyMatrix4(rig.matrixWorld);

    const aspect = width / Math.max(1, height);
    camera.fov = FOV;
    camera.aspect = aspect;
    const distance = PRESS.DISTANCE * Math.max(1, FIT_ASPECT / aspect);
    camera.position.copy(AIM).addScaledVector(VIEW, distance);
    camera.lookAt(AIM);
    camera.updateProjectionMatrix();

    settle(busy);
  }

  // DOM callouts tied to the press (scene-slot.tsx, `[data-callout]`): the
  // drums' faces and a point on the printed sheet, projected each frame
  // the press draws, with a leader out to the label column the poster uses.
  const anchorP1 = new Vector3(1.2, R + 0.12, R * 0.92);
  const anchorP2 = new Vector3(1.35, -R + 0.12, R * 0.92);
  const anchor = new Vector3();
  const point = createCssPoint();
  let calloutHost: HTMLElement | null = null;
  let callouts: HTMLElement[] = [];

  function placeCallouts(camera: PerspectiveCamera, host: HTMLElement) {
    if (host !== calloutHost) {
      calloutHost = host;
      callouts = [
        ...(host
          .closest("figure")
          ?.querySelectorAll<HTMLElement>("[data-callout]") ?? []),
      ];
    }
    if (callouts.length === 0) return;
    const width = host.clientWidth;
    const height = host.clientHeight;
    // The poster sets its labels at x 444 of 560.
    const column = width * (444 / 560);
    camera.updateMatrixWorld();
    for (const el of callouts) {
      const which = el.dataset.callout;
      if (which === "p1") anchor.copy(anchorP1);
      else if (which === "p2") anchor.copy(anchorP2);
      else anchor.set(W * 0.22, 0.004, S.feed + D * 0.62);
      anchor.applyMatrix4(rig.matrixWorld);
      projectToCss(anchor, camera, width, height, point);
      const reach = column - point.x;
      if (!point.visible || reach < 8) {
        el.style.visibility = "hidden";
        continue;
      }
      el.style.visibility = "";
      el.style.transform = `translate3d(${point.x}px, ${point.y}px, 0)`;
      el.style.setProperty("--reach", `${reach}px`);
    }
  }

  return { root, frame, attach, placeCallouts };
}

/** A radial shade, dark at the centre, for the contact shadow plane. */
function contactShade() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d");
  if (g) {
    const r = g.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    r.addColorStop(0, "rgba(255,255,255,0.7)");
    r.addColorStop(0.55, "rgba(255,255,255,0.28)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, size, size);
  }
  return new CanvasTexture(canvas);
}

/** The press: two ink drums, the sheet they print, and the next one waiting. */
export function World() {
  const { initials } = useSiteIdentity();
  const [w] = React.useState(() => createWorld(initials));
  const slot = useSceneSlot();
  React.useEffect(() => w.attach(), [w]);

  useFrame((state, delta) => {
    if (state.camera instanceof PerspectiveCamera) {
      w.frame(state.camera, state.size.width, state.size.height, delta);
      const host = slot?.current;
      if (host) w.placeCallouts(state.camera, host);
    }
  });
  return (
    <>
      <primitive object={w.root} />
      <SceneMonitor />
    </>
  );
}
