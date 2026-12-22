import { LINE_COLOURS } from "@/flavors/timetable/lib/network";
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Euler,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { clamp } from "@/lib/scene/math";
import { sceneStore, type SceneState } from "@/lib/scene/store";

import {
  all,
  group,
  lights,
  spring0,
  standard,
  step,
  themed,
  viewBoxCamera,
  type ViewObject,
} from "./kit";

/**
 * The network map's two objects, drawn in the map's own viewBox units on a
 * view laid over the horizontal map: the "you are here" totem on home and
 * the train on /work. The map writes its geometry onto the placeholder.
 */
type Point = readonly [number, number];
type MapLine = { id: string; pts: Point[] };

function readMap(host: HTMLElement) {
  const width = Number(host.dataset.viewWidth) || 1344;
  const [hx = 0, hy = 0] = (host.dataset.here ?? "").split(" ").map(Number);
  let lines: MapLine[] = [];
  try {
    const parsed: unknown = JSON.parse(host.dataset.lines ?? "[]");
    if (Array.isArray(parsed)) lines = parsed.filter(isLine);
  } catch {
    lines = [];
  }
  const here: Point = [hx, hy];
  return { width, here, lines };
}

function isLine(value: unknown): value is MapLine {
  if (typeof value !== "object" || value === null) return false;
  return (
    "id" in value &&
    typeof value.id === "string" &&
    "pts" in value &&
    Array.isArray(value.pts)
  );
}

/** Length of a polyline and the point and heading `d` along it. */
function along(pts: readonly Point[], d: number) {
  let left = Math.max(0, d);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (!a || !b) continue;
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= seg || i === pts.length - 1) {
      const t = seg ? Math.min(1, left / seg) : 0;
      return {
        x: a[0] + (b[0] - a[0]) * t,
        y: a[1] + (b[1] - a[1]) * t,
        angle: Math.atan2(-(b[1] - a[1]), b[0] - a[0]),
      };
    }
    left -= seg;
  }
  const only = pts[0] ?? [0, 0];
  return { x: only[0], y: only[1], angle: 0 };
}

const lengthOf = (pts: readonly Point[]) =>
  pts.reduce((sum, p, i) => {
    const prev = pts[i - 1];
    return prev ? sum + Math.hypot(p[0] - prev[0], p[1] - prev[1]) : sum;
  }, 0);

const midpoint = (pts: readonly Point[]) => along(pts, lengthOf(pts) / 2);

/** Home: a yellow disc on an ink post over "you are here" that leans to the line pointed at. */
export function createTotem(host: HTMLElement): ViewObject {
  const map = readMap(host);
  const view = viewBoxCamera(map.width);
  const root = group();
  lights(root);
  const POST = 46;
  const R = 15;
  const ink = standard({ metalness: 0.4 });
  // A touch of glow keeps the enamel yellow under the side light.
  const signal = standard({ roughness: 0.4, emissiveIntensity: 0.35 });
  const post = new Mesh(new CylinderGeometry(2.2, 2.6, POST, 12), ink);
  post.position.y = POST / 2;
  const disc = new Mesh(new CylinderGeometry(R, R, 5, 36), [
    ink,
    signal,
    signal,
  ]);
  disc.rotation.x = Math.PI / 2;
  disc.position.y = POST + R - 2;
  // Pivot at the marker; a quarter turn shows the disc's edge and depth.
  const totem = group(post, disc);
  totem.position.set(map.here[0], -map.here[1], 0);
  root.add(totem);

  // Roll toward the line across the map, pitch toward its row.
  const roll = spring0();
  const pitch = spring0();
  const target = { roll: 0, pitch: 0 };
  const update = (state: SceneState) => {
    const id = state.hovered ?? state.active;
    const line = map.lines.find((l) => l.id === id);
    if (!line) {
      target.roll = 0;
      target.pitch = 0;
      return;
    }
    const m = midpoint(line.pts);
    const vx = m.x - map.here[0];
    const vy = map.here[1] - m.y;
    target.roll = clamp(-Math.atan2(vx, 900), -0.4, 0.4);
    target.pitch = clamp(-vy / 400, -0.35, 0.35);
  };

  return {
    root,
    camera: view.camera,
    frame(_delta, width, height) {
      view.fit(width, height);
      const rolling = step(roll, target.roll);
      const pitching = step(pitch, target.pitch);
      totem.rotation.set(pitch.x, 0.35, roll.x);
      return rolling || pitching;
    },
    bind() {
      update(sceneStore.getState());
      return all(
        sceneStore.subscribe(update),
        themed((token) => {
          ink.color.set(token("--color-ink"));
          signal.color.set(token("--color-signal"));
          signal.emissive.set(token("--color-signal"));
        })
      );
    },
  };
}

const CARS = 3;
const CAR = { w: 30, h: 11, d: 11, gap: 4 };
/** From the line's centre to the cars' centre: half the stroke, 1px, half a car. */
const TRAIN_DROP = 3.5 + 1 + CAR.h / 2;

