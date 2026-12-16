// @vitest-environment jsdom
import * as React from "react";
import { createRoot } from "react-dom/client";
import { BoxGeometry, Group, Mesh } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { flipTheme, quietCanvas } from "@/lib/scene/__tests__/world-harness";

import { inks, PressView, themed, type ViewWorld } from "../kit";

const fiber = vi.hoisted(() => {
  const state = { camera: null, set: () => {}, get: () => state };
  return { state };
});

vi.mock("@react-three/fiber", () => ({
  useThree: (pick: (s: typeof fiber.state) => unknown) => pick(fiber.state),
  useFrame: () => {},
}));

describe("PressView", () => {
  beforeEach(() => {
    quietCanvas();
    Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
    // react-dom does not know three's <primitive>; that is all it says.
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it("binds its view again after a StrictMode remount and frees its own GPU copies on unmount", async () => {
    const paints = vi.fn();
    const geometry = new BoxGeometry();
    const freed = vi.fn();
    geometry.addEventListener("dispose", freed);
    const ink = inks().pink;
    const inkFreed = vi.fn();
    ink.addEventListener("dispose", inkFreed);
    const create = (): ViewWorld => {
      const root = new Group();
      root.add(new Mesh(geometry, ink));
      return { root, frame: () => {}, attach: () => themed(paints) };
    };

    const host = document.createElement("div");
    const root = createRoot(host);
    React.act(() => {
      root.render(
        <React.StrictMode>
          <PressView id="test" fit={{ width: 1, height: 1 }} create={create} />
        </React.StrictMode>
      );
    });

    // StrictMode ran the effect, its cleanup and the effect again.
    paints.mockClear();
    await flipTheme();
    expect(paints).toHaveBeenCalledTimes(1);

    React.act(() => root.unmount());
    expect(freed).toHaveBeenCalled();
    expect(inkFreed).not.toHaveBeenCalled();
    paints.mockClear();
    await flipTheme();
    expect(paints).not.toHaveBeenCalled();
  });
});
