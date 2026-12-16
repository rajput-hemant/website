// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { bindSceneDom } from "../dom";
import { sceneStore } from "../store";

describe("bindSceneDom", () => {
  let unbind: (() => void) | null = null;

  afterEach(() => {
    unbind?.();
    unbind = null;
    document.body.replaceChildren();
    sceneStore.setState({ board: null });
  });

  it("reads a board that changes in place, with no node added or removed", async () => {
    const slot = document.createElement("div");
    slot.dataset.sceneBoard = "STAFF ONLY|INFORMATION DESK";
    document.body.append(slot);

    unbind = bindSceneDom();
    expect(sceneStore.getState().board).toBe("STAFF ONLY|INFORMATION DESK");

    slot.dataset.sceneBoard = "STAFF|SIGNED IN|ON DUTY";
    await vi.waitFor(() =>
      expect(sceneStore.getState().board).toBe("STAFF|SIGNED IN|ON DUTY")
    );
  });
});
