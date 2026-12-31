import { expect, test } from "@playwright/test";

import { serverEnv } from "@/lib/env.server";

import { editionFromTestInfo, gotoSettled } from "./support/site";

// Benchlight's live bench needs WebGL, which a headless browser has only in
// software: this file launches its own browser with SwiftShader on, the
// slowest GPU the bench is likely to meet. Every other edition skips it.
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
  // The suite records a trace of every test, and its screenshots are a
  // screencast: each frame the bench draws is copied out and encoded
  // too, on the same starved cores as SwiftShader. Measured under a load
  // of 17 to 19: with the trace the bench drew 6 to 8 frames a second at
  // its least ratio and went to the poster, as its monitor should below
  // 10; without it 10 to 16, and it held. The trace measured itself, not
  // the bench, so this file goes without one; what it asserts is unchanged.
  trace: "off",
});

/** Counts the live canvas's draw calls from now on, on its own context. */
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

test.describe("Benchlight: the live bench on a slow GPU", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "benchlight",
      "Benchlight only"
    );
  });

  test("survives the lamp and three strikes, then sleeps", async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, "the lamp is a mouse's");
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled(page, "/");
    const live = page.locator("[data-scene-live]").first();
    const started = await live
      .waitFor({ state: "attached", timeout: 30_000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!started, "needs the live bench (WebGL)");
    await expect(page.locator("html")).toHaveAttribute("data-bn-bench", "", {
      timeout: 60_000,
    });
    const stage = page.locator(".bn-stage").first();
    await stage.scrollIntoViewIfNeeded();
    const box = await stage.boundingBox();
    if (!box) throw new Error("no stage");
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    // The lamp swept across the bench, then three throws of the switch.
    for (let k = 0; k < 3; k++) {
      await page.mouse.move(box.x + 40, cy, { steps: 2 });
      await page.mouse.move(box.x + box.width - 40, cy - 30, { steps: 12 });
    }
    for (let k = 0; k < 3; k++) {
      await page.mouse.click(cx, cy);
      await page.waitForTimeout(2_500);
    }
    await expect(live).toBeAttached();
    // Let go of the bench: it comes to rest and draws nothing more.
    await page.mouse.move(2, 2);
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
    await expect(live).toBeAttached();
  });
});
