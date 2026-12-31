import { expect, test, type Page } from "@playwright/test";

import { projects } from "@/content/fallback";
import { orderProjectsForCatalog } from "@/lib/data/project-order";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";
import { expectSwipeScrollsRange } from "./support/touch";

// The shared showcase contract: the schedule of pieces is the shared
// ProjectList, in the server HTML and in the tab order as it stands.
editionContract("maquette", { listSelector: "[data-project-list]" });

const first = orderProjectsForCatalog([...projects])[0];

/** Counts every WebGL draw call the page makes, from before its first script. */
async function countDraws(page: Page) {
  await page.addInitScript(() => {
    let draws = 0;
    Object.defineProperty(window, "mqDraws", {
      get: () => draws,
      configurable: true,
    });
    const names = [
      "drawArrays",
      "drawElements",
      "drawArraysInstanced",
      "drawElementsInstanced",
      "drawRangeElements",
    ];
    for (const ctor of [WebGLRenderingContext, WebGL2RenderingContext]) {
      for (const name of names) {
        const draw: unknown = Reflect.get(ctor.prototype, name);
        if (typeof draw !== "function") continue;
        Reflect.set(
          ctor.prototype,
          name,
          function (this: unknown, ...args: unknown[]) {
            draws += 1;
            const out: unknown = Reflect.apply(draw, this, args);
            return out;
          }
        );
      }
    }
  });
  return async () =>
    Number(await page.evaluate((): unknown => Reflect.get(window, "mqDraws")));
}

/** No WebGL at all: the model is its drawing, as on a machine without it. */
async function withoutWebGl(page: Page) {
  await page.addInitScript(() => {
    const get: unknown = Reflect.get(HTMLCanvasElement.prototype, "getContext");
    if (typeof get !== "function") return;
    Reflect.set(
      HTMLCanvasElement.prototype,
      "getContext",
      function (this: unknown, ...args: unknown[]) {
        if (String(args[0]).startsWith("webgl")) return null;
        const out: unknown = Reflect.apply(get, this, args);
        return out;
      }
    );
  });
}

