// @vitest-environment jsdom
import * as React from "react";
import { createRoot } from "react-dom/client";
import { BoxGeometry, Group, Mesh, PerspectiveCamera } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { quietCanvas } from "@/lib/scene/__tests__/world-harness";

import { glyphMaterial } from "../views/glyphs";
import { sceneView } from "../views/kit";

vi.mock("@react-three/fiber", () => ({
  useThree: (pick: (s: { set: () => void }) => unknown) =>
    pick({ set: () => {} }),
  useFrame: () => {},
}));

describe("sceneView", () => {
  beforeEach(() => {
    quietCanvas();
    Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
    // react-dom does not know three's <primitive>; that is all it says.
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it("binds again after a StrictMode remount and frees the view's own GPU copies on unmount", () => {
    const placeholder = document.createElement("div");
    placeholder.dataset.sceneView = "test-view";
    document.body.append(placeholder);
    const geometry = new BoxGeometry();
    const freed = vi.fn();
    geometry.addEventListener("dispose", freed);
    const shared = glyphMaterial();
    const sharedFreed = vi.fn();
    shared.addEventListener("dispose", sharedFreed);
    const bound = vi.fn();
    const unbound = vi.fn();
    const View = sceneView("test-view", () => {
      const root = new Group();
      root.add(new Mesh(geometry, shared));
      return {
        root,
        camera: new PerspectiveCamera(),
        frame: () => false,
        bind: () => {
          bound();
          return unbound;
        },
      };
    });

    const root = createRoot(document.createElement("div"));
    React.act(() => {
      root.render(<React.StrictMode>{View()}</React.StrictMode>);
    });
    // Bound, unbound and bound again: it stays bound.
    expect(bound).toHaveBeenCalledTimes(2);
    expect(unbound).toHaveBeenCalledTimes(1);

    React.act(() => root.unmount());
    expect(unbound).toHaveBeenCalledTimes(2);
    expect(freed).toHaveBeenCalled();
    expect(sharedFreed).not.toHaveBeenCalled();
  });
});