/**
 * /work: a three-car train on the active role's line. Reading a line guide
 * runs it along that line; pointing at a key entry sends it there; at rest
 * it waits at "you are here".
 */
export function createTrain(host: HTMLElement): ViewObject {
  const map = readMap(host);
  const view = viewBoxCamera(map.width);
  const root = group();
  lights(root);
  // Each car is the line's colour under a dark roof, with a window band.
  const body = standard({ metalness: 0.2, roughness: 0.45 });
  const roof = standard({ metalness: 0.4, roughness: 0.5 });
  const cars = new InstancedMesh(
    new BoxGeometry(CAR.w, CAR.h, CAR.d),
    body,
    CARS
  );
  const roofGeometry = new BoxGeometry(CAR.w - 1, 2.4, CAR.d + 0.3);
  roofGeometry.translate(0, CAR.h / 2 + 0.6, 0);
  const windows = new BoxGeometry(CAR.w - 6, 3, CAR.d + 0.4);
  windows.translate(0, 1.2, 0);
  const stripe = new InstancedMesh(
    mergeGeometries([roofGeometry, windows]) ?? roofGeometry,
    roof,
    CARS
  );
  root.add(cars, stripe);
  let lineColours: string[] = [];
  let lineNumber: number | null = null;
  const paint = () => {
    body.color.set(
      lineNumber ? (lineColours[lineNumber - 1] ?? "#39424a") : "#39424a"
    );
  };

  const pos = Array.from({ length: CARS }, () => ({
    x: spring0(map.here[0]),
    y: spring0(map.here[1]),
    a: spring0(),
  }));
  let targets = pos.map(() => ({ x: map.here[0], y: map.here[1], a: 0 }));

  const update = (state: SceneState) => {
    const hovered = map.lines.find((l) => l.id === state.hovered);
    const line = hovered ?? map.lines.find((l) => l.id === state.active);
    const item = line && state.items.find((i) => i.id === line.id);
    const nextNumber = item?.line ?? null;
    if (nextNumber !== lineNumber) {
      lineNumber = nextNumber;
      paint();
    }
    if (!line) {
      targets = pos.map((_, i) => ({
        x: map.here[0] - i * (CAR.w + CAR.gap),
        y: map.here[1],
        a: 0,
      }));
      return;
    }
    const len = lengthOf(line.pts);
    let t = 1;
    if (!hovered) {
      // How far through this role's guide the scroll is.
      const roles = state.items.filter((item) => item.id.startsWith("role:"));
      const i = roles.findIndex((item) => item.id === line.id);
      if (i >= 0) t = clamp(state.progress * roles.length - i, 0, 1);
    }
    const head = CARS * (CAR.w + CAR.gap);
    targets = pos.map((_, i) => {
      const d = Math.min(len, head + t * Math.max(0, len - head));
      const p = along(line.pts, d - CAR.w / 2 - i * (CAR.w + CAR.gap));
      return { x: p.x, y: p.y, a: p.angle };
    });
  };

  const m = new Matrix4();
  const q = new Quaternion();
  const e = new Euler();
  const v = new Vector3();
  const one = new Vector3(1, 1, 1);
  const place = () => {
    pos.forEach((p, i) => {
      // Tipped back so the roof shows, then turned along the track; it runs
      // just under the line, clear of the line's label above it.
      e.set(0.6, 0, p.a.x, "ZYX");
      q.setFromEuler(e);
      v.set(
        p.x.x + Math.sin(p.a.x) * TRAIN_DROP,
        -p.y.x - Math.cos(p.a.x) * TRAIN_DROP,
        6
      );
      m.compose(v, q, one);
      cars.setMatrixAt(i, m);
      stripe.setMatrixAt(i, m);
    });
    cars.instanceMatrix.needsUpdate = true;
    stripe.instanceMatrix.needsUpdate = true;
  };
  place();

  return {
    root,
    camera: view.camera,
    frame(_delta, width, height) {
      view.fit(width, height);
      let moving = false;
      pos.forEach((p, i) => {
        const target = targets[i];
        if (!target) return;
        moving = step(p.x, target.x, 0.06, 0.8) || moving;
        moving = step(p.y, target.y, 0.06, 0.8) || moving;
        moving = step(p.a, target.a, 0.08, 0.78) || moving;
      });
      place();
      return moving;
    },
    bind() {
      update(sceneStore.getState());
      return all(
        sceneStore.subscribe(update),
        themed((token) => {
          lineColours = Array.from({ length: 6 }, (_, i) =>
            token(`--color-line-${i + 1}`)
          );
          roof.color.set(token("--color-ink"));
          paint();
        })
      );
    },
  };
}

type MapStation = { id: string; x: number; y: number; lines: number[] };

