import {
  besideLine,
  createFollow,
  landFollow,
  plateTarget,
  stepFollow,
} from "@/flavors/broadside/lib/follow";
import { drift, driftLean } from "@/flavors/broadside/lib/scene/drift";
import { describe, expect, it } from "vitest";

const dock = { left: 1100, top: 200, width: 300, height: 400 };
const viewport = { width: 1440, height: 900 };

describe("plateTarget", () => {
  it("puts the plate to the right of the pointer, measured from the dock", () => {
    const out = plateTarget(400, 450, dock, viewport, 28, { x: 0, y: 0 });
    // Centre at 400 + 28 + 150 = 578; the dock's centre is 1250.
    expect(out.x).toBe(578 - 1250);
    expect(out.y).toBe(450 - 400);
  });

  it("flips to the left of the pointer near the right edge", () => {
    const out = plateTarget(1300, 450, dock, viewport, 28, { x: 0, y: 0 });
    expect(out.x).toBe(1300 - 28 - 150 - 1250);
  });

  it("keeps the plate inside the viewport vertically", () => {
    const top = plateTarget(400, 5, dock, viewport, 28, { x: 0, y: 0 });
    expect(top.y + 400).toBe(212);
    const bottom = plateTarget(400, 899, dock, viewport, 28, { x: 0, y: 0 });
    expect(bottom.y + 400).toBe(900 - 212);
  });
});

describe("plateTarget with a line to keep clear", () => {
  it("holds the plate above the hovered line, centred on the pointer", () => {
    const band = { top: 600, bottom: 700 };
    const out = plateTarget(500, 650, dock, viewport, 28, { x: 0, y: 0 }, band);
    // Bottom edge 28px above the line; centre across on the pointer.
    expect(out.y + 400 + 200).toBe(600 - 28);
    expect(out.x + 1250).toBe(500);
  });

  it("drops below the line when there is no room above", () => {
    const band = { top: 100, bottom: 200 };
    const out = plateTarget(500, 150, dock, viewport, 28, { x: 0, y: 0 }, band);
    expect(out.y + 400 - 200).toBe(200 + 28);
  });

  it("never covers the band when either side fits", () => {
    for (const top of [40, 250, 420, 640, 780]) {
      const band = { top, bottom: top + 90 };
      const out = plateTarget(
        700,
        top + 45,
        dock,
        viewport,
        28,
        { x: 0, y: 0 },
        band
      );
      const plateTop = out.y + 200;
      const plateBottom = plateTop + 400;
      const clear = plateBottom <= band.top || plateTop >= band.bottom;
      const fits = band.top - 28 - 400 >= 12 || band.bottom + 28 + 400 <= 888;
      expect(clear || !fits).toBe(true);
    }
  });

  it("keeps the plate inside the viewport across", () => {
    const band = { top: 600, bottom: 700 };
    const out = plateTarget(
      1430,
      650,
      dock,
      viewport,
      28,
      { x: 0, y: 0 },
      band
    );
    expect(out.x + 1250 + 150).toBe(1440 - 12);
  });
});

describe("stepFollow", () => {
  it("travels toward the target, reports speed, then lands and stops", () => {
    const f = createFollow();
    f.tx = 300;
    expect(stepFollow(f, 1 / 60)).toBe(true);
    expect(f.x).toBeGreaterThan(0);
    expect(f.vx).toBeGreaterThan(0);
    let frames = 0;
    while (stepFollow(f, 1 / 60)) frames++;
    expect(frames).toBeLessThan(200);
    expect(f.x).toBe(300);
    expect(f.vx).toBe(0);
  });

  it("lands at once with motion off", () => {
    const f = createFollow();
    f.tx = -50;
    f.ty = 20;
    landFollow(f);
    expect([f.x, f.y, f.vx, f.vy]).toEqual([-50, 20, 0, 0]);
    expect(stepFollow(f, 1 / 60)).toBe(false);
  });
});

describe("besideLine", () => {
  it("sets the plate level with the focused line, in its own column", () => {
    // A line centred at 500: the plate's centre comes to 500.
    const y = besideLine({ top: 450, height: 100 }, dock, viewport.height);
    expect(dock.top + y + dock.height / 2).toBe(500);
  });

  it("keeps the plate inside the viewport for a line near an edge", () => {
    const low = besideLine({ top: 860, height: 60 }, dock, viewport.height);
    expect(dock.top + low + dock.height).toBe(viewport.height - 12);
    const high = besideLine({ top: -40, height: 60 }, dock, viewport.height);
    expect(dock.top + high).toBe(12);
  });
});

