import { expect, test } from "@playwright/test";

import { serverEnv } from "@/lib/env.server";

import { editionFromTestInfo, gotoSettled } from "./support/site";

// Ringdown's live instrument needs WebGL, which a headless browser has only
// in software: this file launches its own browser with SwiftShader on.
// Every other edition skips it.
test.use({
  launchOptions: {
    ...(serverEnv.PLAYWRIGHT_CHROMIUM_PATH !== undefined
      ? { executablePath: serverEnv.PLAYWRIGHT_CHROMIUM_PATH }
      : {}),
    args: [
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
    ],
  },
});

/**
 * Counts the live canvas's draw calls from now on, on the context itself
 * (the session keeps one canvas and one context for the visit).
 */
const COUNT_DRAWS = () => {
  const canvas = document.querySelector("canvas");
  const gl = canvas?.getContext("webgl2") ?? null;
  const counts = { draws: 0 };
  Object.assign(window, { __draws: counts });
  if (!gl) return false;
  const drawArrays = gl.drawArrays.bind(gl);
  const drawElements = gl.drawElements.bind(gl);
  gl.drawArrays = (...args) => {
    counts.draws++;
    drawArrays(...args);
  };
  gl.drawElements = (...args) => {
    counts.draws++;
    drawElements(...args);
  };
  return true;
};

test.describe("Ringdown: the live instrument", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "ringdown", "Ringdown only");
  });

  test("a press let go off the stage ends there: hovering back moves nothing", async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, "a mouse press");
    test.setTimeout(120_000);
    await gotoSettled(page, "/");
    const slot = page.locator("[data-scene-slot]").first();
    await expect(slot).toHaveAttribute("data-intro-done", "", {
      timeout: 60_000,
    });
    const live = await page
      .locator("[data-scene-live]")
      .first()
      .waitFor({ state: "attached", timeout: 5_000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!live, "needs the live scene (WebGL)");
    expect(await page.evaluate(COUNT_DRAWS)).toBe(true);
    const draws = () =>
      page.evaluate(() =>
        "__draws" in window &&
        typeof window.__draws === "object" &&
        window.__draws !== null &&
        "draws" in window.__draws
          ? Number(window.__draws.draws)
          : 0
      );
    // The figure finished: the scene comes to rest.
    await expect
      .poll(
        async () => {
          const a = await draws();
          await page.waitForTimeout(1_200);
          return (await draws()) - a;
        },
        { timeout: 30_000 }
      )
      .toBe(0);
    const box = await slot.boundingBox();
    if (!box) throw new Error("no stage");
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    // Press on the instrument, drag off it, let go outside, come back.
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 40, cy, { steps: 4 });
    await page.mouse.move(cx, box.y + box.height + 120, { steps: 6 });
    await page.mouse.up();
    await page.mouse.move(cx, cy, { steps: 6 });
    await page.mouse.move(cx + 80, cy - 40, { steps: 6 });
    await page.waitForTimeout(1_600);
    const before = await draws();
    await page.waitForTimeout(1_500);
    expect((await draws()) - before).toBe(0);
    // The next click on the instrument still pushes.
    await page.mouse.click(box.x + box.width * 0.7, box.y + box.height * 0.4);
    await expect.poll(draws, { timeout: 5_000 }).toBeGreaterThan(before);
  });

  test("About hangs the pendulum live: a retuning swings it, then it rests", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await gotoSettled(page, "/about");
    const frame = page.locator(".rd-tuning-frame");
    await frame.scrollIntoViewIfNeeded();
    const live = await frame
      .locator("[data-scene-live]")
      .waitFor({ state: "attached", timeout: 20_000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!live, "needs the live scene (WebGL)");
    // The poster's bracket gives way to the drawn pendulum.
    await expect(frame.locator("[data-scene-poster]")).toHaveAttribute(
      "data-scene-poster",
      "hidden"
    );
    expect(await page.evaluate(COUNT_DRAWS)).toBe(true);
    const draws = () =>
      page.evaluate(() =>
        "__draws" in window &&
        typeof window.__draws === "object" &&
        window.__draws !== null &&
        "draws" in window.__draws
          ? Number(window.__draws.draws)
          : 0
      );
    const quiet = async () => {
      const a = await draws();
      await page.waitForTimeout(1_200);
      return (await draws()) - a;
    };
    await expect.poll(quiet, { timeout: 20_000 }).toBe(0);
    const bob = page.locator(".rd-tuning-bob");
    const across = async () => {
      const b = await bob.boundingBox();
      const f = await frame.boundingBox();
      return b && f ? b.x + b.width / 2 - (f.x + f.width / 2) : NaN;
    };
    const restX = await across();
    await page.locator(".rd-tuning input[type=range]").focus();
    await page.keyboard.press("ArrowDown");
    // It swings at its period for a few seconds, and the bob's hold and
    // focus ring go with the drawn bob (the scene writes where it is)...
    await expect.poll(draws, { timeout: 5_000 }).toBeGreaterThan(20);
    let widest = 0;
    for (let i = 0; i < 12; i++) {
      widest = Math.max(widest, Math.abs((await across()) - restX));
      await page.waitForTimeout(60);
    }
    expect(widest).toBeGreaterThan(4);
    expect(
      await page
        .locator(".rd-tuning-swing")
        .evaluate((el) => el.style.getPropertyValue("--drawn-x"))
    ).toMatch(/px$/);
    // ...then comes to rest, and the clock sleeps, the ring back on the bob.
    await expect.poll(quiet, { timeout: 30_000 }).toBe(0);
    expect(Math.abs((await across()) - restX)).toBeLessThan(2);
  });

  test("a lost GL context is given back to the live scene once", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await gotoSettled(page, "/");
    const slot = page.locator("[data-scene-slot]").first();
    const live = await slot
      .locator("[data-scene-live]")
      .waitFor({ state: "attached", timeout: 20_000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!live, "needs the live scene (WebGL)");
    await page.evaluate(() => {
      const gl = document.querySelector("canvas")?.getContext("webgl2");
      const lose = gl?.getExtension("WEBGL_lose_context") ?? null;
      Object.assign(window, { __lose: lose });
      lose?.loseContext();
    });
    await expect(slot.locator("[data-scene-live]")).toHaveCount(0);
    await page.evaluate(() => {
      const lose =
        "__lose" in window && window.__lose instanceof Object
          ? window.__lose
          : null;
      if (lose && "restoreContext" in lose) {
        const restore = lose.restoreContext;
        if (typeof restore === "function") restore.call(lose);
      }
    });
    await expect(slot.locator("[data-scene-live]")).toHaveCount(1, {
      timeout: 10_000,
    });
  });
});
