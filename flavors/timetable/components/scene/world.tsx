import * as React from "react";
import {
  ASK_SENT_BOARD,
  composeBoard,
  composeMini,
  glyphOf,
  toDrum,
} from "@/flavors/timetable/lib/board";
import {
  asSceneRoute,
  HOUSING,
  indicatorShown,
  MINI_H,
  poses,
  type SceneRoute,
} from "@/flavors/timetable/lib/scene/poses";
import {
  distanceFor,
  FOV,
  framing,
  PIVOT_Y,
  RAIL,
  RAIL_LENGTH,
  ROD,
} from "@/flavors/timetable/lib/scene/projection";
import {
  BEZEL,
  bezelQuads,
  bottomOf,
  faceQuad,
  PLATE,
  plateRunX,
  RIM,
  stripeQuad,
  trayQuads,
  Z,
  type Quad,
} from "@/flavors/timetable/lib/scene/sign";
import { springStep, type Spring } from "@/flavors/timetable/lib/scene/spring";
import { flutter } from "@/flavors/timetable/lib/sound/flutter";
import { useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { kick, motionOn, settle, tween } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { clamp } from "@/lib/scene/math";
import { releaseGpu } from "@/lib/scene/release";
import {
  input,
  onSceneEvent,
  sceneStore,
  type SceneItem,
} from "@/lib/scene/store";
import { useSiteIdentity } from "@/components/semantic/identity/site-identity";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

import { createExtras } from "./extras";
import { createModules, sharedAtlas, turnModules } from "./flaps";
import {
  glyphGeometry,
  inkMaterial,
  sharedGlyphs,
  type GlyphRun,
} from "./views/glyphs";

const { W, H, D, rodX } = HOUSING;
/** How far the night edge stands out past the housing, in scene units. */
const EDGE = 0.035;
/** One flap falls in this long; a real Solari module is close to 20 per second. */
const FLIP = 0.055;

const moving = (s: Spring, target: number) =>
  Math.abs(s.v) > 1e-5 || Math.abs(target - s.x) > 1e-4;

const fontFamily = () =>
  getComputedStyle(document.documentElement)
    .getPropertyValue("--font-overpass-mono")
    .trim() || "ui-monospace, monospace";

/** A flat quad in the sign's plane at depth `z`. */
function quadGeometry({ x0, y0, x1, y1 }: Quad, z: number) {
  const plane = new PlaneGeometry(x1 - x0, y1 - y0);
  plane.translate((x0 + x1) / 2, (y0 + y1) / 2, z);
  return plane;
}

/** A box over a quad, from the housing's face out to `depth`. */
function barGeometry({ x0, y0, x1, y1 }: Quad, depth: number) {
  const box = new BoxGeometry(x1 - x0, y1 - y0, depth);
  box.translate((x0 + x1) / 2, (y0 + y1) / 2, D / 2 + depth / 2);
  return box;
}

const merged = (parts: BufferGeometry[]) => {
  const geometry = mergeGeometries(parts) ?? new BufferGeometry();
  for (const part of parts) part.dispose();
  return geometry;
};

/** The face inside the bezel, shaded top to bottom by vertex colour. */
function faceGeometry(mini: boolean, top: Color, bottom: Color) {
  const quad = faceQuad(mini);
  const plane = quadGeometry(quad, Z.face);
  const position = plane.getAttribute("position");
  const colours: number[] = [];
  const c = new Color();
  for (let i = 0; i < position.count; i++) {
    const k = (position.getY(i) - quad.y0) / (quad.y1 - quad.y0);
    c.copy(bottom).lerp(top, k);
    colours.push(c.r, c.g, c.b);
  }
  plane.setAttribute("color", new Float32BufferAttribute(colours, 3));
  return plane;
}

/**
 * The housing face's lettering, platform plate on the left and owner handle
 * on the right, printed in one ink from the flap atlas (one mesh, never
 * canvas text of its own). The plate is re-laid when the route changes.
 */
function createPlate(handle: string) {
  const { material, ink } = inkMaterial("#9aa4ad");
  const mesh = new Mesh(new BufferGeometry(), material);
  let last = "";
  const lay = (plate: string) => {
    if (plate === last) return;
    last = plate;
    const run = (text: string, edge: -1 | 1): GlyphRun => {
      const { x, gap } = plateRunX(toDrum(text).length, edge);
      return {
        text,
        w: PLATE.w,
        h: PLATE.h,
        gap,
        matrix: new Matrix4().makeTranslation(x, 0, 0),
      };
    };
    mesh.geometry.dispose();
    mesh.geometry = glyphGeometry([run(plate, -1), run(handle, 1)]);
  };
  const setInk = (colour: string) => {
    ink.set(colour);
  };
  return { mesh, lay, setInk };
}

export function createWorld(handle: string) {
  const root = new Group();
  root.add(new HemisphereLight(0xffffff, 0x3a4450, 1.1));
  const sun = new DirectionalLight(0xffffff, 1.6);
  sun.position.set(3, 5, 6);
  root.add(sun);
  // A low fill from the left, so the bezel's far edge never goes flat.
  const fill = new DirectionalLight(0xffffff, 0.45);
  fill.position.set(-5, 1, 4);
  root.add(fill);

  // The rail runs across the slot, parallel to the sign at rest (the route's
  // turn), and stays put while the sign swings under it.
  const railMaterial = new MeshStandardMaterial({
    roughness: 0.45,
    metalness: 0.55,
  });
  const rail = new Mesh(new BoxGeometry(RAIL_LENGTH, RAIL, RAIL), railMaterial);
  rail.position.y = PIVOT_Y;
  root.add(rail);

  // The pivot is the rail, so drags swing the sign about it.
  const pivot = new Group();
  pivot.position.y = PIVOT_Y;
  root.add(pivot);
  const sign = new Group();
  sign.position.y = -PIVOT_Y;
  pivot.add(sign);

  const housingMaterial = new MeshStandardMaterial({
    roughness: 0.5,
    metalness: 0.4,
  });
  const housing = new Mesh(new BoxGeometry(W, H, D), housingMaterial);
  sign.add(housing);
  // A lighter enamel edge behind the housing: the housing colour by day,
  // a lit edge at night, so the board stands off a dark page.
  const edgeMaterial = new MeshBasicMaterial();
  const edge = new Mesh(
    new BoxGeometry(W + EDGE * 2, H + EDGE * 2, D * 0.5),
    edgeMaterial
  );
  edge.position.z = -D * 0.3;
  sign.add(edge);

  const bezelMaterial = new MeshStandardMaterial({
    roughness: 0.38,
    metalness: 0.55,
  });
  const bezel = new Mesh(new BufferGeometry(), bezelMaterial);
  sign.add(bezel);

  const faceMaterial = new MeshBasicMaterial({ vertexColors: true });
  const face = new Mesh(new BufferGeometry(), faceMaterial);
  sign.add(face);

  const trayMaterial = new MeshBasicMaterial();
  const trays = new Mesh(new BufferGeometry(), trayMaterial);
  sign.add(trays);

  const rimMaterial = new MeshBasicMaterial();
  const rim = new Mesh(quadGeometry(RIM, Z.rim), rimMaterial);
  sign.add(rim);

  const plate = createPlate(handle);
  plate.mesh.position.set(0, PLATE.y, Z.print);
  sign.add(plate.mesh);

  const stripeMaterial = new MeshBasicMaterial();
  const stripe = new Mesh(new BufferGeometry(), stripeMaterial);
  sign.add(stripe);

  const rodMaterial = new MeshStandardMaterial({
    roughness: 0.4,
    metalness: 0.6,
  });
  const rodLength = ROD + RAIL / 2;
  const rods = new InstancedMesh(
    new CylinderGeometry(0.022, 0.022, rodLength, 10),
    rodMaterial,
    2
  );
  [-rodX, rodX].forEach((x, i) =>
    rods.setMatrixAt(
      i,
      new Matrix4().makeTranslation(x, H / 2 + rodLength / 2, 0)
    )
  );
  sign.add(rods);

  const atlas = sharedAtlas();
  const flaps = createModules(atlas.texture);
  const modules = new Group();
  modules.position.z = Z.module;
  modules.add(...flaps.meshes);
  sign.add(modules);

  const extras = createExtras(rodMaterial, PIVOT_Y);
  sign.add(extras.root);

  for (const mesh of [
    rail,
    housing,
    edge,
    bezel,
    face,
    trays,
    rim,
    plate.mesh,
  ]) {
    mesh.raycast = () => {};
  }
  stripe.raycast = () => {};
  rods.raycast = () => {};

  const faceTop = new Color("#1e2429");
  const faceBottom = new Color("#161a1e");
  let mini: boolean | null = null;
  /** Lays the face for a full or a mini board (short from the top down). */
  function setMini(next: boolean) {
    if (next === mini) return;
    mini = next;
    housing.scale.y = mini ? MINI_H / H : 1;
    housing.position.y = (H / 2 + bottomOf(mini)) / 2;
    edge.scale.y = (housing.scale.y * H + EDGE * 2) / (H + EDGE * 2);
    edge.position.y = housing.position.y;
    bezel.geometry.dispose();
    bezel.geometry = merged(
      bezelQuads(mini).map((q) => barGeometry(q, BEZEL.depth))
    );
    face.geometry.dispose();
    face.geometry = faceGeometry(mini, faceTop, faceBottom);
    trays.geometry.dispose();
    trays.geometry = merged(
      trayQuads(mini).map((q) => quadGeometry(q, Z.tray))
    );
    stripe.geometry.dispose();
    stripe.geometry = quadGeometry(stripeQuad(mini), Z.print);
    flaps.setRowHidden(1, mini);
  }
  setMini(false);

  let font = fontFamily();
  atlas.draw(font);
  void document.fonts
    ?.load(`700 90px ${font}`)
    .then(() => {
      font = fontFamily();
      atlas.draw(font);
      kick();
    })
    .catch(() => {});

  let route: SceneRoute | null = null;
  /** Whether this route hangs the indicator at all (`indicatorShown`). */
  let shown = true;
  let label = "";
  let line: number | null = null;
  let time = 0;
  let noticeUntil = 0;
  let lineColours: string[] = [];
  let stripeRest = "#39424a";

  const colours = () => {
    housingMaterial.color.set(tokenColor("--color-housing", "#1b2025"));
    edgeMaterial.color.set(tokenColor("--color-housing-edge", "#1b2025"));
    bezelMaterial.color.set(tokenColor("--color-bezel", "#262d33"));
    trayMaterial.color.set(tokenColor("--color-tray", "#0c0f12"));
    rimMaterial.color.set(tokenColor("--color-rim", "#3a434b"));
    railMaterial.color.set(tokenColor("--color-rail", "#14191e"));
    rodMaterial.color.set(tokenColor("--color-rail", "#14191e"));
    plate.setInk(tokenColor("--color-plate-ink", "#9aa4ad"));
    faceTop.set(tokenColor("--color-face-top", "#1e2429"));
    faceBottom.set(tokenColor("--color-face-bottom", "#161a1e"));
    face.geometry.dispose();
    face.geometry = faceGeometry(mini ?? false, faceTop, faceBottom);
    stripeRest = tokenColor("--color-stripe", "#39424a");
    if (line === null) stripeMaterial.color.set(stripeRest);
    lineColours = Array.from({ length: 6 }, (_, i) =>
      tokenColor(`--color-line-${i + 1}`, stripeRest)
    );
    kick();
  };

  const homeFrame = framing(poses.home);
  const base = {
    yaw: poses.home.yaw,
    pitch: poses.home.pitch,
    cx: homeFrame.cx,
    cy: homeFrame.cy,
    fw: homeFrame.w,
    fh: homeFrame.h,
  };
  const yaw: Spring = { x: base.yaw, v: 0 };
  const pitch: Spring = { x: base.pitch, v: 0 };
  const stripeTarget = new Color();

  function setBoard(next: string) {
    if (next === label) return;
    const first = label === "";
    label = next;
    const { rows, yellowFrom, yellowRow } = (mini ? composeMini : composeBoard)(
      next
    );
    const still = !motionOn();
    let changed = false;
    let i = 0;
    rows.forEach((text, r) => {
      for (let c = 0; c < text.length; c++, i++) {
        const m = flaps.modules[i];
        if (!m) continue;
        m.target = glyphOf(text[c] ?? " ", r === yellowRow && c >= yellowFrom);
        // A mini board's hidden row is cleared, never turned.
        if (mini && r === 1) {
          m.cur = m.target;
          m.next = null;
        } else if (still) {
          changed ||= m.cur !== m.target;
          m.cur = m.target;
          m.next = null;
        } else if (m.next === null) {
          m.t0 = time + c * 0.022 + r * 0.06;
        }
      }
    });
    // The flaps don't turn with motion off, so the flutter becomes one seat.
    if (still && changed && !first) flutter.seat();
    kick();
  }

  function itemFor(id: string | null, items: SceneItem[]) {
    return id ? items.find((item) => item.id === id) : undefined;
  }

  function update(state: ReturnType<typeof sceneStore.getState>) {
    if (state.route !== route) {
      route = asSceneRoute(state.route);
      shown = indicatorShown(route);
      root.visible = shown;
      const pose = poses[route];
      const frame = framing(pose);
      tween(base, {
        yaw: pose.yaw,
        pitch: pose.pitch,
        cx: frame.cx,
        cy: frame.cy,
        fw: frame.w,
        fh: frame.h,
      });
      plate.lay(pose.plate);
      if (Boolean(pose.mini) !== mini) {
        // Re-lay the board for the new face on the next setBoard.
        setMini(Boolean(pose.mini));
        label = "";
      }
      extras.show(pose.extra ?? null);
    }
    extras.update(state, motionOn());
    // Scroll scrubs the roles on /work; the header's platforms never count.
    const roles = state.items.filter((item) => item.id.startsWith("role:"));
    const scrubbed =
      route === "work" && roles.length > 0
        ? roles[
            Math.min(
              roles.length - 1,
              Math.floor(state.progress * roles.length)
            )
          ]
        : undefined;
    const lit = itemFor(state.hovered, state.items) ?? scrubbed;
    const active = lit?.id ?? null;
    if (active !== state.active) sceneStore.setState({ active });
    const resting = lit?.label || state.board || poses[route ?? "home"].board;
    setBoard(noticeUntil > 0 && time < noticeUntil ? ASK_SENT_BOARD : resting);
    const nextLine = lit?.line ?? null;
    if (nextLine !== line) {
      line = nextLine;
      stripeTarget.set(
        line ? (lineColours[line - 1] ?? stripeRest) : stripeRest
      );
      tween(stripeMaterial.color, {
        r: stripeTarget.r,
        g: stripeTarget.g,
        b: stripeTarget.b,
        duration: 0.4,
        ease: "power2.out",
      });
    }
  }

  /**
   * Theme, store and the ask notice, bound while the indicator is mounted.
   * The first attach reads the store (never during render, so no store
   * write lands inside React's render); attaching again (a remount) catches
   * up with whatever changed meanwhile. Detaching also frees the GPU copies
   * (the session's flap atlas stays), which three.js uploads again later.
   */
  function attach() {
    colours();
    update(sceneStore.getState());
    const offTheme = watchTheme(colours);
    const offStore = sceneStore.subscribe((state) => {
      update(state);
      kick();
    });
    const offEvents = onSceneEvent((event) => {
      if (event.type !== "ask:sent") return;
      noticeUntil = time + 6;
      setBoard(ASK_SENT_BOARD);
      kick();
    });
    const offExtras = extras.attach();
    return () => {
      offStore();
      offTheme();
      offEvents();
      offExtras();
      releaseGpu(root, sharedGlyphs);
    };
  }

  function frame(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    delta: number
  ) {
    time += delta;
    // A platform that leads with its own object: nothing to turn or draw.
    if (!shown) {
      settle(false);
      return;
    }
    if (noticeUntil > 0 && time >= noticeUntil) {
      noticeUntil = 0;
      update(sceneStore.getState());
    }
    const { busy: turning, steps } = turnModules(flaps.modules, time, FLIP);
    let busy = turning;
    flaps.sync(time, FLIP);
    if (steps) {
      flutter.steps(steps);
      if (!busy) flutter.seat();
    }

    const live = motionOn();
    const lean = live && input.inside;
    const dragYaw = input.dragX * 0.005;
    const yawTarget =
      base.yaw +
      (lean && !input.dragging ? input.px * 0.14 : 0) +
      dragYaw +
      (live ? input.tiltX : 0);
    const pitchTarget =
      base.pitch +
      (lean ? -input.py * 0.05 : 0) +
      (live ? input.tiltY * 0.3 : 0);
    if (live) {
      springStep(yaw, yawTarget, input.dragging ? 0.2 : 0.05, 0.88, delta);
      springStep(pitch, pitchTarget, 0.05, 0.88, delta);
      busy = moving(yaw, yawTarget) || moving(pitch, pitchTarget) || busy;
    } else {
      yaw.x = yawTarget;
      yaw.v = 0;
      pitch.x = pitchTarget;
      pitch.v = 0;
    }
    // The swing's sideways lean follows the turn's speed (per 60Hz frame).
    pivot.rotation.set(pitch.x, yaw.x, clamp(-yaw.v * 1.4, -0.12, 0.12));
    rail.rotation.set(base.pitch, base.yaw, 0);

    busy = extras.frame(delta, live) || busy;

    const aspect = width / Math.max(1, height);
    camera.fov = FOV;
    camera.aspect = aspect;
    camera.position.set(
      base.cx,
      base.cy,
      distanceFor(base.fw, base.fh, aspect)
    );
    camera.lookAt(base.cx, base.cy, 0);
    camera.updateProjectionMatrix();

    settle(busy);
  }

  return { root, frame, attach };
}

export function World() {
  const { handle } = useSiteIdentity();
  const [w] = React.useState(() => createWorld(handle.toLocaleUpperCase()));
  React.useEffect(() => w.attach(), [w]);
  useFrame((state, delta) => {
    if (state.camera instanceof PerspectiveCamera) {
      w.frame(state.camera, state.size.width, state.size.height, delta);
    }
  });
  return (
    <>
      <primitive object={w.root} />
      <SceneMonitor />
    </>
  );
}
