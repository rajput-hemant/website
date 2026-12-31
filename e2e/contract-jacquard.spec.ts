import { expect, test } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";
import { expectSwipeScrollsRange } from "./support/touch";

// Jacquard's index is a drawdown matrix: a real table whose row headers link
// each project, in the tab order from the first paint.
editionContract("jacquard", { listSelector: "table[data-matrix]" });

test.describe("jacquard: the draft under a finger", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      !isMobile || editionFromTestInfo(testInfo) !== "jacquard",
      "runs on the jacquard phone project"
    );
  });

  test("an upright swipe on the threading scrolls; a sideways drag or a tap points at a thread", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const slider = page.locator("[data-end-slider]");
    await expectSwipeScrollsRange(page, slider, () =>
      slider.getAttribute("aria-valuenow")
    );
    // What the finger chose stays named in the readout after it lifts.
    const readout = page.locator("[data-draft-readout]");
    await expect(readout).not.toHaveText(
      (await readout.getAttribute("data-rest")) ?? ""
    );
  });

  test("the first screen holds the cloth", async ({ page }) => {
    await gotoSettled(page, "/");
    const slot = page.locator('[data-scene-slot][data-scene-route="home"]');
    const box = await slot.boundingBox();
    const height = page.viewportSize()?.height ?? 0;
    expect(box).not.toBeNull();
    // At least half the cloth's slot is above the fold.
    expect((box?.y ?? height) + (box?.height ?? 0) / 2).toBeLessThan(height);
  });
});

test.describe("jacquard on paper", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      isMobile || editionFromTestInfo(testInfo) !== "jacquard",
      "runs on the jacquard desktop project"
    );
  });

  test("a project prints its own cloth, and the drawdown prints as strips", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/infinitunes");
    const cloth = page.locator("[data-print-cloth]");
    await expect(cloth).toBeHidden();
    await page.emulateMedia({ media: "print" });
    await expect(cloth).toBeVisible();
    await page.emulateMedia({ media: "screen" });
    await gotoSettled(page, "/projects");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("table[data-matrix]")).toBeHidden();
    await expect(page.locator("[data-matrix-strips]")).toBeVisible();
  });
});

// Round 7: under a finger the draft is covered, so what it points at is
// written just under the grid while it touches.
test.describe("jacquard draft under a finger", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "jacquard" || !isMobile,
      `runs on the jacquard phone project (mobile: ${isMobile})`
    );
  });

  test("a tap on a pick writes it under the grid, then the tip clears", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const grid = page.locator("[data-draft-grid]").first();
    await grid.scrollIntoViewIfNeeded();
    const box = await grid.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    await page.touchscreen.tap(
      box.x + box.width * 0.3,
      box.y + box.height * 0.6
    );
    const tip = page.locator("[data-draft-tip]").first();
    await expect(tip).toBeVisible();
    await expect(tip).toContainText(/Pick \d+/);
    const at = await tip.boundingBox();
    expect(at && at.y >= box.y + box.height).toBe(true);
    await expect(tip).toBeHidden({ timeout: 4000 });
  });
});

test.describe("jacquard: round 8 small fixes", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "jacquard",
      `runs on the jacquard projects (mobile: ${isMobile})`
    );
  });

  test("a phone's threading draft letters at 10px or more", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the phone draft is the wide, scrolled one");
    await gotoSettled(page, "/about");
    const size = await page.locator(".loom-draft svg").evaluate((svg) => {
      const label = svg.querySelector(".lift-name");
      const units = svg.getAttribute("viewBox")?.split(" ")[2];
      if (!label || !units) return 0;
      const scale = svg.getBoundingClientRect().width / Number(units);
      return parseFloat(getComputedStyle(label).fontSize) * scale;
    });
    expect(size).toBeGreaterThanOrEqual(10);
  });
});
