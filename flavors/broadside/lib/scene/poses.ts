/**
 * The sheet's route states. No three.js here, so the poster and the loader
 * read the same numbers the scene uses.
 */
/** The scene camera's vertical field of view, degrees. */
export const FOV = 30;
/** The room kept beside the sheet, across, for its lean and travel. */
export const FRAME_MARGIN = 1.22;
/**
 * The CSS perspective that matches the camera, as a multiple of the slot's
 * height: the camera sits this many slot heights from the plane it frames.
 */
export const PERSPECTIVE = 1 / (2 * Math.tan((FOV / 2) * (Math.PI / 180)));

export type SceneRoute =
  "home" | "projects" | "project" | "about" | "cover" | "notfound";

export type Pose = {
  /** Turn of the sheet about its vertical axis, radians. */
  yaw: number;
  /** Lean of the sheet's head away from the viewer, radians. */
  pitch: number;
  /** Resting curl of the foot, as 1 over the radius of the roll. */
  curl: number;
  /** Fit: how much of the slot the sheet fills, 0..1. */
  fill: number;
};

export const poses: Record<SceneRoute, Pose> = {
  home: { yaw: -0.22, pitch: 0.08, curl: 0.35, fill: 0.9 },
  projects: { yaw: -0.16, pitch: 0.06, curl: 0.28, fill: 0.9 },
  project: { yaw: -0.12, pitch: 0.05, curl: 0.2, fill: 0.92 },
  about: { yaw: 0.18, pitch: 0.06, curl: 0.3, fill: 0.9 },
  /** The cover's fan beside the name: the run held as About holds it. */
  cover: { yaw: 0.18, pitch: 0.06, curl: 0.3, fill: 0.9 },
  notfound: { yaw: 0.35, pitch: 0.14, curl: 1.1, fill: 0.86 },
};

export const isSceneRoute = (route: string): route is SceneRoute =>
  Object.prototype.hasOwnProperty.call(poses, route);

/** The shared store holds any edition's route; this narrows it to ours. */
export const poseFor = (route: string): Pose =>
  isSceneRoute(route) ? poses[route] : poses.home;