function isStation(value: unknown): value is MapStation {
  if (typeof value !== "object" || value === null) return false;
  return (
    "id" in value &&
    typeof value.id === "string" &&
    "x" in value &&
    typeof value.x === "number" &&
    "y" in value &&
    typeof value.y === "number" &&
    "lines" in value &&
    Array.isArray(value.lines) &&
    value.lines.every((line) => typeof line === "number")
  );
}

function readStations(host: HTMLElement): MapStation[] {
  try {
    const parsed: unknown = JSON.parse(host.dataset.stations ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isStation) : [];
  } catch {
    return [];
  }
}

const POLE = { post: 44, r: 2.4, band: 5, gap: 1.5, cap: 14, lift: 14 };
const BANDS = 6;

/**
 * /projects: a station totem that rises over the station pointed at or
 * focused on the network map, ringed in the colour of every line calling
 * there and capped with the yellow sign. It slides from station to station
 * and sinks away when nothing is chosen; at rest it draws nothing new.
 */
export function createStationPole(host: HTMLElement): ViewObject {
  const width = Number(host.dataset.viewWidth) || 1344;
  const stations = readStations(host);
  const view = viewBoxCamera(width);
  const root = group();
  lights(root);
  const ink = standard({ metalness: 0.4 });
  const signal = standard({ roughness: 0.4, emissiveIntensity: 0.35 });
  const band = standard({ roughness: 0.35, metalness: 0.1 });
  const post = new Mesh(
    new CylinderGeometry(POLE.r, POLE.r + 0.6, POLE.post, 12),
    ink
  );
  post.position.y = POLE.post / 2;
  const bands = new InstancedMesh(
    new CylinderGeometry(POLE.r + 1.6, POLE.r + 1.6, POLE.band, 16),
    band,
    BANDS
  );
  const cap = new Mesh(new BoxGeometry(POLE.cap * 1.6, POLE.cap, 4), signal);
  cap.position.y = POLE.post + POLE.cap / 2 - 1;
  const pole = group(post, bands, cap);
  pole.position.z = 20;
  root.add(pole);

  const palette = Array.from({ length: LINE_COLOURS }, () => new Color());
  const place = new Matrix4();
  const at = new Vector3();
  const one = new Vector3(1, 1, 1);
  const still = new Quaternion();
  const x = spring0();
  const y = spring0();
  const rise = spring0();
  const turn = spring0();
  const target = { x: 0, y: 0, rise: 0, turn: 0 };
  let shown: MapStation | null = null;

  const paintBands = () => {
    const lines = shown?.lines ?? [];
    bands.count = Math.min(BANDS, lines.length);
    for (let i = 0; i < bands.count; i++) {
      at.set(0, POLE.post - POLE.cap * 0.2 - 6 - i * (POLE.band + POLE.gap), 0);
      place.compose(at, still, one);
      bands.setMatrixAt(i, place);
      const colour = palette[((lines[i] ?? 1) - 1) % LINE_COLOURS];
      if (colour) bands.setColorAt(i, colour);
    }
    bands.instanceMatrix.needsUpdate = true;
    if (bands.instanceColor) bands.instanceColor.needsUpdate = true;
  };

  const update = (state: SceneState) => {
    const id = state.hovered ?? state.focused ?? state.active;
    const station = stations.find((s) => s.id === id) ?? null;
    if (!station) {
      target.rise = 0;
      return;
    }
    const first = shown === null || rise.x < 0.05;
    if (station !== shown) {
      shown = station;
      paintBands();
      target.turn += Math.PI * 2;
    }
    target.x = station.x;
    target.y = -station.y + POLE.lift;
    target.rise = 1;
    if (first) {
      // Rise where it is chosen rather than sliding in from the last one.
      x.x = target.x;
      y.x = target.y;
      turn.x = target.turn;
    }
  };

  return {
    root,
    camera: view.camera,
    frame(_delta, w, h) {
      view.fit(w, h);
      // Every spring steps each frame; none short-circuits the others.
      const sliding = step(x, target.x, 0.06, 0.82);
      const lifting = step(y, target.y, 0.06, 0.82);
      const rising = step(rise, target.rise, 0.08, 0.78);
      const turning = step(turn, target.turn, 0.03, 0.86);
      const moving = sliding || lifting || rising || turning;
      const s = Math.max(0.001, rise.x);
      pole.position.x = x.x;
      pole.position.y = y.x;
      pole.scale.set(s, s, s);
      pole.rotation.set(0, turn.x + 0.4, 0);
      pole.visible = rise.x > 0.01;
      return moving;
    },
    bind() {
      update(sceneStore.getState());
      return all(
        sceneStore.subscribe(update),
        themed((token) => {
          ink.color.set(token("--color-ink"));
          signal.color.set(token("--color-signal"));
          signal.emissive.set(token("--color-signal"));
          for (let i = 0; i < palette.length; i++) {
            palette[i]?.set(token(`--color-line-${i + 1}`));
          }
          paintBands();
        })
      );
    },
  };
}
