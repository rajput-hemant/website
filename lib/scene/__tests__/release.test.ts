import {
  BoxGeometry,
  DataTexture,
  DirectionalLight,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  WebGLRenderTarget,
  type EventDispatcher,
} from "three";
import { describe, expect, it, vi } from "vitest";

import { all, releaseGpu } from "../release";

/** A spy on `resource`'s dispose event. */
function watch(resource: EventDispatcher<{ dispose: object }>) {
  const disposed = vi.fn();
  resource.addEventListener("dispose", disposed);
  return disposed;
}

describe("releaseGpu", () => {
  it("frees geometry, materials, their textures, instance buffers and shadow maps once each", () => {
    const root = new Group();
    const geometry = new BoxGeometry();
    const map = new DataTexture(new Uint8Array(4), 1, 1);
    const material = new MeshBasicMaterial({ map });
    const uniform = new DataTexture(new Uint8Array(4), 1, 1);
    const shader = new ShaderMaterial({
      uniforms: { uTex: { value: uniform } },
    });
    // Two meshes share one geometry and material: each is freed once.
    root.add(new Mesh(geometry, material), new Mesh(geometry, material));
    const instanced = new InstancedMesh(new BoxGeometry(), shader, 4);
    root.add(instanced);
    const light = new DirectionalLight();
    light.shadow.map = new WebGLRenderTarget(4, 4);
    const shadowMap = watch(light.shadow.map);
    root.add(light);

    const spies = {
      geometry: watch(geometry),
      material: watch(material),
      map: watch(map),
      shader: watch(shader),
      uniform: watch(uniform),
      instanced: watch(instanced),
    };
    releaseGpu(root);

    for (const spy of Object.values(spies))
      expect(spy).toHaveBeenCalledTimes(1);
    expect(shadowMap).toHaveBeenCalledTimes(1);
    expect(light.shadow.map).toBeNull();
  });

  it("keeps what `keep` names", () => {
    const shared = new MeshBasicMaterial();
    const root = new Group();
    root.add(new Mesh(new BoxGeometry(), shared));
    const disposed = watch(shared);
    releaseGpu(root, (resource) => resource === shared);
    expect(disposed).not.toHaveBeenCalled();
  });
});

describe("all", () => {
  it("runs every cleanup", () => {
    const a = vi.fn();
    const b = vi.fn();
    all(a, b)();
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
  });
});
