import { BufferGeometry, Mesh, type Object3D } from "three";
import { vi } from "vitest";

/**
 * Helpers for the edition world tests: each world is attached, detached and
 * attached again (a StrictMode, Activity or route remount), then made to
 * react to the store and the theme.
 */

/** jsdom has no 2D canvas; tokens fall back and canvas textures stay blank. */
export function quietCanvas() {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    () => null
  );
}

/** A spy called once per geometry under `root` that is disposed. */
export function geometryDisposals(root: Object3D) {
  const disposed = vi.fn();
  root.traverse((o) => {
    if ("geometry" in o && o.geometry instanceof BufferGeometry) {
      o.geometry.addEventListener("dispose", disposed);
    }
  });
  return disposed;
}

export function meshCount(root: Object3D) {
  let n = 0;
  root.traverse((o) => {
    if (o instanceof Mesh) n++;
  });
  return n;
}

/** Flips `data-theme` and waits for the observers to hear it. */
export async function flipTheme() {
  const html = document.documentElement;
  html.dataset.theme = html.dataset.theme === "dark" ? "light" : "dark";
  await new Promise((resolve) => setTimeout(resolve, 0));
}
