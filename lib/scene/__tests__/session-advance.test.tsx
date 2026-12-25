// @vitest-environment jsdom
import * as React from "react";
import { createRoot, useFrame } from "@react-three/fiber";
import type * as Fiber from "@react-three/fiber";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderNow } from "../clock";

/** Stands in for WebGL: R3F takes a renderer instance as it is. */
function fakeRenderer() {
  return {
    render: () => {},
    setPixelRatio: () => {},
    setSize: () => {},
    setClearColor: () => {},
    setScissorTest: () => {},
    clear: () => {},
    localClippingEnabled: false,
    info: { autoReset: true, reset: () => {}, render: { calls: 0 } },
  };
}

/**
 * Real R3F roots and the real `advance`; only the renderer is faked, in
 * place of the WebGL parameters a root asks for.
 */
vi.mock("@react-three/fiber", async (importOriginal) => {
  const actual = await importOriginal<typeof Fiber>();
  return {
    ...actual,
    createRoot: (canvas: HTMLCanvasElement) => {
      const root = actual.createRoot(canvas);
      return {
        ...root,
        configure: (config: Fiber.RenderProps<HTMLCanvasElement>) =>
          root.configure({ ...config, gl: fakeRenderer() }),
      };
    },
  };
});

vi.mock("@react-three/drei", () => ({
  View: Object.assign(
    ({ children }: { children?: React.ReactNode }) => children,
    { Port: () => null }
  ),
}));

class FakeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  vi.stubGlobal("ResizeObserver", FakeObserver);
  // R3F's own loop never runs here: only the session clock steps a root.
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", () => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
});

type Counter = { count: number };

/** Counts its root's frames and asks for another each time, as a lab scene does while it moves. */
function Probe({ onFrame }: { onFrame: () => void }) {
  useFrame((state) => {
    onFrame();
    state.invalidate();
  });
  return null;
}

/** A second root on demand, as the lab's <Canvas> is while on screen. */
async function labRoot(frames: Counter) {
  const canvas = document.createElement("canvas");
  document.body.append(canvas);
  const root = createRoot(canvas);
  await root.configure({
    frameloop: "demand",
    size: { width: 100, height: 100, top: 0, left: 0 },
  });
  return root.render(<Probe onFrame={() => frames.count++} />);
}

async function sessionScene(frames: Counter, viewport = false) {
  const { createSessionScene } = await import("../session");
  const { mountScene } = createSessionScene({
    world: () => <Probe onFrame={() => frames.count++} />,
    camera: { fov: 30 },
    drag: { x: [-1, 1], y: [-1, 1] },
    ...(viewport ? { viewport: { zIndex: 1, views: {} } } : {}),
  });
  const host = document.createElement("div");
  host.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
  document.body.append(host);
  const detach = mountScene(host, 2, () => {});
  await Promise.resolve();
  return detach;
}

describe.each([
  ["inline", false],
  ["viewport", true],
])("the session clock (%s)", (_mode, viewport) => {
  it("steps its own root", async () => {
    const session: Counter = { count: 0 };
    const detach = await sessionScene(session, viewport);
    const before = session.count;
    renderNow();
    renderNow();
    expect(session.count).toBe(before + 2);
    detach();
  });

  it("does not step another root", async () => {
    const lab: Counter = { count: 0 };
    const store = await labRoot(lab);
    const detach = await sessionScene({ count: 0 }, viewport);
    renderNow();
    renderNow();
    expect(lab.count).toBe(0);

    // A frame the lab asked of its own loop is still owed after the
    // session's: stepping the lab would spend it and stop the lab's loop.
    store.getState().invalidate();
    expect(store.getState().internal.frames).toBe(1);
    renderNow();
    expect(lab.count).toBe(0);
    expect(store.getState().internal.frames).toBe(1);
    detach();
  });
});
