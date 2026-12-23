import { liftAngle, liftPoint, meniscus } from "@/flavors/ebru/lib/lift";
import {
  BackSide,
  BoxGeometry,
  CanvasTexture,
  DirectionalLight,
  FrontSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
  type BufferGeometry,
} from "three";

import { tokenColor } from "@/lib/scene/colors";

/** The tray's inside, metres: a little wider than deep, as a marbler's is. */
const TRAY_W = 1.34;
const TRAY_D = 1.0;
const WALL = 0.055;
const WALL_H = 0.12;
/** The size stands this high in the tray, and climbs each wall so far. */
const SIZE_Y = 0.085;
const CLIMB = 0.012;
const CLIMB_WIDTH = 0.035;
/** The sheet: square, as the book keeps it. */
const SHEET = 0.86;

/**
 * The pull in true perspective: the marbler's tray seen at an angle from
 * the bench, the size standing in it with its meniscus up each wall, and
 * the sheet, printed underneath with the project's own pattern (the
 * painted plate), lifted by its near edge so the painted side turns up
 * to face the reader. Plain three.js on its own
 * small canvas, drawn only on demand: nothing runs while the lift is
 * still. Built materials end in three's colour-space conversion.
 */
export function createLiftWorld(
  canvas: HTMLCanvasElement,
  source: HTMLCanvasElement
) {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 4 / 3, 0.1, 20);
  camera.position.set(0.34, 1.78, 2.5);
  camera.lookAt(0, 0.3, -0.05);

  const sky = new HemisphereLight(0xffffff, 0x8a7a60, 1.25);
  const sun = new DirectionalLight(0xfff3dc, 2.1);
  // The window at the upper left, as on every page of the book.
  sun.position.set(-1.6, 2.6, 0.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512);
  sun.shadow.camera.left = -1;
  sun.shadow.camera.right = 1;
  sun.shadow.camera.top = 1;
  sun.shadow.camera.bottom = -1;
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.002;
  sun.shadow.normalBias = 0.01;
  scene.add(sky, sun);

  const geometries: BufferGeometry[] = [];
  const keep = <T extends BufferGeometry>(g: T) => {
    geometries.push(g);
    return g;
  };

  // The tray: a base and four walls in one material.
  const wood = new MeshStandardMaterial({ roughness: 0.7, metalness: 0.05 });
  const tray = new Group();
  const base = new Mesh(
    keep(new BoxGeometry(TRAY_W + WALL * 2, 0.04, TRAY_D + WALL * 2)),
    wood
  );
  base.position.y = -0.02;
  base.receiveShadow = true;
  tray.add(base);
  const walls: [number, number, number, number][] = [
    [0, -(TRAY_D + WALL) / 2, TRAY_W + WALL * 2, WALL],
    [0, (TRAY_D + WALL) / 2, TRAY_W + WALL * 2, WALL],
    [-(TRAY_W + WALL) / 2, 0, WALL, TRAY_D],
    [(TRAY_W + WALL) / 2, 0, WALL, TRAY_D],
  ];
  for (const [x, z, w, d] of walls) {
    const wall = new Mesh(keep(new BoxGeometry(w, WALL_H, d)), wood);
    wall.position.set(x, WALL_H / 2, z);
    wall.castShadow = true;
    wall.receiveShadow = true;
    tray.add(wall);
  }
  scene.add(tray);

  // The size: a glossy surface that climbs each wall it meets.
  const sizeGeo = keep(new PlaneGeometry(TRAY_W, TRAY_D, 64, 48));
  sizeGeo.rotateX(-Math.PI / 2);
  {
    const pos = sizeGeo.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dx = TRAY_W / 2 - Math.abs(x);
      const dz = TRAY_D / 2 - Math.abs(z);
      const up = Math.max(meniscus(dx, CLIMB_WIDTH), meniscus(dz, CLIMB_WIDTH));
      pos.setY(i, SIZE_Y + CLIMB * up);
    }
    sizeGeo.computeVertexNormals();
  }
  const sizeMat = new MeshStandardMaterial({ roughness: 0.18, metalness: 0 });
  const size = new Mesh(sizeGeo, sizeMat);
  size.receiveShadow = true;
  scene.add(size);

  // The sheet: the pattern is on its underside, the side that lay on the
  // size, so it shows once the near edge is peeled up and back toward the
  // reader; its top is plain paper.
  const sheetGeo = keep(new PlaneGeometry(SHEET, SHEET, 36, 36));
  sheetGeo.rotateX(-Math.PI / 2);
  const flatZ = new Float32Array(sheetGeo.getAttribute("position").count);
  {
    const pos = sheetGeo.getAttribute("position");
    for (let i = 0; i < pos.count; i++) flatZ[i] = pos.getZ(i);
  }
  const texture = new CanvasTexture(source);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  // The underside is seen from below: mirror the painting back to how the
  // book shows it.
  texture.repeat.set(-1, 1);
  texture.offset.set(1, 0);
  const face = new MeshStandardMaterial({
    map: texture,
    side: BackSide,
    roughness: 0.85,
  });
  const back = new MeshStandardMaterial({ side: FrontSide, roughness: 0.95 });
  const sheet = new Group();
  const front = new Mesh(sheetGeo, face);
  const rear = new Mesh(sheetGeo, back);
  front.castShadow = true;
  rear.castShadow = true;
  sheet.add(front, rear);
  sheet.position.set(0, SIZE_Y + CLIMB * 0.05 + 0.002, 0.08);
  scene.add(sheet);

  const out: [number, number] = [0, 0];
  let lifted = -1;

  function setLift(t: number) {
    if (Math.abs(t - lifted) < 1e-4) return;
    lifted = t;
    const pos = sheetGeo.getAttribute("position");
    const normal = sheetGeo.getAttribute("normal");
    for (let i = 0; i < pos.count; i++) {
      const z = flatZ[i] ?? 0;
      liftPoint(z, SHEET, t, out);
      pos.setZ(i, out[0]);
      pos.setY(i, out[1]);
      // The paper turns about x only: its normal follows the angle.
      const a = liftAngle(z, SHEET, t);
      normal.setXYZ(i, 0, Math.cos(a), -Math.sin(a));
    }
    pos.needsUpdate = true;
    normal.needsUpdate = true;
  }

  function setColors() {
    wood.color.set(tokenColor("--color-lift-tray", "#6e5638"));
    sizeMat.color.set(tokenColor("--color-size", "#e7e0d0"));
    back.color.set(tokenColor("--color-ticket", "#fbf7ee"));
  }

  function resize(width: number, height: number) {
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function sourceChanged() {
    texture.needsUpdate = true;
  }

  function render() {
    renderer.render(scene, camera);
  }

  function dispose() {
    for (const g of geometries) g.dispose();
    wood.dispose();
    sizeMat.dispose();
    face.dispose();
    back.dispose();
    texture.dispose();
    renderer.dispose();
  }

  setColors();
  setLift(0);
  return { setLift, setColors, resize, sourceChanged, render, dispose };
}

export type LiftWorld = ReturnType<typeof createLiftWorld>;
