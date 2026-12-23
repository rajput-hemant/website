import {
  bendInto,
  FLAT,
  sameBend,
  SHEET_H,
  SHEET_W,
  type Bend,
} from "@/flavors/broadside/lib/scene/sheet";
import {
  BackSide,
  CanvasTexture,
  FrontSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  type Texture,
} from "three";

const SEG_X = 20;
const SEG_Y = 28;
/** How much of the printed face is self-lit (see the front material). */
export const FACE_GLOW = 0.3;

/** A soft round shadow, as an alpha texture. */
function shadowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const g = canvas.getContext("2d");
  if (g) {
    const gradient = g.createRadialGradient(64, 64, 6, 64, 64, 62);
    gradient.addColorStop(0, "rgba(0,0,0,0.9)");
    gradient.addColorStop(0.55, "rgba(0,0,0,0.35)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gradient;
    g.fillRect(0, 0, 128, 128);
  }
  return new CanvasTexture(canvas);
}

/**
 * The paper itself: a two-sided plane bent on the CPU, the printed plate on
 * its face, and a soft shadow behind it. `bend` rewrites the vertices in
 * place and skips the work when the bend has not changed, so a resting
 * sheet costs nothing per frame and a moving one allocates nothing.
 */
export function createSheetMesh(face: Texture) {
  const group = new Group();
  const geometry = new PlaneGeometry(SHEET_W, SHEET_H, SEG_X, SEG_Y);
  const position = geometry.getAttribute("position");
  const count = position.count;
  const flat = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    flat[i * 2] = position.getX(i);
    flat[i * 2 + 1] = position.getY(i);
  }

  // Part of the face glows with its own print, so a lit sheet at rest reads
  // the paper token's white (the SVG poster's), and the lights still shade
  // its curl and lean.
  const front = new MeshStandardMaterial({
    map: face,
    emissive: 0xffffff,
    emissiveMap: face,
    emissiveIntensity: FACE_GLOW,
    roughness: 0.92,
    metalness: 0,
    side: FrontSide,
  });
  const back = new MeshStandardMaterial({
    roughness: 0.95,
    metalness: 0,
    side: BackSide,
  });
  group.add(new Mesh(geometry, front), new Mesh(geometry, back));

  const shade = shadowTexture();
  const shadowMaterial = new MeshBasicMaterial({
    map: shade,
    transparent: true,
    depthWrite: false,
    opacity: 0.42,
  });
  const shadowGeometry = new PlaneGeometry(1.3, 1.72);
  const shadow = new Mesh(shadowGeometry, shadowMaterial);
  shadow.position.set(0.06, -0.12, -0.14);
  group.add(shadow);

  const point: [number, number, number] = [0, 0, 0];
  const drawn: Bend = { ...FLAT };
  let bent = false;

  return {
    group,
    bend(next: Bend) {
      if (bent && sameBend(drawn, next)) return;
      for (let i = 0; i < count; i++) {
        bendInto(flat[i * 2] ?? 0, flat[i * 2 + 1] ?? 0, next, point);
        position.setXYZ(i, point[0], point[1], point[2]);
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
      Object.assign(drawn, next);
      bent = true;
    },
    paint(colors: { back: string; shade: string }) {
      back.color.set(colors.back);
      shadowMaterial.color.set(colors.shade);
    },
    dispose() {
      geometry.dispose();
      front.dispose();
      back.dispose();
      shade.dispose();
      shadowMaterial.dispose();
      shadowGeometry.dispose();
    },
  };
}
