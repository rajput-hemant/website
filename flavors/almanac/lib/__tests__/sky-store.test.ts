import { afterEach, describe, expect, test } from "vitest";

import {
  choose,
  fold180,
  LOOK_LIMIT,
  recentre,
  resetView,
  setLook,
  setZoom,
  skyStore,
  ZOOM_LIMIT,
} from "../scene/sky-store";

afterEach(() => {
  choose(null);
  resetView();
});

describe("the dome's view", () => {
  test("choosing a figure brings the view back to it", () => {
    setLook(27, 5);
    choose("calculator");
    expect(skyStore.getState().chosen).toBe("calculator");
    expect(skyStore.getState().look).toEqual({ ra: 0, dec: 0 });
    // Choosing the same figure again after a turn recentres as well.
    setLook(-12, 3);
    choose("calculator");
    expect(skyStore.getState().look).toEqual({ ra: 0, dec: 0 });
  });

  test("east and west go all the way round; up and down stop", () => {
    expect(fold180(190)).toBe(-170);
    expect(fold180(-190)).toBe(170);
    expect(fold180(180)).toBe(180);
    expect(fold180(-180)).toBe(-180);
    expect(fold180(720 + 15)).toBe(15);
    setLook(200, 90);
    expect(skyStore.getState().look).toEqual({ ra: -160, dec: LOOK_LIMIT.dec });
  });

  test("the field stays in range and the recentre resets it with the look", () => {
    setZoom(9);
    expect(skyStore.getState().zoom).toBe(ZOOM_LIMIT.max);
    setZoom(0);
    expect(skyStore.getState().zoom).toBe(ZOOM_LIMIT.min);
    setLook(30, 10);
    recentre();
    expect(skyStore.getState().look).toEqual({ ra: 0, dec: 0 });
    expect(skyStore.getState().zoom).toBe(1);
  });
});
