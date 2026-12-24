import * as React from "react";
import { sideOf, type Material } from "@/flavors/enfilade/lib/gallery";
import {
  pieceDepth,
  silhouette,
  workHeight,
  workTurn,
} from "@/flavors/enfilade/lib/scene/forms";
import {
  bayCentre,
  copyEye,
  eyeAt,
  fitFov,
  HALL,
  orbitInto,
  parsePlan,
  plinthAt,
  vantage,
  walkEase,
  walkPoint,
  walkSeconds,
  workOf,
  type Eye,
  type Plan,
  type Station,
  type Vantage,
} from "@/flavors/enfilade/lib/scene/hall";
import { currentAngle, onOrbit } from "@/flavors/enfilade/lib/scene/orbit";
import {
  currentDrag,
  currentStop,
  onDrag,
  onStop,
} from "@/flavors/enfilade/lib/scene/walk";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  EdgesGeometry,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  SpotLight,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  type Material as ThreeMaterial,
  type WebGLRenderer,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { kick, motionOn, settle, tween } from "@/lib/scene/clock";
import { tokenColor, watchTheme } from "@/lib/scene/colors";
import { useSceneSlot } from "@/lib/scene/session";
import { input, sceneStore, type Tier } from "@/lib/scene/store";
import { SceneMonitor } from "@/components/semantic/scene/scene-monitor";

const W = HALL.width / 2;
const MATERIALS: readonly Material[] = ["bronze", "plaster", "basalt", "frame"];
const WALL = 0.3;
const WHITE = new Color(0xffffff);

