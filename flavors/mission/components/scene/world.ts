import {
  advanceBoard,
  asSceneRoute,
  craftAngle,
  decodeBoard,
  litAt,
  orbitRadius,
  poses,
  rigAngles,
  SITE,
  viewFor,
  type Board,
  type Pose,
} from "@/flavors/mission/lib/scene/poses";
import {
  isDeorbited,
  isInflight,
  launchPoint,
  satSlot,
  yearOf,
} from "@/flavors/mission/lib/scene/satellites";
import { onScrub, scrubTime } from "@/flavors/mission/lib/scrub";
import {
  BufferGeometry,
  CircleGeometry,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  OctahedronGeometry,
  OrthographicCamera,
  Scene,
  SphereGeometry,
  Vector3,
  type WebGLRenderer,
} from "three";

import { kick, motionOn, settle } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import type { sceneInspect } from "@/lib/scene/inspect";
import { approach, dampKey, DEG } from "@/lib/scene/math";
import {
  input,
  onSceneEvent,
  sceneStore,
  type SceneItem,
} from "@/lib/scene/store";

const N = 120;
/** How far round the globe starts before it settles on the launch site. */
const SETTLE_TURN = 1.3;

const EMPTY: Board = { t0: 0, now: 0, orbits: [] };

/** Ease out of the pad, into orbit. */
const ease = (p: number) => 1 - Math.pow(1 - p, 3);

const sph = (lat: number, lon: number, r = 1) =>
  new Vector3(
    r * Math.cos(lat) * Math.sin(lon),
    r * Math.sin(lat),
    r * Math.cos(lat) * Math.cos(lon)
  );

function segments(points: number[], material: LineBasicMaterial) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  return new LineSegments(geometry, material);
}

function ring(r: number, n: number) {
  const p: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI;
    const b = ((i + 1) / n) * 2 * Math.PI;
    p.push(
      Math.cos(a) * r,
      Math.sin(a) * r,
      0,
      Math.cos(b) * r,
      Math.sin(b) * r,
      0
    );
  }
  return p;
}

/** Points along a launch arc, and along the capcom signal. */
const ARC = 28;
/** How long a launch takes, and the signal's whole flight, in seconds. */
const LAUNCH_S = 1.1;
const SIGNAL_S = 1.6;
/** Pointer reach for picking a satellite, in CSS px. */
const PICK_PX = 16;

type Sat = {
  id: string;
  href: string | null;
  year: number;
  line: number | null;
  slot: [number, number, number];
  mesh: Mesh;
  arc: Line<BufferGeometry, LineBasicMaterial>;
  positions: Float32Array;
  /** Launch progress, 0 on the pad to 1 in orbit. */
  p: number;
  /** The arc as drawn, so it is rewritten only when it moves. */
  drawn: number;
};

type OrbitMesh = {
  line: Line<BufferGeometry, LineBasicMaterial>;
  craft: Mesh;
  r: number;
  group: Group;
};

/**
 * Fig. 1: a small orthographic globe in hidden line. A 15 degree graticule
 * behind an occluding sphere in the ground colour, the limb drawn over it,
 * the launch site at Mathura, and one orbit per phase, inclined by the
 * months it lasted and turned to its start month. Orbits active at the
 * scrubbed time burn red with their craft. Everything eases in `frame`,
 * which reports when it has settled, so nothing renders while it is still.
 */
