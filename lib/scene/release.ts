import {
  BufferGeometry,
  InstancedMesh,
  LightShadow,
  Material,
  ShaderMaterial,
  Texture,
  type Object3D,
} from "three";

/** Whether a shared resource (a session's or another view's) must stay. */
export type Keep = (resource: object) => boolean;

const never: Keep = () => false;

/**
 * Frees what `root` holds on the GPU: every geometry and material under it,
 * the textures those materials hold (shader uniforms included), instanced
 * mesh buffers and light shadow maps. three.js uploads a freed resource
 * again the next time it draws it, so a world attached again after this
 * still renders, at the cost of that upload. `keep` spares shared resources.
 */
export function releaseGpu(root: Object3D, keep: Keep = never) {
  const freed = new Set<object>();
  const free = (resource: { dispose(): void }) => {
    if (freed.has(resource) || keep(resource)) return;
    freed.add(resource);
    resource.dispose();
  };
  const texturesOf = (value: unknown) => {
    if (value instanceof Texture) free(value);
    else if (Array.isArray(value)) {
      for (const item of value) if (item instanceof Texture) free(item);
    }
  };
  const material = (m: { dispose(): void }) => {
    if (freed.has(m) || keep(m)) return;
    for (const value of Object.values(m)) texturesOf(value);
    if (m instanceof ShaderMaterial) {
      for (const uniform of Object.values(m.uniforms)) {
        const value: unknown = uniform.value;
        texturesOf(value);
      }
    }
    free(m);
  };
  root.traverse((o) => {
    if ("geometry" in o && o.geometry instanceof BufferGeometry) {
      free(o.geometry);
    }
    if ("material" in o) {
      const m: unknown = o.material;
      if (m instanceof Material) material(m);
      else if (Array.isArray(m)) {
        for (const item of m) if (item instanceof Material) material(item);
      }
    }
    if (o instanceof InstancedMesh) free(o);
    if ("shadow" in o && o.shadow instanceof LightShadow && o.shadow.map) {
      free(o.shadow);
      // The renderer makes a fresh map the next time the light casts.
      o.shadow.map = null;
    }
  });
}

/** One cleanup for several. */
export const all =
  (...offs: readonly (() => void)[]) =>
  () => {
    for (const off of offs) off();
  };
