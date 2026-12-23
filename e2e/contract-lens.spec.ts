import { expect, test } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The rack is the shared ProjectList itself: every plate is a link in the
// tab order, and a focused plate comes forward and sharp.
editionContract("lens", { listSelector: "[data-project-list]" });

// Lens's own pieces: the turret, the rack, the rail, the trace, the rings,
// the empty rack and the fallbacks. Each runs on both lens projects.
test.describe("lens showcase", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "lens",
      `runs on the lens projects (mobile: ${isMobile})`
    );
  });

  test("the turret puts the current page in the beam and turns to the next", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/work");
    const nav = page.getByRole("navigation", { name: "Pages" });
    await expect(nav.locator("[aria-current=page]")).toHaveText(/Experience/);
    // In the beam and two either side on a wide header (one on a phone),
    // plus the knurled ends.
    await expect(nav.locator(".turret-ring a")).toHaveCount(isMobile ? 3 : 5);
    const all = page.getByRole("navigation", { name: "All pages" });
    for (const href of [
      "/",
      "/projects",
      "/work",
      "/lab",
      "/about",
      "/now",
      "/ask",
      "/resume",
    ]) {
      await expect(all.locator(`a[href="${href}"]`)).toHaveCount(1);
    }
    await nav.getByRole("link", { name: "Next objective: Lab" }).click();
    await expect(page).toHaveURL(/\/lab$/);
    await expect(nav.locator("[aria-current=page]")).toHaveText(/Lab/);
  });

  test("tabbing through the turret brings the next objective round", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a keyboard path");
    await gotoSettled(page, "/");
    const nav = page.getByRole("navigation", { name: "Pages" });
    await nav.locator('.turret-ring a[href="/projects"]').focus();
    await page.keyboard.press("Tab");
    await expect(nav.locator('.turret-ring a[href="/work"]')).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(nav.locator('.turret-ring a[href="/lab"]')).toBeFocused();
  });

  test("a 404 puts no page in the beam and shows the empty rack", async ({
    page,
  }) => {
    await page.goto("/no-plate-here");
    await expect(
      page.getByRole("heading", { level: 1, name: /focal point/ })
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Pages" }).locator("[aria-current]")
    ).toHaveCount(0);
    await expect(page.locator(".rack-empty")).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Pages on the bench" })
        .getByRole("link")
    ).toHaveCount(8);
  });

  test("scrolling pulls focus from plate to plate", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const plates = page.locator(".rack-plate");
    /** A plate's blur radius in px. */
    const blur = (i: number) =>
      plates
        .nth(i)
        .evaluate((el) =>
          Number(
            /blur\(([\d.]+)px\)/.exec(getComputedStyle(el).filter)?.[1] ?? -1
          )
        );
    await expect.poll(() => blur(0)).toBeLessThan(0.5);
    expect(await blur(2)).toBeGreaterThan(2);
    await page
      .locator(".rack-stop")
      .nth(2)
      .evaluate((el) => {
        scrollTo({ top: el.getBoundingClientRect().top + scrollY });
      });
    await expect.poll(() => blur(2)).toBeLessThan(0.5);
    expect(await blur(0)).toBeGreaterThan(2);
  });

  test("a plate focused by keyboard is sharp and comes forward", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a keyboard path");
    await gotoSettled(page, "/projects");
    const link = page.locator("[data-project-link]").nth(4);
    await link.focus();
    const plate = page.locator(".rack-plate").nth(4);
    await expect
      .poll(() => plate.evaluate((el) => getComputedStyle(el).filter))
      .toMatch(/^blur\(0(\.0\d*)?px\)$/);
    await expect(link).toBeInViewport();
  });

  test("with reduced motion the rack is a still column of plates", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/projects");
    const filters = await page
      .locator(".rack-plate")
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).filter));
    expect(filters.every((f) => f === "none")).toBe(true);
    await expect(page.locator(".rack-scale")).toBeHidden();
  });

  test("elements on the rail bring their parts into the beam", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/projects/infinitunes");
    const elements = page.getByRole("group", { name: /The bench/ });
    const boxes = elements.getByRole("checkbox");
    const panels = page.locator(".rail-panel");
    await expect(boxes.nth(0)).toBeChecked();
    await expect(boxes.nth(1)).toBeChecked();
    await expect(panels.nth(0)).toBeVisible();
    await expect(panels.nth(1)).toBeVisible();
    await expect(panels.nth(2)).toBeHidden();
    if (!isMobile) {
      // Two in the beam are read side by side.
      const a = await panels.nth(0).boundingBox();
      const b = await panels.nth(1).boundingBox();
      expect(a && b && Math.abs(a.y - b.y) < 2 && b.x > a.x).toBe(true);
    }
    await boxes.nth(2).check({ force: true });
    await expect(panels.nth(2)).toBeVisible();
    await expect(panels.nth(2)).toContainText("Next.js");
    await boxes.nth(0).uncheck({ force: true });
    await expect(panels.nth(0)).toBeHidden();
  });

  test("sliding an element along the bench moves the focus, and says where", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/infinitunes");
    const readout = page.locator("[data-rail-readout]");
    const before = await readout.textContent();
    expect(before).toMatch(/focus/i);
    const ray = page.locator("[data-rail-ray]").first();
    const path = await ray.getAttribute("d");
    const second = page
      .getByRole("group", { name: /The bench/ })
      .getByRole("checkbox")
      .nth(1);
    await second.focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowLeft");
    await expect(readout).toHaveText(
      /Focus \d+ mm (short of|past) the image plane/
    );
    await expect(readout).not.toHaveText(before ?? "");
    expect(await ray.getAttribute("d")).not.toBe(path);
    // Sliding is not toggling: the element is still in the beam.
    await expect(second).toBeChecked();
  });

  test("a project prints every part, without the rail", async ({ page }) => {
    await gotoSettled(page, "/projects/infinitunes");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".rail-bench")).toBeHidden();
    for (const panel of await page.locator(".rail-panel").all()) {
      await expect(panel).toBeVisible();
    }
  });

  test("the field and a decentred element re-trace the beam", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const trace = page.locator(".trace");
    await expect(
      trace.getByText("Comes to focus today, on the axis")
    ).toBeVisible();
    const before = await trace.locator(".trace-ray").first().getAttribute("d");
    const field = trace.getByRole("slider", { name: "Field" });
    await field.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(trace.locator("output")).toHaveText("+1.0°");
    // A tilted beam still focuses today, but off the axis: the readout says so.
    await expect(
      trace.getByText(/Comes to focus today, [\d.]+ (above|below) the axis/)
    ).toBeVisible();
    expect(
      await trace.locator(".trace-ray").first().getAttribute("d")
    ).not.toBe(before);
    const element = trace.getByRole("slider", { name: /Decentre element 01/ });
    await element.focus();
    await page.keyboard.press("ArrowUp");
    await expect(element).toHaveAttribute("aria-valuetext", /up/);
    await trace.getByRole("button", { name: "Realign" }).click();
    await expect(
      trace.getByText("Comes to focus today, on the axis")
    ).toBeVisible();
  });

  test("a focus ring turns to the next tool", async ({ page }) => {
    await gotoSettled(page, "/about");
    const ring = page.getByRole("slider", { name: "Turn the Frontend ring" });
    await expect(ring).toHaveAttribute("aria-valuetext", "HTML");
    await ring.focus();
    await page.keyboard.press("ArrowRight");
    await expect(ring).toHaveAttribute("aria-valuetext", "CSS");
    await expect(
      page.locator(".ring-item[data-read]", { hasText: "CSS" })
    ).toHaveCount(1);
  });

  test("without WebGL every page keeps its drawn lens and its content", async ({
    page,
  }) => {
    // No WebGL at all: every request for a webgl context answers null.
    await page.addInitScript({
      content: `{
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
          return String(type).startsWith("webgl") ? null : original.call(this, type, ...rest);
        };
      }`,
    });
    for (const path of ["/", "/projects/infinitunes"]) {
      await gotoSettled(page, path);
      await page.waitForTimeout(1_500);
      await expect(page.locator("[data-scene-live]")).toHaveCount(0);
      await expect(page.locator("[data-scene-poster]").first()).toBeVisible();
      await expect(page.locator("h1")).toBeVisible();
    }
    await gotoSettled(page, "/projects");
    await expect(page.locator("[data-project-link]")).toHaveCount(9);
  });
});