/** A soft vertical or radial ramp, for beams, pools and contact shadows. */
function rampTexture(kind: "beam" | "pool" | "shadow") {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const g = canvas.getContext("2d");
  if (g) {
    const grad =
      kind === "beam"
        ? g.createLinearGradient(0, 0, 0, 128)
        : g.createRadialGradient(64, 64, 0, 64, 64, 64);
    if (kind === "beam") {
      grad.addColorStop(0, "rgba(255,255,255,0.9)");
      grad.addColorStop(0.55, "rgba(255,255,255,0.22)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
    } else if (kind === "pool") {
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.45, "rgba(255,255,255,0.42)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
    } else {
      grad.addColorStop(0.2, "rgba(0,0,0,1)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    if (kind === "beam") {
      // Feather the sides too, so a beam is a haze, not a pane of glass.
      const edge = g.createLinearGradient(0, 0, 128, 0);
      edge.addColorStop(0, "rgba(255,255,255,0)");
      edge.addColorStop(0.5, "rgba(255,255,255,1)");
      edge.addColorStop(1, "rgba(255,255,255,0)");
      g.globalCompositeOperation = "destination-in";
      g.fillStyle = edge;
      g.fillRect(0, 0, 128, 128);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const box = (
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number
) => new BoxGeometry(w, h, d).translate(x, y, z);

/** Floor, walls with their doorways, ceiling and the laylights, merged by material. */
function architecture(bays: number) {
  const front = HALL.bay / 2;
  const back = bayCentre(bays - 1) - HALL.bay / 2;
  const length = front - back;
  const mid = (front + back) / 2;
  const H = HALL.height;
  const door = HALL.door.width / 2;
  const doorH = HALL.door.height;

  const floor = new PlaneGeometry(HALL.width, length)
    .rotateX(-Math.PI / 2)
    .translate(0, 0, mid);
  const ceiling = new PlaneGeometry(HALL.width, length)
    .rotateX(Math.PI / 2)
    .translate(0, H, mid);

  const walls: BufferGeometry[] = [
    box(WALL, H, length, -W - WALL / 2, H / 2, mid),
    box(WALL, H, length, W + WALL / 2, H / 2, mid),
    box(HALL.width, H, WALL, 0, H / 2, back - WALL / 2),
  ];
  const laylights: BufferGeometry[] = [];
  const lintels: BufferGeometry[] = [];
  for (let i = 0; i < bays; i++) {
    const z = bayCentre(i) + HALL.bay / 2;
    if (i > 0) {
      const side = W - door;
      walls.push(
        box(side, H, WALL, -door - side / 2, H / 2, z),
        box(side, H, WALL, door + side / 2, H / 2, z)
      );
      lintels.push(
        box(HALL.door.width, H - doorH, WALL, 0, doorH + (H - doorH) / 2, z)
      );
    }
    laylights.push(
      new PlaneGeometry(3.2, 4.6)
        .rotateX(Math.PI / 2)
        .translate(0, H - 0.02, bayCentre(i))
    );
  }
  const merged = {
    floor,
    ceiling,
    walls: mergeGeometries(walls),
    laylights: mergeGeometries(laylights),
    // A hall of one bay has no doorway, so nothing to merge.
    lintels: lintels.length > 0 ? mergeGeometries(lintels) : null,
  };
  for (const part of [...walls, ...laylights, ...lintels]) part.dispose();
  return merged;
}

/** How far the oldest work's cast turns toward verdigris. */
/**
 * How far the oldest cast weathers toward verdigris, by day and after
 * hours: under the night key a face reads paler, so it weathers further to
 * read as far as the drawn plate's 40 per cent.
 */
const PATINA = [0.4, 0.5] satisfies [number, number];

/** The notches in a plinth: size, spacing and how far under its top, in metres. */
const NOTCH = {
  width: 0.024,
  height: 0.11,
  depth: 0.008,
  step: 0.064,
  drop: 0.1,
};
/** The plinth's four faces, as outward directions on the floor. */
const NOTCH_FACES: readonly (readonly [number, number])[] = [
  [0, 1],
  [0, -1],
  [1, 0],
  [-1, 0],
];

/** One work's pieces, extruded from the same silhouettes the plates draw. */
function workGeometry(
  form: Parameters<typeof silhouette>[0],
  height: number,
  tools: number
) {
  const h = workHeight(height);
  const pieces: BufferGeometry[] = [];
  for (const shape of silhouette(form, h, tools)) {
    const depth = pieceDepth(form, shape);
    if (shape.kind === "disc") {
      if (shape.hole !== undefined) {
        const tube = (shape.r - shape.hole) / 2;
        pieces.push(
          new TorusGeometry(shape.r - tube, tube, 32, 128).translate(
            shape.cx,
            shape.cy,
            0
          )
        );
      } else {
        pieces.push(
          new SphereGeometry(shape.r, 64, 32).translate(shape.cx, shape.cy, 0)
        );
      }
      continue;
    }
    const outline = new Shape();
    shape.points.forEach(([x, y], i) => {
      if (i === 0) outline.moveTo(x, y);
      else outline.lineTo(x, y);
    });
    outline.closePath();
    pieces.push(
      new ExtrudeGeometry(outline, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
        curveSegments: 48,
      }).translate(0, 0, -depth / 2)
    );
  }
  // Every piece arrives with its own normals, smooth round a torus or a
  // sphere and crisp at an extrusion's edges. Recomputing them after the
  // merge (on unindexed triangles) would flatten every facet and band the
  // ring in steps, so they are kept as made.
  const merged = mergeGeometries(
    pieces.map((piece) => (piece.index ? piece.toNonIndexed() : piece))
  );
  for (const piece of pieces) piece.dispose();
  return merged;
}

/** Flat quads with a per-vertex colour, for every beam or pool in one draw. */
function quads(count: number) {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(count * 12), 3)
  );
  geometry.setAttribute(
    "uv",
    new BufferAttribute(new Float32Array(count * 8), 2)
  );
  geometry.setAttribute(
    "color",
    new BufferAttribute(new Float32Array(count * 12), 3)
  );
  const index: number[] = [];
  for (let i = 0; i < count; i++) {
    const o = i * 4;
    index.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  geometry.setIndex(index);
  return geometry;
}

type Theme = {
  dark: boolean;
  wall: Color;
  floor: Color;
  ceiling: Color;
  plinth: Color;
  spot: Color;
  key: Color;
  fill: Color;
  /** What age turns a cast toward, and the colour of a plinth's notches. */
  verdigris: Color;
  notch: Color;
  materials: Record<Material, Color>;
};

function readTheme(): Theme {
  const c = (token: string) => new Color(tokenColor(token));
  return {
    dark: document.documentElement.dataset.theme === "dark",
    wall: c("--color-scene-wall"),
    floor: c("--color-scene-floor"),
    ceiling: c("--color-scene-ceiling"),
    plinth: c("--color-scene-plinth"),
    spot: c("--color-scene-spot"),
    key: c("--color-scene-key"),
    fill: c("--color-scene-fill"),
    verdigris: c("--color-scene-verdigris"),
    notch: c("--color-scene-notch"),
    materials: {
      bronze: c("--color-scene-bronze"),
      plaster: c("--color-scene-plaster"),
      basalt: c("--color-scene-basalt"),
      frame: c("--color-scene-frame"),
    },
  };
}

/** Damps `state.value` toward `target`; true while it still moves. */
function approach(
  state: { value: number },
  target: number,
  rate: number,
  dt: number
) {
  const d = target - state.value;
  if (Math.abs(d) < 1e-4) {
    state.value = target;
    return false;
  }
  state.value += d * (1 - Math.pow(1 - rate, dt * 60));
  return true;
}

/**
 * The station the page asks for: the entrance on home, the walk down the
 * rooms on the works index, a work (orbited, see `frame`), the empty bay.
 */
function stationFor(route: string, plan: Plan): Station {
  const bays = Math.max(1, plan.works.length);
  if (route === "notfound") return { kind: "empty", bays };
  if (route === "project" && plan.focus > 0) {
    return { kind: "work", n: plan.focus, side: sideOf(plan.focus) };
  }
  if (route === "projects") {
    const stop = currentStop();
    if (stop === "exit") return { kind: "exit", bays };
    if (typeof stop === "number" && stop <= plan.works.length) {
      return { kind: "work", n: stop, side: sideOf(stop) };
    }
  }
  if (route === "home") return { kind: "foyer" };
  return { kind: "entrance" };
}

/** Which work the key light picks out. */
/** Whether the walk stands at the door (its first stop). */
const atEntrance = () => currentStop() === "entrance";

function focusFor(route: string, plan: Plan, hovered: string | null) {
  const pointed = workOf(hovered);
  if (pointed !== null && pointed <= plan.works.length) return pointed;
  if (route === "project") return plan.focus;
  if (route === "projects") {
    const stop = currentStop();
    return typeof stop === "number" ? stop : 0;
  }
  return 0;
}

function createGallery(onDriven: (driven: boolean) => void) {
  const root = new Group();
  let theme = readTheme();

  // Matte surfaces take the cheap Lambert model: limewash, oak and plaster
  // have no highlight worth a physically based shader on a full-window
  // canvas. Only the bronze is metal.
  const wallMat = new MeshLambertMaterial();
  const floorMat = new MeshLambertMaterial();
  const ceilingMat = new MeshLambertMaterial();
  const laylightMat = new MeshBasicMaterial();
  const plinthMat = new MeshLambertMaterial();
  /* The notches cut in a plinth's faces, one per tool in the stack. */
  const notchMat = new MeshLambertMaterial();
  const workMats: Record<Material, MeshLambertMaterial | MeshStandardMaterial> =
    {
      bronze: new MeshStandardMaterial({ metalness: 0.82, roughness: 0.36 }),
      plaster: new MeshLambertMaterial(),
      basalt: new MeshStandardMaterial({ metalness: 0.05, roughness: 0.62 }),
      frame: new MeshLambertMaterial({
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    };
  const frameLines = new LineBasicMaterial();
  /* After hours, the doorways' reveals and the foot of every wall catch a
     little of the spot, so the architecture reads in the dark. */
  const revealLines = new LineBasicMaterial({ transparent: true });
  const textures = {
    beam: rampTexture("beam"),
    pool: rampTexture("pool"),
    shadow: rampTexture("shadow"),
  };
  const beamMat = new MeshBasicMaterial({
    map: textures.beam,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
  /*
   * A beam is two crossed planes, so it reads from any side; a plane seen
   * edge on would squeeze its whole glow into one bright line down the work
   * (the seam). Each plane fades as it turns edge on to the eye, by its own
   * axis (an attribute, per quad), so only the planes facing the eye glow.
   */
  beamMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec3 axis;\nvarying float vFacing;"
      )
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvFacing = smoothstep(0.25, 0.8, abs(dot(normalize(normalMatrix * axis), normalize(-mvPosition.xyz))));"
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vFacing;")
      .replace(
        "#include <opaque_fragment>",
        "outgoingLight *= vFacing;\n#include <opaque_fragment>"
      );
  };
  beamMat.customProgramCacheKey = () => "enfilade-beam";
  const poolMat = new MeshBasicMaterial({
    map: textures.pool,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const shadowMat = new MeshBasicMaterial({
    map: textures.shadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.5,
    color: 0x000000,
  });

  const hemi = new HemisphereLight(0xffffff, 0x000000, 1);
  const key = new SpotLight(0xffffff, 0, 0, 0.4, 0.7, 1);
  key.shadow.mapSize.set(1024, 1024);
  // Bias pushed past the acne a curved rim and a plinth's top showed, and
  // the shadow camera held to the few metres round the lit work, so the
  // map's texels are spent where the shadow falls.
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.05;
  key.shadow.camera.near = 1.5;
  key.shadow.camera.far = 6.5;
  const fills = [
    new SpotLight(0xffffff, 0, 0, 0.42, 0.8, 1),
    new SpotLight(0xffffff, 0, 0, 0.42, 0.8, 1),
  ];
  root.add(hemi, key, key.target);
  for (const fill of fills) root.add(fill, fill.target);

  // Built per plan: the hall's length and its works.
  const built = new Group();
  root.add(built);
  let signature = "";
  let works: { n: number; x: number; z: number; object: Object3D }[] = [];
  /** Each work's own cast: its material's colour, weathered by its patina. */
  let casts: {
    mat: MeshLambertMaterial | MeshStandardMaterial;
    material: Material;
    patina: number;
  }[] = [];
  let beams: Mesh | null = null;
  let pools: Mesh | null = null;
  const disposables: { dispose: () => void }[] = [];

  function build(plan: Plan) {
    for (const item of disposables.splice(0)) item.dispose();
    built.clear();
    works = [];
    casts = [];
    const bays = Math.max(1, plan.works.length) + 1;
    const arch = architecture(bays);
    const floor = new Mesh(arch.floor, floorMat);
    floor.receiveShadow = true;
    const ceiling = new Mesh(arch.ceiling, ceilingMat);
    ceiling.name = "ceiling";
    const walls = new Mesh(arch.walls, wallMat);
    walls.receiveShadow = true;
    walls.name = "walls";
    const laylights = new Mesh(arch.laylights, laylightMat);
    laylights.name = "ceiling";
    const revealGeo = new EdgesGeometry(arch.walls, 30);
    const reveals = new LineSegments(revealGeo, revealLines);
    reveals.name = "reveals";
    built.add(floor, ceiling, walls, laylights, reveals);
    disposables.push(
      arch.floor,
      arch.ceiling,
      arch.walls,
      arch.laylights,
      revealGeo
    );
    if (arch.lintels) {
      const lintels = new Mesh(arch.lintels, wallMat);
      lintels.name = "ceiling";
      built.add(lintels);
      disposables.push(arch.lintels);
    }

    const plinths: BufferGeometry[] = [];
    const notches: BufferGeometry[] = [];
    const labels: BufferGeometry[] = [];
    const shadows: BufferGeometry[] = [];
    const pw = HALL.plinth.width;
    const ph = HALL.plinth.height;
    const slots = plan.works.length + 1;
    beams = new Mesh(quads(slots * 2), beamMat);
    pools = new Mesh(quads(slots), poolMat);
    beams.frustumCulled = false;
    pools.frustumCulled = false;
    const beamAxis = new BufferAttribute(new Float32Array(slots * 2 * 12), 3);
    beams.geometry.setAttribute("axis", beamAxis);
    const beamPos = beams.geometry.getAttribute("position");
    const beamUv = beams.geometry.getAttribute("uv");
    const poolPos = pools.geometry.getAttribute("position");
    const poolUv = pools.geometry.getAttribute("uv");

    const place = (n: number) => {
      const side = sideOf(n);
      const { x, z } = plinthAt(n, side);
      plinths.push(box(pw, ph, pw, x, ph / 2, z));
      labels.push(box(0.012, 0.17, 0.26, side * (W - 0.006), 1.42, z + 1.38));
      shadows.push(
        new PlaneGeometry(1.15, 1.15)
          .rotateX(-Math.PI / 2)
          .translate(x, 0.004, z)
      );
      // Two crossed quads make the beam read from any side.
      const i = n - 1;
      const top = HALL.height - 0.05;
      const spread = 1.05;
      for (let q = 0; q < 2; q++) {
        const o = (i * 2 + q) * 4;
        const dx = q === 0 ? 1 : 0;
        const dz = q === 0 ? 0 : 1;
        beamPos.setXYZ(o, x - dx * 0.07, top, z - dz * 0.07);
        beamPos.setXYZ(o + 1, x + dx * 0.07, top, z + dz * 0.07);
        beamPos.setXYZ(o + 2, x + dx * spread, 0.02, z + dz * spread);
        beamPos.setXYZ(o + 3, x - dx * spread, 0.02, z - dz * spread);
        // The plane's own facing: across the hall (z) or along it (x).
        for (let v = 0; v < 4; v++) beamAxis.setXYZ(o + v, dz, 0, dx);
        beamUv.setXY(o, 0, 0);
        beamUv.setXY(o + 1, 1, 0);
        beamUv.setXY(o + 2, 1, 1);
        beamUv.setXY(o + 3, 0, 1);
      }
      const p = i * 4;
      const r = 1.35;
      poolPos.setXYZ(p, x - r, 0.006, z - r);
      poolPos.setXYZ(p + 1, x + r, 0.006, z - r);
      poolPos.setXYZ(p + 2, x + r, 0.006, z + r);
      poolPos.setXYZ(p + 3, x - r, 0.006, z + r);
      poolUv.setXY(p, 0, 0);
      poolUv.setXY(p + 1, 1, 0);
      poolUv.setXY(p + 2, 1, 1);
      poolUv.setXY(p + 3, 0, 1);
      return { side, x, z };
    };

    plan.works.forEach((work, i) => {
      const n = i + 1;
      const { side, x, z } = place(n);
      // A notch per tool, cut in a row under the plinth's top on all four
      // faces, so the count reads from wherever the work is seen.
      for (const [nx, nz] of NOTCH_FACES) {
        for (let k = 0; k < work.tools; k++) {
          const along = (k - (work.tools - 1) / 2) * NOTCH.step;
          notches.push(
            box(
              nz === 0 ? NOTCH.depth : NOTCH.width,
              NOTCH.height,
              nx === 0 ? NOTCH.depth : NOTCH.width,
              x + nx * (pw / 2) + (nx === 0 ? along : 0),
              ph - NOTCH.drop,
              z + nz * (pw / 2) + (nz === 0 ? along : 0)
            )
          );
        }
      }
      const geometry = workGeometry(work.form, work.height, work.tools);
      disposables.push(geometry);
      const group = new Group();
      group.position.set(x, ph, z);
      // Turned a little toward the visitor's side of the bay.
      group.rotation.y = workTurn(side);
      if (work.material === "frame") {
        const edges = new EdgesGeometry(geometry, 28);
        disposables.push(edges);
        group.add(new LineSegments(edges, frameLines));
      }
      const cast = workMats[work.material].clone();
      disposables.push(cast);
      casts.push({ mat: cast, material: work.material, patina: work.patina });
      const mesh = new Mesh(geometry, cast);
      mesh.castShadow = work.material !== "frame";
      group.add(mesh);
      built.add(group);
      works.push({ n, x, z, object: group });
    });
    // The empty bay past the last work: a plinth waiting.
    place(slots);

    if (notches.length > 0) {
      const notchGeo = mergeGeometries(notches);
      for (const g of notches) g.dispose();
      built.add(new Mesh(notchGeo, notchMat));
      disposables.push(notchGeo);
    }
    const plinthGeo = mergeGeometries(plinths);
    const labelGeo = mergeGeometries(labels);
    const shadowGeo = mergeGeometries(shadows);
    for (const g of [...plinths, ...labels, ...shadows]) g.dispose();
    const plinthMesh = new Mesh(plinthGeo, plinthMat);
    // A plinth casts its shadow on the floor but takes none on itself: its
    // own faces only ever shadowed themselves, in jagged steps.
    plinthMesh.castShadow = true;
    built.add(
      plinthMesh,
      new Mesh(labelGeo, plinthMat),
      new Mesh(shadowGeo, shadowMat),
      beams,
      pools
    );
    disposables.push(
      plinthGeo,
      labelGeo,
      shadowGeo,
      beams.geometry,
      pools.geometry
    );
  }

  /** Beam and pool brightness per work: the lit one full, the rest at rest. */
  const glow: { value: number }[] = [];
  function paintGlow() {
    if (!beams || !pools) return;
    const beamColor = beams.geometry.getAttribute("color");
    const poolColor = pools.geometry.getAttribute("color");
    // After hours the haze stays thin: it is additive, and any more would
    // gild every work it falls across and hide what each is cast in.
    const beamScale = theme.dark ? 0.3 : 0.06;
    const poolScale = theme.dark ? 0.55 : 0.3;
    for (let i = 0; i < glow.length; i++) {
      const g = glow[i]?.value ?? 0;
      for (let v = 0; v < 8; v++) {
        beamColor.setXYZ(
          i * 8 + v,
          theme.spot.r * g * beamScale,
          theme.spot.g * g * beamScale,
          theme.spot.b * g * beamScale
        );
      }
      for (let v = 0; v < 4; v++) {
        poolColor.setXYZ(
          i * 4 + v,
          theme.spot.r * g * poolScale,
          theme.spot.g * g * poolScale,
          theme.spot.b * g * poolScale
        );
      }
    }
    beamColor.needsUpdate = true;
    poolColor.needsUpdate = true;
  }

  function recolor() {
    theme = readTheme();
    wallMat.color.copy(theme.wall);
    floorMat.color.copy(theme.floor);
    ceilingMat.color.copy(theme.ceiling);
    plinthMat.color.copy(theme.plinth);
    for (const name of MATERIALS) {
      workMats[name].color.copy(theme.materials[name]);
    }
    // Age weathers a cast toward verdigris: the hang's oldest work most.
    for (const cast of casts) {
      cast.mat.color
        .copy(theme.materials[cast.material])
        .lerp(theme.verdigris, (cast.patina / 9) * PATINA[theme.dark ? 1 : 0]);
    }
    notchMat.color.copy(theme.notch);
    frameLines.color.copy(theme.materials.frame);
    revealLines.color.copy(theme.spot);
    revealLines.opacity = theme.dark ? 0.2 : 0;
    revealLines.visible = theme.dark;
    laylightMat.color
      .copy(theme.ceiling)
      .lerp(theme.spot, theme.dark ? 0.1 : 0.5)
      .multiplyScalar(theme.dark ? 0.28 : 1.06);
    // North light by day is neutral, a touch of the ceiling's own white; the
    // warm tungsten belongs to the spotlights alone.
    // After hours a faint cool spill, so a face turned from the key falls
    // toward the cast's own colour, not toward more gold.
    if (theme.dark) hemi.color.copy(theme.fill);
    else hemi.color.copy(theme.ceiling).lerp(WHITE, 0.6);
    hemi.groundColor.copy(theme.floor);
    // The hemisphere's irradiance meets a Lambert albedo over pi, so
    // daylight needs about pi to show the limewash at its own colour.
    // By day a little less than that, and a stronger key below: the north
    // light still shows the limewash, but a white work keeps a shaded side.
    hemi.intensity = theme.dark ? 0.3 : 2.35;
    key.color.copy(theme.key);
    for (const fill of fills) fill.color.copy(theme.key);
    shadowMat.opacity = theme.dark ? 0.65 : 0.34;
    glowDirty = true;
    kick();
  }

  // The walk: from wherever the eye is now to the next station. `from` and
  // `eye` are written in place, so a walk allocates nothing per frame.
  const from = eyeAt(vantage({ kind: "entrance" }));
  let to: Vantage = from;
  const eye = eyeAt(from);
  /** 0 to 1 along the current walk; 1 when standing. */
  const step = { value: 1 };
  let stationKey = "";
  let route = "";
  let plan: Plan = { focus: 0, works: [] };
  /** Every stop of the walk as a vantage, in order, for a drag between them. */
  const stopEyes: Eye[] = [];
  function buildStops(bays: number) {
    stopEyes.length = 0;
    stopEyes.push(eyeAt(vantage({ kind: "entrance" })));
    for (let n = 1; n <= bays; n++) {
      stopEyes.push(eyeAt(vantage({ kind: "work", n, side: sideOf(n) })));
    }
    stopEyes.push(eyeAt(vantage({ kind: "exit", bays: Math.max(1, bays) })));
  }

  function go(station: Station, instant: boolean) {
    const key = JSON.stringify(station);
    if (key === stationKey) return;
    stationKey = key;
    copyEye(from, eye);
    to = vantage(station);
    if (instant || !motionOn()) {
      step.value = 1;
      copyEye(eye, to);
      kick();
      return;
    }
    step.value = 0;
    tween(step, { value: 1, duration: walkSeconds(from, to), ease: "none" });
  }

  /** The eased angle around the work on a catalogue entry. */
  const orbit = { value: 0 };
  /** Works further than this many bays from where the visitor stands are not drawn. */
  const REACH = 2;

  let focusTarget = 0;
  /** How bright a work's beam stands: the focus full, its neighbours soft. */
  const glowFor = (n: number) =>
    focusTarget === 0
      ? 0.55
      : n === focusTarget
        ? 1
        : Math.abs(n - focusTarget) === 1
          ? 0.4
          : 0.22;
  let glowDirty = true;
  function refresh(instant: boolean) {
    const state = sceneStore.getState();
    const next = parsePlan(state.board);
    const sig = next.works
      .map((w) => `${w.form}${w.material}${w.height}${w.tools}${w.patina}`)
      .join("");
    const rebuilt = sig !== signature || glow.length === 0;
    if (rebuilt) {
      signature = sig;
      build(next);
      glow.length = 0;
      for (let i = 0; i <= next.works.length; i++) glow.push({ value: 0.35 });
      recolor();
    }
    plan = next;
    if (stopEyes.length !== plan.works.length + 2) {
      buildStops(plan.works.length);
    }
    const routeChanged = state.route !== route;
    route = state.route;
    // The plan lifts the ceiling off and cuts the walls down to a dado, as
    // the drawn plan does, so every bay reads from above.
    const planView = false;
    for (const mesh of built.children) {
      if (mesh.name === "ceiling") mesh.visible = !planView;
      if (mesh.name === "walls")
        mesh.scale.y = planView ? HALL.planWall / HALL.height : 1;
    }
    // From above, a beam is only a wedge across the floor; the pools say enough.
    if (beams) beams.visible = true;
    focusTarget = focusFor(route, plan, state.hovered);
    // A new route or a new hang is a new room: arrive, do not walk, and
    // find the lights already set.
    const arrive = instant || routeChanged || rebuilt;
    if (arrive) {
      orbit.value = currentAngle();
      for (let i = 0; i < glow.length; i++) {
        const g = glow[i];
        if (g) g.value = glowFor(i + 1);
      }
      glowDirty = true;
    }
    go(stationFor(route, plan), arrive);
    kick();
  }

  const offStore = sceneStore.subscribe((s, prev) => {
    if (
      s.board !== prev.board ||
      s.route !== prev.route ||
      s.hovered !== prev.hovered
    ) {
      refresh(false);
    }
  });
  const offStop = onStop(() => refresh(false));
  const offOrbit = onOrbit(() => kick());
  // A drag draws a frame per move; letting go walks on from where the hand
  // left the eye to the stop the walk settles on.
  const offDrag = onDrag((at) => {
    if (at !== null) {
      kick();
      return;
    }
    stationKey = "";
    refresh(false);
  });
  const offTheme = watchTheme(recolor);
  refresh(true);

  const parallaxX = { value: 0 };
  const parallaxY = { value: 0 };
  const lookAt = new Vector3();
  const spotAt = new Vector3();
  let driven = false;
  let lastDriven = 0;

  function frame(
    camera: PerspectiveCamera,
    width: number,
    height: number,
    delta: number
  ) {
    // Capped so a stalled tab does not jump, loose enough that a slow
    // renderer still settles in about the same wall time.
    const dt = Math.min(delta, 1 / 4);
    const motion = motionOn();
    // The clock's tween owns `onComplete`, so the walk is read off its
    // progress: standing once it reaches 1.
    let busy = step.value < 1;
    const orbiting = route === "project" && plan.focus > 0;
    const dragAt = route === "projects" ? currentDrag() : null;
    if (orbiting) {
      // One room: the eye circles the work, eased toward the guide stop or
      // the drag, and leans the work right on a wide stage, left of which
      // the wall text reads.
      busy =
        (motion ? approach(orbit, currentAngle(), 0.07, dt) : false) || busy;
      if (!motion) orbit.value = currentAngle();
      const aspect = width / Math.max(1, height);
      orbitInto(
        plan.focus,
        sideOf(plan.focus),
        orbit.value,
        aspect > 1.25 ? 0.95 : 0,
        eye
      );
    } else if (dragAt !== null && stopEyes.length > 1) {
      // Walked by hand: the eye stands wherever the drag holds it, on the
      // same rails (and with the same gait) as a walk between two stops.
      const i = Math.min(stopEyes.length - 2, Math.max(0, Math.floor(dragAt)));
      const a = stopEyes[i];
      const b = stopEyes[i + 1];
      if (a && b) walkPoint(a, b, Math.min(1, Math.max(0, dragAt - i)), eye);
    } else if (busy) walkPoint(from, to, walkEase(step.value), eye);
    else copyEye(eye, to);

    // On the walk only the rooms either side are drawn: the doorways frame
    // the rest out of sight anyway.
    const standing = route === "projects" ? currentStop() : null;
    for (const w of works) {
      w.object.visible =
        typeof standing !== "number" || Math.abs(w.n - standing) <= REACH;
    }

    // A hand's breadth of parallax from a fine pointer, damped.
    const pointerX = input.inside && motion ? input.px : 0;
    const pointerY = input.inside && motion ? input.py : 0;
    // At the entrance the doorways slide against each other: a wider lean.
    const reach = route === "home" ? 0.55 : 0.18;
    busy = approach(parallaxX, pointerX, 0.06, dt) || busy;
    busy = approach(parallaxY, pointerY, 0.06, dt) || busy;

    camera.position.set(
      eye.position[0] + parallaxX.value * reach,
      eye.position[1] + parallaxY.value * reach * 0.33,
      eye.position[2]
    );
    lookAt.set(eye.target[0], eye.target[1], eye.target[2]);
    camera.lookAt(lookAt);
    camera.aspect = width / Math.max(1, height);
    camera.fov = fitFov(eye.fov, camera.aspect);
    camera.updateProjectionMatrix();

    // Light the focused work, its neighbours softer; everything else rests.
    for (let i = 0; i < glow.length; i++) {
      const target = glowFor(i + 1);
      const g = glow[i];
      if (!g || g.value === target) continue;
      if (motion) {
        const moving = approach(g, target, 0.08, dt);
        busy = moving || busy;
      } else {
        g.value = target;
      }
      glowDirty = true;
    }
    if (glowDirty) {
      glowDirty = false;
      paintGlow();
    }

    let lit: (typeof works)[number] | undefined;
    for (const w of works) if (w.n === focusTarget) lit = w;
    // Looking down the whole show (home), the rooms are lit as the drawn
    // plate lights them: the key on the nearest work in view (the second;
    // the first stands behind the eye) and the fills on the two past it,
    // so the enfilade reads after hours as well as by day.
    // At the Works door the first work stands in view, so the key takes it
    // and the fills the two past it.
    const atDoor = focusTarget === 0 && route === "projects" && atEntrance();
    const overview = focusTarget === 0 && (route === "home" || atDoor);
    if (overview) {
      const first = atDoor ? 1 : 2;
      for (const w of works) if (w.n === first) lit = w;
    }
    // By day a stronger key against a weaker north light, so the lit work
    // models and the rooms keep some depth instead of washing flat.
    const strength = theme.dark ? 40 : 24;
    if (lit) {
      key.position.set(lit.x - 0.4, HALL.height - 0.1, lit.z + 0.9);
      spotAt.set(lit.x, HALL.plinth.height + 0.4, lit.z);
      key.target.position.copy(spotAt);
      key.intensity = strength;
    } else {
      key.intensity = 0;
    }
    let f = 0;
    for (const w of works) {
      if (!lit || f >= fills.length) break;
      const away = w.n - lit.n;
      if (overview ? away < 1 || away > 2 : Math.abs(away) !== 1) continue;
      const fill = fills[f++];
      if (!fill) continue;
      fill.position.set(w.x, HALL.height - 0.1, w.z + 0.6);
      fill.target.position.set(w.x, HALL.plinth.height, w.z);
      fill.intensity = strength * 0.45;
    }
    for (; f < fills.length; f++) {
      const fill = fills[f];
      if (fill) fill.intensity = 0;
    }

    const now = performance.now();
    if (busy) {
      lastDriven = now;
      if (!driven) onDriven((driven = true));
    } else if (driven && now - lastDriven > 500) {
      onDriven((driven = false));
    }
    settle(busy);
  }

  function shadows(tier: Tier) {
    key.castShadow = tier === 2;
  }

  /** The renderer settings the rooms are lit for: soft shadows, neutral tone. */
  function attach(gl: WebGLRenderer) {
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = PCFShadowMap;
    gl.toneMapping = NeutralToneMapping;
  }

  return {
    root,
    frame,
    shadows,
    attach,
    dispose() {
      offStore();
      offStop();
      offOrbit();
      offDrag();
      offTheme();
      for (const item of disposables.splice(0)) item.dispose();
      const mats: ThreeMaterial[] = [
        wallMat,
        floorMat,
        ceilingMat,
        laylightMat,
        plinthMat,
        frameLines,
        revealLines,
        beamMat,
        poolMat,
        notchMat,
        shadowMat,
        ...Object.values(workMats),
      ];
      for (const mat of mats) mat.dispose();
      for (const texture of Object.values(textures)) texture.dispose();
      key.shadow.map?.dispose();
    },
  };
}

/** The galleries: one hall for the whole session, lent to each page's stage. */
export function World() {
  const [driven, setDriven] = React.useState(true);
  const [w] = React.useState(() => createGallery(setDriven));
  const gl = useThree((s) => s.gl);
  React.useEffect(() => {
    w.attach(gl);
    const apply = () => w.shadows(sceneStore.getState().tier);
    apply();
    const off = sceneStore.subscribe((s, prev) => {
      if (s.tier !== prev.tier) apply();
    });
    return () => {
      off();
    };
  }, [gl, w]);
  React.useEffect(() => () => w.dispose(), [w]);
  const slot = useSceneSlot();
  useFrame((state, delta) => {
    if (!(state.camera instanceof PerspectiveCamera)) return;
    // The stage's own box, not the view's portal size, which catches up a
    // frame after the canvas is lent to a stage of another shape: an idle
    // scene may draw no frame after that one, so it must be right first.
    const host = slot?.current;
    w.frame(
      state.camera,
      host?.clientWidth || state.size.width,
      host?.clientHeight || state.size.height,
      delta
    );
  });
  return (
    <>
      <primitive object={w.root} />
      <SceneMonitor paused={!driven} />
    </>
  );
}