test.describe("the maquette's own showcase", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "maquette", "Maquette-only UI");
  });

  test("stepping through the site opens the piece's vitrine and focuses the model on it", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const vitrine = page.getByRole("complementary", { name: "Vitrine" });
    // It opens on the newest piece standing, with the whole site in view.
    await expect(vitrine).toContainText("Newest on the site");
    await expect(page.locator("[data-scene-slot]")).toHaveAttribute(
      "data-scene-board",
      /^\|/
    );
    await page.getByRole("button", { name: "Next piece" }).click();
    await expect(vitrine).toContainText(first?.name ?? "");
    const slot = page.locator("[data-scene-slot]");
    await expect(slot).toHaveAttribute(
      "data-scene-board",
      new RegExp(`^${first?.slug ?? ""}\\|`)
    );
    // The arrow keys step on from the step buttons.
    await page.getByRole("button", { name: "Next piece" }).press("ArrowRight");
    await expect(vitrine).toContainText("Piece 02");
    await page.getByRole("button", { name: "Whole site" }).click();
    await expect(slot).toHaveAttribute("data-scene-board", /^\|/);
  });

  test("focusing a row in the schedule picks its piece", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const list = page.locator("[data-project-list]");
    const third = list.locator("[data-project]").nth(2);
    const name = (await third.getAttribute("data-slug")) ?? "";
    await third.locator("a").focus();
    await expect(page.locator("[data-scene-slot]")).toHaveAttribute(
      "data-scene-board",
      new RegExp(`^${name}\\|`)
    );
  });

  test("the material filter fades the rows cut from anything else", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    await page.getByText("Basswood", { exact: true }).click();
    await expect(page.getByRole("radio", { name: "Basswood" })).toBeChecked();
    const other = page
      .locator('[data-project]:not([data-status="wip"])')
      .first();
    await expect
      .poll(() => other.evaluate((el) => Number(getComputedStyle(el).opacity)))
      .toBeLessThan(1);
  });

  test("the project page's section plane is a native slider tied to the story", async ({
    page,
  }) => {
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const plane = page.getByRole("slider", { name: /Section plane/ });
    await expect(plane).toBeVisible();
    await plane.focus();
    // Focusing it may scroll the story on a section, which sets the plane
    // itself; the keys still win once that has landed.
    await expect(async () => {
      await page.keyboard.press("End");
      await expect(plane).toHaveAttribute(
        "aria-valuetext",
        "Whole piece, nothing cut",
        { timeout: 1_000 }
      );
    }).toPass();
    await page.keyboard.press("Home");
    await expect(plane).toHaveAttribute("aria-valuetext", /^Cut at bay 1 of/);
    await expect(page.locator("output")).toContainText("Cut A at bay 01");
    // Each part of the story is a numbered cut.
    await expect(page.getByText(/^Cut 01 of/)).toBeVisible();
  });

  test("the work page's sun dial moves the study's time", async ({ page }) => {
    await gotoSettled(page, "/work");
    const dial = page.getByRole("slider", {
      name: /Time of day|Swing the lamp/,
    });
    const before = await dial.getAttribute("aria-valuetext");
    await dial.focus();
    await page.keyboard.press("Home");
    await expect(dial).not.toHaveAttribute("aria-valuetext", before ?? "");
    await expect(dial).toHaveAttribute("aria-valuetext", /^07:00/);
  });

  test("the lift panel stands its car at the current floor", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    await expect(page.locator(".mq-lift")).toHaveAttribute("data-floor", "1");
    await gotoSettled(page, "/resume");
    await expect(page.locator(".mq-lift")).toHaveAttribute("data-floor", "-1");
  });

  test("the resume has no model and its sheet starts in the first screen", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    await expect(page.locator("[data-scene-slot]")).toHaveCount(0);
    const sheet = await page.locator(".spec-sheet").boundingBox();
    const height = page.viewportSize()?.height ?? 0;
    expect(sheet?.y ?? Infinity).toBeLessThan(height * 0.6);
  });

  test("the 404 sets foam blocks down, five at most", async ({ page }) => {
    await page.goto("/no-such-page");
    const place = page.getByRole("button", { name: "Set a block down" });
    await place.click();
    await expect(page.getByText("1 of 5 blocks")).toBeVisible();
    await expect(page.locator("[data-scene-slot]")).toHaveAttribute(
      "data-scene-board",
      /drop:1,/
    );
    for (let k = 0; k < 6; k++) await place.click();
    await expect(page.getByText("5 of 5 blocks")).toBeVisible();
    await page.getByRole("button", { name: "Clear the site" }).click();
    await expect(page.getByText("0 of 5 blocks")).toBeVisible();
  });

  test("the work page's drawing stands only up to the storey being read", async ({
    page,
  }) => {
    await withoutWebGl(page);
    await gotoSettled(page, "/work");
    const poster = page.locator("[data-scene-poster]");
    await expect(poster.locator("[data-mq-block]").first()).toBeAttached();
    await expect(poster.locator("[data-mq-planned]")).toHaveCount(0);
    // The oldest role is the foot of the building: everything above it is planned.
    const ids = await page
      .locator("#notes-heading ~ * [id]")
      .evaluateAll((els) => els.map((el) => el.id));
    const oldest = ids.at(-1) ?? "";
    await page.locator(`[id="${oldest}"]`).scrollIntoViewIfNeeded();
    await page.evaluate((id) => {
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    }, oldest);
    await expect
      .poll(() => poster.locator("[data-mq-planned]").count())
      .toBeGreaterThan(0);
  });

  test("the lab's test blocks open their test when clicked on the model", async ({
    page,
  }) => {
    await gotoSettled(page, "/lab");
    const slot = page.locator("[data-scene-slot]");
    await expect(slot).toHaveAttribute("data-scene-route", "lab");
    const block = page.locator('[data-mq-block^="test:"]').first();
    const id = (await block.getAttribute("data-mq-block")) ?? "";
    const box = await block.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.click(
      (box?.x ?? 0) + (box?.width ?? 0) / 2,
      (box?.y ?? 0) + (box?.height ?? 0) * 0.6
    );
    await page.waitForURL(`**/lab/${id.replace(/^test:/, "")}`);
  });

  test("the ask page sets its cards out on a review table", async ({
    page,
  }) => {
    await gotoSettled(page, "/ask");
    const slot = page.locator("[data-scene-slot]");
    await expect(slot).toHaveAttribute("data-scene-route", "ask");
    await expect(page.getByText(/White card, answered: \d+/)).toBeVisible();
  });

  test("the utility sheets carry the edition's title block", async ({
    page,
  }) => {
    for (const path of ["/owner", "/lab/signature-field"]) {
      await gotoSettled(page, path);
      await expect(page.locator(".mq-title-block")).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  });

  test("on a phone the cut follows the reader in a strip over the story", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const story = page.getByRole("heading", { name: "The story, cut by cut" });
    await story.scrollIntoViewIfNeeded();
    await page.mouse.wheel(0, 900);
    const strip = page.getByText(/^Cut A · bay \d+ of \d+$/);
    await expect(strip).toBeVisible();
    const top = await strip.boundingBox();
    expect(top?.y ?? Infinity).toBeLessThan(80);
  });
});

/**
 * L13: every redesigned room's model draws nothing once it has settled.
 * Draw calls are counted at the WebGL context; a room on its drawing (no
 * WebGL, or demoted) draws none by construction, and says so.
 */
