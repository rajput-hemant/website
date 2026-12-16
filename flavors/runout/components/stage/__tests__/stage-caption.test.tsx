// @vitest-environment jsdom
import * as React from "react";
import { StageCaption } from "@/flavors/runout/components/stage/stage-caption";
import { deckStore, resetDeck } from "@/flavors/runout/lib/deck";
import { releaseItem } from "@/flavors/runout/lib/stage";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { sceneStore } from "@/lib/scene/store";

const releases = [
  { key: "r1001", catalogue: "HR 1001", title: "Infinitunes" },
  { key: "r1002", catalogue: "HR 1002", title: "Lipi" },
];

afterEach(() => {
  cleanup();
  resetDeck();
  sceneStore.setState({ active: null });
});

describe("stage caption", () => {
  it("names the release showing and follows the stage", () => {
    render(
      <React.StrictMode>
        <StageCaption releases={releases} current={0} />
      </React.StrictMode>
    );
    expect(screen.getByText("Infinitunes")).toBeTruthy();
    act(() => sceneStore.setState({ active: releaseItem("r1002") }));
    expect(screen.getByText("Lipi")).toBeTruthy();
  });

  it("plays, stops and turns over, and says so once", () => {
    render(
      <React.StrictMode>
        <StageCaption releases={releases} current={1} />
      </React.StrictMode>
    );
    const play = screen.getByRole("button", { name: "Play" });
    expect(play.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(play);
    expect(deckStore.getState().playing).toBe(true);
    expect(play.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("status").textContent).toBe("Playing");
    fireEvent.click(screen.getByRole("button", { name: "Play" }));
    expect(deckStore.getState().playing).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("Stopped");
    fireEvent.click(
      screen.getByRole("button", { name: "Turn over to Side B" })
    );
    expect(deckStore.getState().side).toBe("B");
    expect(screen.getByRole("status").textContent).toBe("Side B up");
  });

  it("renders nothing for an empty board", () => {
    const { container } = render(<StageCaption releases={[]} current={0} />);
    expect(container.textContent).toBe("");
  });
});