export function createWorld(
  renderer: WebGLRenderer,
  turn: ReturnType<typeof sceneInspect>
) {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
  camera.position.set(0, 0, 10);

  // The inspect turns and zooms this group; the route's pose turns the rig in it.
  const turntable = new Group();
  const rig = new Group();
  turntable.add(rig);
  scene.add(turntable);

  const fill = new MeshBasicMaterial({
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const grid = new LineBasicMaterial({ transparent: true, opacity: 0.3 });
  const limbMat = new LineBasicMaterial({ depthTest: false });
  const redLine = new LineBasicMaterial();
  const redFill = new MeshBasicMaterial();

  rig.add(new Mesh(new SphereGeometry(1, 64, 40), fill));
  const gp: number[] = [];
  const seg = (a: Vector3, b: Vector3) => gp.push(a.x, a.y, a.z, b.x, b.y, b.z);
  for (let lat = -75; lat <= 75; lat += 15) {
    for (let i = 0; i < N; i++) {
      seg(
        sph(lat * DEG, (i / N) * 2 * Math.PI),
        sph(lat * DEG, ((i + 1) / N) * 2 * Math.PI)
      );
    }
  }
  for (let lon = 0; lon < 360; lon += 15) {
    for (let i = 0; i < N / 2; i++) {
      seg(
        sph((i / (N / 2) - 0.5) * Math.PI, lon * DEG),
        sph(((i + 1) / (N / 2) - 0.5) * Math.PI, lon * DEG)
      );
    }
  }
  rig.add(segments(gp, grid));
  const limb = segments(ring(1, N), limbMat);
  limb.renderOrder = 9;
  scene.add(limb);

  const at = sph(SITE.lat * DEG, SITE.lon * DEG, 1.004);
  const site = new Group();
  site.position.copy(at);
  site.lookAt(at.clone().multiplyScalar(2));
  site.add(segments(ring(0.065, 40), redLine));
  site.add(segments([0, 0, 0, 0, 0, 0.26], redLine));
  site.add(new Mesh(new CircleGeometry(0.024, 20), redFill));
  rig.add(site);

  const craftGeometry = new OctahedronGeometry(0.05);
  const satGeometry = new OctahedronGeometry(0.034);
  const satInk = new MeshBasicMaterial();
  const satFaint = new MeshBasicMaterial({ transparent: true, opacity: 0.45 });
  const arcMat = new LineBasicMaterial({ transparent: true, opacity: 0.85 });
  const arcHot = new LineBasicMaterial();
  let sats: Sat[] = [];
  let satKey = "";
  let active: string | null = null;
  let picked: string | null = null;
  const point: [number, number, number] = [0, 0, 0];
  const world = new Vector3();
  let orbits: OrbitMesh[] = [];
  let board: Board = EMPTY;
  let boardKey: string | null = null;
  let pose: Pose = poses[asSceneRoute(sceneStore.getState().route)];
  let T = scrubTime() ?? board.now;
  let colors = { ink: "#121417", red: "#d2291d" };

  const light = () => {
    orbits.forEach((o, i) => {
      const orbit = board.orbits[i];
      const lit = orbit ? litAt(pose, orbit, T) : false;
      o.line.material.color.set(lit ? colors.red : colors.ink);
      o.line.material.opacity = lit ? 1 : 0.32;
      o.craft.visible = lit;
      if (lit && orbit) {
        const a = craftAngle(orbit, T);
        o.craft.position.set(Math.cos(a) * o.r, 0, Math.sin(a) * o.r);
      }
    });
  };

  const build = (next: Board) => {
    for (const o of orbits) {
      o.group.removeFromParent();
      o.line.geometry.dispose();
      o.line.material.dispose();
    }
    orbits = next.orbits.map((orbit, i) => {
      const r = orbitRadius(i);
      const outer = new Group();
      const inner = new Group();
      outer.rotation.y = orbit.node * DEG;
      inner.rotation.x = orbit.inc * DEG;
      outer.add(inner);
      rig.add(outer);
      const cp: number[] = [];
      for (let k = 0; k <= 160; k++) {
        const a = (k / 160) * 2 * Math.PI;
        cp.push(Math.cos(a) * r, 0, Math.sin(a) * r);
      }
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(cp, 3));
      const line = new Line(
        geometry,
        new LineBasicMaterial({ transparent: true })
      );
      inner.add(line);
      const craft = new Mesh(craftGeometry, redFill);
      inner.add(craft);
      return { line, craft, r, group: outer };
    });
    light();
  };

  const buildSats = (items: SceneItem[]) => {
    const missions = items.filter((item) => item.id.startsWith("mission:"));
    const key = missions
      .map((m) => `${m.id}:${m.weight}:${m.line ?? ""}`)
      .join("|");
    if (key === satKey) return;
    satKey = key;
    for (const sat of sats) {
      sat.mesh.removeFromParent();
      sat.arc.removeFromParent();
      sat.arc.geometry.dispose();
    }
    const first = Math.min(...missions.map((m) => m.weight));
    sats = missions.map((m, i) => {
      const slot = satSlot(i, missions.length, m.weight, first);
      const mesh = new Mesh(
        satGeometry,
        isDeorbited(m.line) ? satFaint : isInflight(m.line) ? redFill : satInk
      );
      mesh.position.set(slot[0], slot[1], slot[2]);
      mesh.visible = false;
      rig.add(mesh);
      const positions = new Float32Array((ARC + 1) * 3);
      const geometry = new BufferGeometry();
      geometry.setAttribute(
        "position",
        new Float32BufferAttribute(positions, 3)
      );
      geometry.setDrawRange(0, 0);
      const arc = new Line(geometry, arcMat);
      arc.visible = false;
      rig.add(arc);
      return {
        id: m.id,
        href: m.href,
        year: m.weight,
        line: m.line,
        slot,
        mesh,
        arc,
        positions,
        p: 0,
        drawn: -1,
      };
    });
  };

  /** Rewrites a launch arc from the pad to `p` of the way, in place. */
  const drawArc = (sat: Sat) => {
    const attr = sat.arc.geometry.getAttribute("position");
    const count = Math.max(2, Math.round(sat.p * ARC) + 1);
    for (let k = 0; k < count; k++) {
      launchPoint(sat.slot, (k / (count - 1)) * ease(sat.p), point);
      sat.positions[k * 3] = point[0];
      sat.positions[k * 3 + 1] = point[1];
      sat.positions[k * 3 + 2] = point[2];
    }
    attr.array.set(sat.positions);
    attr.needsUpdate = true;
    sat.arc.geometry.setDrawRange(0, count);
    sat.drawn = sat.p;
  };

  /** Launches, the lit arc of the active mission, and picking; returns whether anything moves. */
  const flySats = (dt: number, width: number, height: number) => {
    const on = pose.sats === true;
    const now = yearOf(board.t0, T);
    const step = motionOn() ? dt / LAUNCH_S : 1;
    let busy = false;
    let near: string | null = null;
    let best = PICK_PX * PICK_PX;
    for (const sat of sats) {
      const target = on && sat.year <= now ? 1 : 0;
      const before = sat.p;
      sat.p = approach(sat.p, target, step);
      if (sat.p !== before) busy = true;
      const flying = sat.p > 0 && sat.p < 1;
      const lit = sat.id === active;
      sat.mesh.visible = sat.p > 0;
      if (sat.p > 0) {
        launchPoint(sat.slot, ease(sat.p), point);
        sat.mesh.position.set(point[0], point[1], point[2]);
        const scale = lit ? 1.9 : 1;
        sat.mesh.scale.set(scale, scale, scale);
        sat.mesh.material = lit
          ? redFill
          : isDeorbited(sat.line)
            ? satFaint
            : isInflight(sat.line)
              ? redFill
              : satInk;
      }
      sat.arc.visible = sat.p > 0 && (flying || lit);
      sat.arc.material = lit ? arcHot : arcMat;
      if (sat.arc.visible && sat.drawn !== sat.p) drawArc(sat);

      // The pointer picks the nearest satellite on screen.
      if (input.inside && sat.p === 1) {
        sat.mesh.getWorldPosition(world).project(camera);
        if (world.z < 1) {
          const dx = (world.x - input.px) * width * 0.5;
          const dy = (world.y - input.py) * height * 0.5;
          const d = dx * dx + dy * dy;
          if (d < best) {
            best = d;
            near = sat.id;
          }
        }
      }
    }
    if (near !== picked) {
      picked = near;
      if (host) host.style.cursor = near ? "pointer" : "";
      syncActive();
    }
    return busy;
  };

  /** The row under the pointer or focus wins; else the satellite under the pointer. */
  const syncActive = () => {
    const hovered = sceneStore.getState().hovered;
    const next =
      pose.sats && hovered?.startsWith("mission:") ? hovered : picked;
    if (next === active) return;
    active = next;
    sceneStore.setState({ active });
    kick();
  };

  /*
   * Capcom: a transmission goes up from the launch site as one signal arc
   * to the farthest orbit, then fades. One tween, then the clock sleeps.
   */
  const signalPositions = new Float32Array((ARC + 1) * 3);
  const signalGeometry = new BufferGeometry();
  signalGeometry.setAttribute(
    "position",
    new Float32BufferAttribute(signalPositions, 3)
  );
  signalGeometry.setDrawRange(0, 0);
  const signalMat = new LineBasicMaterial({ transparent: true, opacity: 0 });
  const signal = new Line(signalGeometry, signalMat);
  signal.visible = false;
  rig.add(signal);
  const signalSlot: [number, number, number] = [0, 0, 0];
  let signalT = 1;
  const offEvent = onSceneEvent((event) => {
    if (event.type !== "ask:sent") return;
    const top = satSlot(0, 1, 0, 0);
    const lift = 1.9 / Math.hypot(top[0], top[1], top[2]);
    signalSlot[0] = top[0] * lift;
    signalSlot[1] = top[1] * lift + 0.35;
    signalSlot[2] = top[2] * lift;
    signalT = motionOn() ? 0 : 1;
    kick();
  });
  const flySignal = (dt: number) => {
    if (signalT >= 1) {
      signal.visible = false;
      return false;
    }
    signalT = Math.min(1, signalT + dt / SIGNAL_S);
    const draw = Math.min(1, signalT / 0.5);
    const count = Math.max(2, Math.round(draw * ARC) + 1);
    for (let k = 0; k < count; k++) {
      launchPoint(signalSlot, (k / (count - 1)) * draw, point);
      signalPositions[k * 3] = point[0];
      signalPositions[k * 3 + 1] = point[1];
      signalPositions[k * 3 + 2] = point[2];
    }
    const attr = signalGeometry.getAttribute("position");
    attr.array.set(signalPositions);
    attr.needsUpdate = true;
    signalGeometry.setDrawRange(0, count);
    signalMat.opacity = signalT < 0.5 ? 1 : 1 - (signalT - 0.5) / 0.5;
    signal.visible = true;
    return signalT < 1;
  };

  let host: HTMLElement | null = null;

  const setBoard = (value: string | null) => {
    if (value === boardKey) return;
    boardKey = value;
    // The page was prerendered; the globe reads the real day.
    const decoded = decodeBoard(value);
    board = decoded ? advanceBoard(decoded, new Date()) : EMPTY;
    T = scrubTime() ?? board.now;
    build(board);
  };

  const paint = () => {
    colors = {
      ink: tokenColor("--color-ink", "#121417"),
      red: tokenColor("--color-signal", "#d2291d"),
    };
    fill.color.set(tokenColor("--color-ground", "#f4f5f3"));
    grid.color.set(colors.ink);
    limbMat.color.set(colors.ink);
    redLine.color.set(colors.red);
    redFill.color.set(colors.red);
    satInk.color.set(colors.ink);
    satFaint.color.set(colors.ink);
    arcMat.color.set(colors.ink);
    arcHot.color.set(colors.red);
    signalMat.color.set(colors.red);
    light();
    kick();
  };

  setBoard(sceneStore.getState().board);
  buildSats(sceneStore.getState().items);
  paint();
  const offTheme = watchTheme(paint);

  const start = rigAngles(pose);
  const S = {
    yaw: start.yaw + (motionOn() ? SETTLE_TURN : 0),
    pitch: start.pitch,
    ty: start.yaw,
    tp: start.pitch,
  };
  let last = 0;

  const offStore = sceneStore.subscribe((state, prev) => {
    if (state.route !== prev.route) {
      pose = poses[asSceneRoute(state.route)];
      const next = rigAngles(pose);
      S.ty = next.yaw;
      S.tp = next.pitch;
      light();
    }
    if (state.board !== prev.board) setBoard(state.board);
    if (state.items !== prev.items) buildSats(state.items);
    if (state.hovered !== prev.hovered || state.route !== prev.route)
      syncActive();
    kick();
  });

  const offScrub = onScrub((t) => {
    T = t ?? board.now;
    light();
    kick();
  });

  function frame(width: number, height: number, time: number) {
    const dt = Math.min(Math.max(time - last, 0), 1 / 20);
    last = time;
    let busy = false;

    // The route's pose, eased; a drag, pinch or key turns the turntable round it.
    busy = turn.frame(turntable, dt);

    // Reduced motion snaps into place.
    if (motionOn()) {
      busy = dampKey(S, "yaw", S.ty, 0.085, dt) || busy;
      busy = dampKey(S, "pitch", S.tp, 0.085, dt) || busy;
    } else {
      S.yaw = S.ty;
      S.pitch = S.tp;
    }
    rig.rotation.set(S.pitch, S.yaw, 0);

    const aspect = width / Math.max(1, height);
    const wide = aspect >= 1;
    const view = viewFor(board);
    camera.left = wide ? -view * aspect : -view;
    camera.right = wide ? view * aspect : view;
    camera.top = wide ? view : view / aspect;
    camera.bottom = wide ? -view : -view / aspect;
    camera.updateProjectionMatrix();

    busy = flySats(dt, width, height) || busy;
    busy = flySignal(dt) || busy;

    renderer.render(scene, camera);
    settle(busy);
  }

  return {
    frame,
    /** The canvas's current host, for the pointer cursor over a satellite. */
    setHost(next: HTMLElement | null) {
      host = next;
      picked = null;
    },
    /** The satellite under the pointer, with its page, if any. */
    picked: () => sats.find((sat) => sat.id === picked) ?? null,
    dispose() {
      offStore();
      offTheme();
      offScrub();
      offEvent();
    },
  };
}