describe("drift", () => {
  it("starts still and clamps the lean a fast flick asks for", () => {
    expect(drift.vx).toBe(0);
    expect(driftLean(0)).toBe(0);
    expect(driftLean(100_000)).toBe(0.35);
    expect(driftLean(-100_000)).toBe(-0.35);
  });
});

describe("plateTarget under the sheet's top", () => {
  it("never rises over the case and the head above the lines", () => {
    const band = { top: 230, bottom: 300 };
    // No room above the first line under a ceiling at 220: it goes below.
    const out = plateTarget(
      150,
      260,
      dock,
      viewport,
      28,
      { x: 0, y: 0 },
      band,
      220
    );
    expect(out.y + 400 - 200).toBe(300 + 28);
    // Beside the pointer near the top, its top stays at the ceiling.
    const free = plateTarget(
      150,
      120,
      dock,
      viewport,
      28,
      { x: 0, y: 0 },
      null,
      220
    );
    expect(free.y + 400 - 200).toBe(220);
  });

  it("in a short window the name still wins over the ceiling", () => {
    // A band low in a 720px window: no room below, none above under the
    // ceiling at 300, so it rises above the line past the ceiling.
    const band = { top: 500, bottom: 580 };
    const out = plateTarget(
      150,
      540,
      dock,
      { width: 1280, height: 720 },
      28,
      { x: 0, y: 0 },
      band,
      300
    );
    expect(out.y + 200 + 400).toBe(500 - 28);
  });

  it("a ceiling scrolled away leaves the viewport's own margin", () => {
    const out = plateTarget(
      400,
      5,
      dock,
      viewport,
      28,
      { x: 0, y: 0 },
      null,
      -500
    );
    expect(out.y + 400).toBe(212);
  });
});

describe("plateTarget keeps off the other names", () => {
  // The sheet as at 1440: the first line under a ceiling, two names below.
  const band = { top: 330, bottom: 410 };
  const ink = [
    { left: 100, right: 1000, top: 330, bottom: 410 },
    { left: 100, right: 470, top: 495, bottom: 575 },
    { left: 100, right: 520, top: 655, bottom: 770 },
  ];
  const span = (out: { x: number; y: number }) => ({
    left: out.x + 1100,
    right: out.x + 1400,
    top: out.y + 200,
    bottom: out.y + 600,
  });
  const covers = (p: ReturnType<typeof span>) =>
    ink.some(
      (b) =>
        b.left < p.right &&
        b.right > p.left &&
        b.top < p.bottom &&
        b.bottom > p.top
    );

  it("pointed at near a name's start, it moves right of the names below", () => {
    const out = plateTarget(
      160,
      370,
      dock,
      viewport,
      28,
      { x: 0, y: 0 },
      band,
      310,
      ink
    );
    const p = span(out);
    expect(p.top).toBe(410 + 28);
    expect(p.left).toBe(520 + 28);
    expect(covers(p)).toBe(false);
  });

  it("stays on the pointer where it is already clear", () => {
    const out = plateTarget(
      800,
      370,
      dock,
      viewport,
      28,
      { x: 0, y: 0 },
      band,
      310,
      ink
    );
    expect(out.x + 1250).toBe(800);
  });

  it("goes left of the names when the right has no room", () => {
    const wide = [{ left: 500, right: 1400, top: 495, bottom: 575 }];
    const out = plateTarget(
      700,
      370,
      dock,
      viewport,
      28,
      { x: 0, y: 0 },
      band,
      310,
      wide
    );
    expect(out.x + 1250 + 150).toBe(500 - 28);
  });

  it("stays by the pointer when neither side fits", () => {
    const full = [{ left: 100, right: 1400, top: 495, bottom: 575 }];
    const out = plateTarget(
      700,
      370,
      dock,
      viewport,
      28,
      { x: 0, y: 0 },
      band,
      310,
      full
    );
    expect(out.x + 1250).toBe(700);
  });
});

describe("plateTarget beside a line too tall to clear", () => {
  it("stands right of the pointed name and its neighbours, not on them", () => {
    // A 174px line in a 900px window under a ceiling: neither above nor
    // below fits, so it goes beside the pointer, clear of the names.
    const band = { top: 380, bottom: 554 };
    const ink = [
      { left: 101, right: 474, top: 273, bottom: 342 },
      { left: 101, right: 471, top: 380, bottom: 554 },
      { left: 101, right: 545, top: 595, bottom: 682 },
    ];
    const out = plateTarget(
      148,
      471,
      dock,
      viewport,
      28,
      { x: 0, y: 0 },
      band,
      0,
      ink
    );
    expect(out.x + 1100).toBe(545 + 28);
  });
});