test.describe("the maquette's model idles", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "maquette" || isMobile,
      "Maquette desktop only"
    );
  });

  for (const path of [
    "/",
    "/projects",
    `/projects/${first?.slug ?? ""}`,
    "/work",
    "/lab",
    "/now",
    "/about",
    "/ask",
    "/no-such-page",
  ]) {
    test(`no frames at rest on ${path}`, async ({ page }, testInfo) => {
      test.setTimeout(60_000);
      const draws = await countDraws(page);
      await page.goto(path);
      await page.mouse.move(2, 2);
      // Wait for the scene to take over, if it will.
      const live = await page
        .locator("[data-scene-live]")
        .first()
        .waitFor({ state: "attached", timeout: 12_000 })
        .then(() => true)
        .catch(() => false);
      // Settled: a whole second with no draw.
      await expect(async () => {
        const before = await draws();
        await page.waitForTimeout(1_000);
        expect(await draws()).toBe(before);
      }).toPass({ timeout: 20_000 });
      const settled = await draws();
      if (live) expect(settled).toBeGreaterThan(0);
      // And it stays that way.
      await page.waitForTimeout(3_000);
      expect(await draws()).toBe(settled);
      testInfo.annotations.push({
        type: "idle",
        description: `${path}: ${live ? "live scene" : "drawing"}, ${settled} draws to settle, 0 in 3 s at rest`,
      });
    });
  }
});

test.describe("the maquette's smaller rooms", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "maquette", "Maquette-only UI");
  });

  test("now and about each stand a model of their own", async ({ page }) => {
    for (const path of ["/now", "/about"]) {
      await gotoSettled(page, path);
      await expect(page.locator("[data-scene-slot]").first()).toBeVisible();
    }
  });

  test("the server's poster draws what the live scene does: pins, trees, the figure and the project's cut", async ({
    page,
  }) => {
    // The HTML as served, before any script: the poster is the first paint.
    const home = await (await page.request.get("/")).text();
    expect(home).toContain("m-flock");
    expect(home).toContain("m-figure");
    expect(home).toContain("data-mq-pin");
    const project = await (
      await page.request.get("/projects/infinitunes")
    ).text();
    expect(project).toContain("data-mq-cut-face");
  });

  test("now does not scroll sideways on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoSettled(page, "/now");
    const wide = await page.evaluate(
      () => document.documentElement.scrollWidth
    );
    expect(wide).toBeLessThanOrEqual(390);
  });
});

test.describe("maquette: the shadow study under a finger and a mouse", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "maquette", "maquette only");
  });

  test("a scroll swipe that starts on it leaves its value; a sideways drag or a tap sets it", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "touch on a phone");
    await gotoSettled(page, "/");
    const range = page.getByRole("slider", {
      name: "Time of day for the shadow study",
    });
    await expect(range).toBeAttached({ timeout: 15_000 });
    await expectSwipeScrollsRange(page, range, () =>
      range.getAttribute("aria-valuetext")
    );
  });

  test("a mouse click on it still sets it", async ({ page, isMobile }) => {
    test.skip(isMobile, "a mouse");
    await gotoSettled(page, "/");
    const range = page.getByRole("slider", {
      name: "Time of day for the shadow study",
    });
    await range.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const before = await range.getAttribute("aria-valuetext");
    const box = await range.boundingBox();
    expect(box).not.toBeNull();
    const b = box ?? { x: 0, y: 0, width: 0, height: 0 };
    await page.mouse.click(b.x + b.width * 0.15, b.y + b.height / 2);
    await expect
      .poll(() => range.getAttribute("aria-valuetext"))
      .not.toBe(before);
    const left = await range.getAttribute("aria-valuetext");
    await page.mouse.click(b.x + b.width * 0.85, b.y + b.height / 2);
    await expect
      .poll(() => range.getAttribute("aria-valuetext"))
      .not.toBe(left);
  });
});

test("nothing shifts on a slow parse of the home or a project page", async ({
  page,
}, testInfo) => {
  test.skip(editionFromTestInfo(testInfo) !== "maquette", "Maquette-only UI");
  await page.addInitScript(() => {
    let total = 0;
    Object.defineProperty(window, "mqShift", {
      get: () => total,
      configurable: true,
    });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (Reflect.get(entry, "hadRecentInput") !== true) {
          total += Number(Reflect.get(entry, "value"));
        }
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  for (const path of ["/", `/projects/${first?.slug ?? ""}`]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(2_000);
    const shift = Number(
      await page.evaluate((): unknown => Reflect.get(window, "mqShift"))
    );
    expect(shift, path).toBeLessThanOrEqual(0.001);
  }
});
