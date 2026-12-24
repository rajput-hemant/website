import type { Plate } from "@/flavors/broadside/lib/plates";
import {
  fanBounds,
  fanLayer,
  fanPlace,
  STACK_MAX,
  type FanBounds,
  type FanPlace,
} from "@/flavors/broadside/lib/scene/fan";
import { PLATE_H, PLATE_W } from "@/flavors/broadside/lib/scene/plate-layout";
import {
  approach,
  bendInto,
  FLAT,
  SHEET_H,
  SHEET_W,
  type Bend,
} from "@/flavors/broadside/lib/scene/sheet";
import {
  BufferAttribute,
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";

import { drawPlate, plateFonts, type PlateColors } from "./draw-plate";

/** The stack's plates print at half the single sheet's resolution: they are smaller on screen. */
const SCALE = 0.5;
/** Every plate in the stack is the same sheet with the same slight set curl. */
const SET: Bend = { ...FLAT, curl: 0.12 };
/** The baked light: from the upper left and in front, normalised. */
const LIGHT: readonly [number, number, number] = [-0.36, 0.3, 0.88];
/** The darkest the curl shades the paper. */
const SHADE_FLOOR = 0.82;

type Card = {
  mesh: Mesh;
  canvas: HTMLCanvasElement;
  texture: CanvasTexture;
  front: MeshBasicMaterial;
  lift: { value: number };
  plate: Plate | null;
};

/**
 * The run: every plate of the edition as a stack of real sheets (About),
 * fanned by `fanPlace`. Each sheet has its own printed face, drawn once
 * when the plates or the theme change; the geometry is one bent plane
 * shared by all of them. `step` moves the opening and the lifts toward
 * their targets and says whether anything still moves, and allocates
 * nothing.
 */
export function createPlateStack() {
  const group = new Group();
  const fan = new Group();
  group.add(fan);

  const geometry = new PlaneGeometry(SHEET_W, SHEET_H, 8, 14);
  const position = geometry.getAttribute("position");
  const point: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < position.count; i++) {
    bendInto(position.getX(i), position.getY(i), SET, point);
    position.setXYZ(i, point[0], point[1], point[2]);
  }
  geometry.computeVertexNormals();
  // The light is baked: the fan only turns in its own plane and leans a
  // little, so the set curl's shading is drawn once into vertex colours and
  // each plate is one unlit draw. The fan covers far more of the screen
  // than the single sheet, and this keeps it cheap on software renderers.
  const normal = geometry.getAttribute("normal");
  const shade = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const lit =
      normal.getX(i) * LIGHT[0] +
      normal.getY(i) * LIGHT[1] +
      normal.getZ(i) * LIGHT[2];
    const v = SHADE_FLOOR + (1 - SHADE_FLOOR) * Math.max(0, lit);
    shade[i * 3] = v;
    shade[i * 3 + 1] = v;
    shade[i * 3 + 2] = v;
  }
  geometry.setAttribute("color", new BufferAttribute(shade, 3));

  const cards: Card[] = [];
  let count = 0;
  let bounds: FanBounds = fanBounds(1);
  const open = { value: 0 };
  const place: FanPlace = { x: 0, y: 0, z: 0, angle: 0 };

  const card = (): Card => {
    const canvas = document.createElement("canvas");
    canvas.width = PLATE_W * SCALE;
    canvas.height = PLATE_H * SCALE;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    // The plates face the camera: no anisotropic taps, which software renderers pay for per pixel.
    texture.anisotropy = 1;
    const front = new MeshBasicMaterial({
      map: texture,
      vertexColors: true,
      side: DoubleSide,
      // The run is paper laid on paper, a hair apart: depth cannot tell the
      // sheets apart where they cross (the lifted plate's foot tore into a
      // comb), so they are painted in their layer order instead (`lay`).
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new Mesh(geometry, front);
    fan.add(mesh);
    return { mesh, canvas, texture, front, lift: { value: 0 }, plate: null };
  };

  const print = (c: Card, plate: Plate, colors: PlateColors) => {
    c.plate = plate;
    const ctx = c.canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    drawPlate(ctx, plate, colors, plateFonts());
    c.texture.needsUpdate = true;
  };

  const lay = () => {
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      if (!c) continue;
      c.mesh.visible = i < count;
      if (i >= count) continue;
      fanPlace(i, count, open.value, c.lift.value, place);
      c.mesh.position.set(place.x, place.y, place.z);
      c.mesh.rotation.set(0, 0, place.angle);
      // Later plates lie over earlier ones; a lifting plate comes forward
      // past them one by one, and is over the whole run once it is up.
      c.mesh.renderOrder = fanLayer(i, count, c.lift.value);
    }
  };

  return {
    group,
    /** The box the fan can reach, from the pivot; the camera frames it. */
    get bounds() {
      return bounds;
    },
    get count() {
      return count;
    },
    /** Prints the plates that changed; returns whether any did. */
    setPlates(plates: readonly Plate[], colors: PlateColors, force = false) {
      const next = Math.min(plates.length, STACK_MAX);
      let changed = next !== count;
      while (cards.length < next) cards.push(card());
      for (let i = 0; i < next; i++) {
        const c = cards[i];
        const plate = plates[i];
        if (!c || !plate) continue;
        if (
          force ||
          !c.plate ||
          c.plate.slug !== plate.slug ||
          c.plate.title !== plate.title
        ) {
          print(c, plate, colors);
          changed = true;
        }
      }
      if (next !== count) {
        count = next;
        bounds = fanBounds(count);
        // The stack turns about the middle of what it can reach.
        fan.position.set(
          -(bounds.minX + bounds.maxX) / 2,
          -(bounds.minY + bounds.maxY) / 2,
          0
        );
      }
      if (changed) lay();
      return changed;
    },
    /** Opens the fan to `opening` at once: the first frame matches the poster it replaces. */
    snap(opening: number) {
      open.value = opening;
      lay();
    },
    /**
     * One frame: the opening toward `opening`, the `picked` plate up and the
     * rest down. With motion off both land at once.
     */
    step(opening: number, picked: number | null, live: boolean, dt: number) {
      let busy = false;
      if (live) {
        busy = approach(open, opening, 0.12, dt) || busy;
      } else {
        open.value = opening;
      }
      for (let i = 0; i < count; i++) {
        const c = cards[i];
        if (!c) continue;
        const want = i === picked ? 1 : 0;
        if (live) busy = approach(c.lift, want, 0.18, dt) || busy;
        else c.lift.value = want;
      }
      lay();
      return busy;
    },
    dispose() {
      geometry.dispose();
      for (const c of cards) {
        c.front.dispose();
        c.texture.dispose();
      }
    },
  };
}
