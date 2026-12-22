/**
 * Where the camera stands for each page, and how the unit is shown there.
 * No three.js: the poster projects with the same numbers (`project`), so
 * the drawing and the first 3D frame line up.
 */
export type SceneRoute = "home" | "projects" | "project" | "about" | "notfound";

export type Pose = {
  /** Camera bearing round the unit, radians; 0 looks from the front. */
  azimuth: number;
  /** Camera height, radians above the plate. */
  elevation: number;
  /** Camera distance from the target. */
  distance: number;
  /** The point looked at; y lifts with the exploded stack. */
  target: readonly [number, number, number];
  fov: number;
  /** Opened up into its layers, 0 to 1. */
  explode: number;
  /** The slot's width over height; the poster is drawn at this aspect. */
  aspect: number;
  /** The display shows a program, or no signal. */
  signal: boolean;
};

const hero: Pose = {
  azimuth: -0.5,
  elevation: 0.62,
  distance: 8.1,
  target: [0.02, 0.05, 0.08],
  fov: 22,
  explode: 0,
  aspect: 3 / 2,
  signal: true,
};

export const poses: Record<SceneRoute, Pose> = {
  home: hero,
  // The configurator: the unit fills a stage a little wider than tall.
  projects: {
    ...hero,
    azimuth: -0.3,
    elevation: 0.9,
    distance: 9.7,
    aspect: 6 / 5,
  },
  // The product page's stage, tall: the same as its "front" view.
  project: {
    ...hero,
    azimuth: 0.42,
    elevation: 0.7,
    distance: 14,
    aspect: 4 / 5,
  },
  about: {
    ...hero,
    azimuth: -0.62,
    elevation: 0.42,
    // Far enough, and the look-at low and to the left enough, that the
    // open stack and the whole of its floor shadow sit inside the square.
    distance: 11.8,
    target: [-0.15, 0.75, 0],
    explode: 1,
    aspect: 1,
  },
  // The empty configurator: the projects stage's shape, from the side.
  notfound: {
    ...hero,
    azimuth: 0.7,
    elevation: 0.62,
    distance: 9.9,
    aspect: 6 / 5,
    signal: false,
  },
};

/**
 * The project page's views: the unit re-poses for each part of the page,
 * as a hardware product page turns the product to the feature it is
 * describing. Each frames one part; the leader on the page runs from that
 * part to its text. The slot fills a tall stage, so these are drawn at the
 * stage's shape and the live camera pulls back when the stage is narrower.
 */
export type ViewId =
  | "front"
  | "display"
  | "dial"
  | "keys"
  | "faders"
  | "board"
  | "ports"
  | "underside";

const stage: Pose = { ...hero, aspect: 4 / 5 };

export const views: Record<ViewId, Pose> = {
  front: { ...stage, azimuth: 0.42, elevation: 0.7, distance: 14 },
  display: {
    ...stage,
    azimuth: -0.18,
    elevation: 1.02,
    distance: 6.6,
    target: [-0.5, 0.25, -0.35],
  },
  dial: {
    ...stage,
    azimuth: 0.62,
    elevation: 0.74,
    distance: 5.8,
    target: [0.85, 0.3, -0.25],
  },
  keys: {
    ...stage,
    azimuth: -0.42,
    elevation: 0.6,
    distance: 6.6,
    target: [-0.45, 0.25, 0.25],
  },
  faders: {
    ...stage,
    azimuth: 0.18,
    elevation: 0.88,
    distance: 6,
    target: [0.5, 0.25, 0.6],
  },
  board: {
    ...stage,
    azimuth: -0.55,
    elevation: 0.5,
    distance: 12.4,
    target: [-0.1, 0.62, 0],
    explode: 0.62,
  },
  ports: {
    ...stage,
    azimuth: 0.3,
    elevation: 0.16,
    distance: 6.2,
    target: [0.55, 0.12, 0.7],
  },
  underside: {
    ...stage,
    azimuth: 0.5,
    elevation: -0.72,
    distance: 9.6,
    target: [0.05, 0.05, 0],
  },
};

export const isViewId = (value: string): value is ViewId =>
  Object.prototype.hasOwnProperty.call(views, value);

export const isSceneRoute = (route: string): route is SceneRoute =>
  Object.prototype.hasOwnProperty.call(poses, route);

/** The shared store holds any edition's route; this narrows it to ours. */
export const poseFor = (route: string): Pose =>
  isSceneRoute(route) ? poses[route] : poses.home;

type Vec = readonly [number, number, number];

/** The camera's eye for a pose. */
export function eyeOf(pose: Pose): [number, number, number] {
  const [tx, ty, tz] = pose.target;
  const c = Math.cos(pose.elevation);
  return [
    tx + pose.distance * Math.sin(pose.azimuth) * c,
    ty + pose.distance * Math.sin(pose.elevation),
    tz + pose.distance * Math.cos(pose.azimuth) * c,
  ];
}

const sub = (a: Vec, b: Vec): [number, number, number] => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): [number, number, number] => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (a: Vec): [number, number, number] => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/**
 * A projector for one pose: world point to the slot, as fractions 0..1
 * from the top left, plus its depth (larger is further). The same
 * look-at and perspective a three.js camera with this fov and aspect uses.
 */
export function projector(pose: Pose) {
  const eye = eyeOf(pose);
  const forward = norm(sub(pose.target, eye));
  const right = norm(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const t = Math.tan((pose.fov * Math.PI) / 360);
  return (p: Vec) => {
    const v = sub(p, eye);
    const depth = dot(v, forward);
    const x = dot(v, right) / (depth * t * pose.aspect);
    const y = dot(v, up) / (depth * t);
    return { x: (x + 1) / 2, y: (1 - y) / 2, depth };
  };
}
