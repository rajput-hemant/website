import { expect, test } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import {
  editionFromTestInfo,
  gotoSettled,
  waitForAnimationsSettled,
} from "./support/site";

// The showcase contract, held to the shared ProjectList.
editionContract("almanac", { listSelector: "[data-project-list]" });

const onlyAlmanac = () =>
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "almanac", "Almanac-only UI");
  });

test.describe("almanac planisphere", () => {
  onlyAlmanac();

  test("the disc is drawn on the server and the date ring turns the sky", async ({
    page,
  }) => {
    await page.route("**/_next/static/chunks/**", (route) => route.abort());
    await page.goto("/projects");
    // Without any script the disc, its figures and the catalogue are there.
    await expect(page.locator("svg.planisphere")).toHaveCount(1);
    await expect(
      page.locator("[data-project-list] [data-slug]").first()
    ).toBeVisible();
    await page.unroute("**/_next/static/chunks/**");

    await gotoSettled(page, "/projects");
    const ring = page.getByRole("slider", { name: /Date ring/ });
    const status = page.locator("p[aria-live]").filter({
      hasText: "Above the horizon",
    });
    const before = await ring.getAttribute("aria-valuetext");
    const first = await status.textContent();
    await page.getByRole("button", { name: "An earlier year" }).click();
    await expect(ring).not.toHaveAttribute("aria-valuetext", before ?? "");
    await page.getByRole("button", { name: "An earlier year" }).click();
    await page.getByRole("button", { name: "An earlier year" }).click();
    await expect(status).not.toHaveText(first ?? "");
  });

  test("the date ring goes round: past the last hour is the first", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const ring = page.getByRole("slider", { name: /Date ring/ });
    await ring.focus();
    await page.keyboard.press("End");
    await expect(ring).toHaveValue("23.9");
    await page.keyboard.press("ArrowRight");
    await expect(ring).toHaveValue("0");
    await page.keyboard.press("ArrowLeft");
    await expect(ring).toHaveValue("23.9");
    // Names are set inside the window only, never on the turning disc.
    await expect(page.locator("svg.planisphere .pl-disc .pl-name")).toHaveCount(
      0
    );
  });
});

test.describe("almanac chart overlays", () => {
  onlyAlmanac();

  test("overlay toggles change what the chart shows", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const href = await page
      .locator("[data-project-list] a")
      .first()
      .getAttribute("href");
    await gotoSettled(page, href ?? "/projects");
    const slot = page.locator("[data-overlays]").first();
    await expect(slot).toHaveAttribute("data-overlays", /lines/);
    const boundaries = page.getByRole("checkbox", { name: "Boundaries" });
    await page.locator("label", { has: boundaries }).click();
    await expect(boundaries).toBeChecked();
    await expect(slot).toHaveAttribute("data-overlays", /bounds/);
    const lines = page.getByRole("checkbox", { name: "Figure lines" });
    await page.locator("label", { has: lines }).click();
    await expect(lines).not.toBeChecked();
    await expect(slot).not.toHaveAttribute("data-overlays", /lines/);
    // The almanac tables come before the notes.
    await expect(
      page.getByRole("table").first().locator("caption")
    ).toBeAttached();
  });
});

test.describe("almanac instruments", () => {
  onlyAlmanac();

  test("the orrery reads a case of instruments", async ({ page }) => {
    await gotoSettled(page, "/about");
    const cases = page
      .getByRole("radiogroup")
      .or(page.getByRole("group", { name: "Read a case of instruments" }));
    const radios = cases.first().getByRole("radio");
    expect(await radios.count()).toBeGreaterThan(1);
    const second = radios.nth(1);
    await second.check({ force: true });
    await expect(second).toBeChecked();
    const turn = page.getByRole("slider", { name: /Turn the orrery/ });
    await turn.focus();
    await page.keyboard.press("ArrowRight");
    await expect(turn).not.toHaveAttribute("aria-valuenow", "0");
  });

  test("the transit needle reads who was up in a month", async ({ page }) => {
    await gotoSettled(page, "/work");
    const needle = page.getByRole("slider", { name: /Transit needle/ });
    const before = await needle.getAttribute("aria-valuetext");
    await needle.focus();
    await page.keyboard.press("Home");
    await expect(needle).not.toHaveAttribute("aria-valuetext", before ?? "");
  });

  test("the observing log prints the moon for dated entries", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    await expect(
      page.getByRole("img", { name: /moon|quarter|crescent|gibbous/i }).first()
    ).toBeVisible();
  });

  test("the 404 is an empty planisphere", async ({ page }) => {
    const response = await page.goto("/no-such-plate");
    expect(response?.status()).toBe(404);
    await expect(page.locator("svg.planisphere")).toHaveCount(1);
    await expect(page.locator("svg.planisphere [data-up]")).toHaveCount(0);
  });
});

test.describe("almanac sky at rest", () => {
  onlyAlmanac();

  test("no frames run once the page is still, even after scrolling", async ({
    page,
  }) => {
    // Count every frame callback the page asks for.
    await page.addInitScript(() => {
      const native = window.requestAnimationFrame.bind(window);
      const w: Window & { __frames?: number } = window;
      w.__frames = 0;
      window.requestAnimationFrame = (cb) => {
        w.__frames = (w.__frames ?? 0) + 1;
        return native(cb);
      };
    });
    const frames = () =>
      page.evaluate(() => {
        const w: Window & { __frames?: number } = window;
        return w.__frames ?? 0;
      });
    for (const path of ["/", "/projects"]) {
      await gotoSettled(page, path);
      await waitForAnimationsSettled(page);
      await page.mouse.move(0, 0);
      await page.evaluate(() => window.scrollTo(0, 400));
      // The opening slew and the figure drawing in take a few seconds on
      // a software renderer; after that the clock must sleep.
      await expect
        .poll(
          async () => {
            const before = await frames();
            await page.waitForTimeout(1_500);
            return (await frames()) - before;
          },
          { message: path, timeout: 20_000, intervals: [0] }
        )
        .toBeLessThan(5);
    }
  });
});
