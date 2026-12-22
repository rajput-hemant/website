// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { sceneStore } from "@/lib/scene/store";

import { SceneMonitor } from "../scene-monitor";

/** The fake renderer state: the DPR the canvas renders at, and the last decline handler. */
const three = vi.hoisted(() => {
  const state: { dpr: number; onDecline: (() => void) | null } = {
    dpr: 1,
    onDecline: null,
  };
  return state;
});

vi.mock("@react-three/drei", () => ({
  PerformanceMonitor: ({ onDecline }: { onDecline: () => void }) => {
    three.onDecline = onDecline;
    return <div data-testid="monitor" />;
  },
}));
vi.mock("@react-three/fiber", () => {
  const state = {
    setDpr: (dpr: number) => {
      three.dpr = dpr;
    },
    get: () => ({ viewport: { dpr: three.dpr } }),
  };
  return {
    useThree: (select: (s: typeof state) => unknown) => select(state),
  };
});

afterEach(() => {
  cleanup();
  sceneStore.setState({ tier: 0, maxTier: 2, sharp: true });
  three.dpr = 1;
});

function decline() {
  three.onDecline?.();
  const { tier, maxTier, sharp } = sceneStore.getState();
  return { tier, maxTier, sharp, dpr: three.dpr };
}

describe("SceneMonitor", () => {
  it("samples frames unless paused", () => {
    const view = render(<SceneMonitor />);
    expect(view.queryByTestId("monitor")).not.toBeNull();
    view.rerender(<SceneMonitor paused />);
    expect(view.queryByTestId("monitor")).toBeNull();
    view.rerender(<SceneMonitor paused={false} />);
    expect(view.queryByTestId("monitor")).not.toBeNull();
  });

  it("steps T2 to T1 at DPR 1, then off", () => {
    sceneStore.setState({ tier: 2 });
    three.dpr = 1.5;
    render(<SceneMonitor />);
    expect(decline()).toEqual({ tier: 1, maxTier: 1, sharp: false, dpr: 1 });
    expect(decline()).toMatchObject({ tier: 0, maxTier: 0 });
  });

  it("drops a sharp T1 phone to DPR 1 before taking it off", () => {
    sceneStore.setState({ tier: 1 });
    three.dpr = 1.5;
    render(<SceneMonitor />);
    expect(decline()).toEqual({ tier: 1, maxTier: 2, sharp: false, dpr: 1 });
    expect(decline()).toMatchObject({ tier: 0, maxTier: 0 });
  });

  it("takes a T1 scene at DPR 1 straight off, as before", () => {
    sceneStore.setState({ tier: 1 });
    render(<SceneMonitor />);
    expect(decline()).toEqual({ tier: 0, maxTier: 0, sharp: true, dpr: 1 });
  });
});
