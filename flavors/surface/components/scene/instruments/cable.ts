import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Mesh,
  Vector3,
} from "three";
import type { Material } from "three";

/**
 * A patch cable: a tube along a Catmull-Rom curve through `points`. The
 * geometry is built once and rewritten in place by `update()`, so a cable
 * that follows a dragged plug allocates nothing per frame (a `TubeGeometry`
 * per move would make a new geometry, curve, frames and buffers each time).
 */
export type Cable = {
  mesh: Mesh;
  /** The curve's control points; move them, then call `update()`. */
  points: Vector3[];
  update: () => void;
};

const UP = new Vector3(0, 0, 1);
const SIDE = new Vector3(1, 0, 0);
const tangent = new Vector3();
const normal = new Vector3();
const binormal = new Vector3();

export function createCable(
  material: Material,
  {
    controls = 5,
    radius = 2.2,
    segments = 40,
    radial = 6,
  }: {
    controls?: number;
    radius?: number;
    segments?: number;
    radial?: number;
  } = {}
): Cable {
  const points = Array.from({ length: controls }, () => new Vector3());
  const curve = new CatmullRomCurve3(points);
  const samples = Array.from({ length: segments + 1 }, () => new Vector3());
  const ring = radial + 1;
  const count = (segments + 1) * ring;
  const position = new BufferAttribute(new Float32Array(count * 3), 3);
  const normals = new BufferAttribute(new Float32Array(count * 3), 3);
  const index: number[] = [];
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * ring + j;
      const b = (i + 1) * ring + j;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", position);
  geometry.setAttribute("normal", normals);
  geometry.setIndex(index);
  const mesh = new Mesh(geometry, material);
  // The tube moves with the plug; its bounds would go stale, and the stage is small.
  mesh.frustumCulled = false;

  const update = () => {
    for (let i = 0; i <= segments; i++) {
      const sample = samples[i];
      if (sample) curve.getPoint(i / segments, sample);
    }
    for (let i = 0; i <= segments; i++) {
      const p = samples[i];
      const ahead = samples[Math.min(i + 1, segments)];
      const behind = samples[Math.max(i - 1, 0)];
      if (!p || !ahead || !behind) continue;
      tangent.subVectors(ahead, behind);
      if (tangent.lengthSq() < 1e-8) tangent.copy(SIDE);
      tangent.normalize();
      normal.crossVectors(tangent, UP);
      if (normal.lengthSq() < 1e-6) normal.crossVectors(tangent, SIDE);
      normal.normalize();
      binormal.crossVectors(tangent, normal);
      for (let j = 0; j <= radial; j++) {
        const theta = (j / radial) * Math.PI * 2;
        const c = Math.cos(theta);
        const s = Math.sin(theta);
        const nx = normal.x * c + binormal.x * s;
        const ny = normal.y * c + binormal.y * s;
        const nz = normal.z * c + binormal.z * s;
        const k = i * ring + j;
        normals.setXYZ(k, nx, ny, nz);
        position.setXYZ(
          k,
          p.x + nx * radius,
          p.y + ny * radius,
          p.z + nz * radius
        );
      }
    }
    position.needsUpdate = true;
    normals.needsUpdate = true;
  };

  return { mesh, points, update };
}
