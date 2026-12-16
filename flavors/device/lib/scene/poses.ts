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
  projects: { ...hero, azimuth: -0.28, elevation: 0.86, distance: 7.9 },
  project: { ...hero, azimuth: 0.42, elevation: 0.7, distance: 8.1 },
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
  notfound: { ...hero, azimuth: 0.7, elevation: 0.5, signal: false },
};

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
