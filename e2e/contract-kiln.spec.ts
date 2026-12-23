import { pages } from "@/flavors/kiln/content";
import { expect, test, type Page } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The showcase contract, held to the shared ProjectList.
editionContract("kiln", { listSelector: "[data-project-list]" });

const DETAIL = "/projects/infinitunes";

/** Layout shift so far, summed from the buffered entries the page saw. */
const shift = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let total = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if ("value" in entry && typeof entry.value === "number") {
              const recent =
                "hadRecentInput" in entry && entry.hadRecentInput === true;
              if (!recent) total += entry.value;
            }
          }
        }).observe({ type: "layout-shift", buffered: true });
        setTimeout(() => resolve(total), 300);
      })
  );

/**
 * A browser with no WebGL at all: every WebGL context request comes back
 * empty. Written as a string so it runs before any page script.
 */
const withoutWebGL = (page: Page) =>
  page.addInitScript(`(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /webgl/i.test(String(type)) ? null : original.call(this, type, ...rest);
    };
  })();`);

test.describe("kiln: the studio shelf", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "kiln", "Kiln-only UI");
  });

  test("the shelf steps pot by pot, the centred one marked", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const items = page.locator("[data-rail] [data-project]");
    await expect(items.first()).toBeVisible();
    const next = page.getByRole("button", { name: "Next piece" });
    await expect(next).toBeEnabled();
    await expect(page.locator("[data-centre]")).toHaveCount(1);
    const first = await page.locator("[data-centre]").getAttribute("data-slug");
    await next.click();
    await expect
      .poll(() => page.locator("[data-centre]").getAttribute("data-slug"))
      .not.toBe(first);
    await expect(page.getByText(/^2 of \d+$/)).toBeVisible();
  });

  test("a pot's link leads to its page on the wheel", async ({ page }) => {
    await gotoSettled(page, "/projects");
    await page
      .locator("[data-rail] [data-project-link]")
      .first()
      .press("Enter");
    await expect(page).toHaveURL(/\/projects\/[^/]+$/);
    await expect(page.getByText(/on the wheel/i).first()).toBeVisible();
  });

  test("the shelf and the wheel load without shifting", async ({ page }) => {
    for (const path of [
      "/projects",
      DETAIL,
      "/about",
      "/lab/signature-field",
    ]) {
      await gotoSettled(page, path);
      await page.waitForTimeout(1_500);
      expect(await shift(page), path).toBeLessThan(0.01);
    }
  });
});

test.describe("kiln: the wheel", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "kiln", "Kiln-only UI");
  });

  test("the cutting wire reads the wall as it cuts", async ({ page }) => {
    await gotoSettled(page, DETAIL);
    const wire = page.getByRole("slider", { name: "The cutting wire" });
    await expect(wire).toHaveValue("0");
    await wire.focus();
    await page.keyboard.press("End");
    await expect(wire).toHaveValue("100");
    await expect(page.locator("output").first()).toContainText(
      /Wall [\d.]+ mm/
    );
  });

  test("a glaze test tile dips the pot and reads the notes", async ({
    page,
  }) => {
    await gotoSettled(page, DETAIL);
    const tiles = page.getByRole("radiogroup").or(page.locator("fieldset"));
    const radios = tiles.first().getByRole("radio");
    expect(await radios.count()).toBeGreaterThan(1);
    await expect(radios.first()).toBeChecked();
    await radios.nth(1).check({ force: true });
    await expect(radios.nth(1)).toBeChecked();
    await expect(page.locator(".bench-reading")).toContainText(/dipped in/i);
  });

  test("without WebGL the wheel keeps its drawing and every control", async ({
    page,
  }) => {
    await withoutWebGL(page);
    await gotoSettled(page, DETAIL);
    await expect(page.locator(".stage svg").first()).toBeVisible();
    const wire = page.getByRole("slider", { name: "The cutting wire" });
    await wire.focus();
    await page.keyboard.press("End");
    await expect(page.locator("output").first()).toContainText(/Wall/);
    await gotoSettled(page, "/projects");
    // The centred bay shows its pot from the stage's own poster.
    await expect(
      page.locator("[data-centre] [data-scene-poster] svg")
    ).toBeVisible();
    await expect(page.locator(".rail-plate").nth(1)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Next piece" })
    ).toBeEnabled();
  });
});

test.describe("kiln: the maker's stamps and the firing chart", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "kiln", "Kiln-only UI");
  });

  test("a stamp for every page, the current one pressed", async ({ page }) => {
    await gotoSettled(page, "/work");
    const stamps = page.getByRole("navigation", { name: "Maker's stamps" });
    for (const entry of pages) {
      await expect(
        stamps.getByRole("link", { name: entry.label, exact: true })
      ).toHaveAttribute("href", entry.href);
    }
    await expect(stamps.locator('a[aria-current="page"]')).toHaveAttribute(
      "href",
      "/work"
    );
  });

  test("the pyrometer reads the kiln month by month", async ({ page }) => {
    await gotoSettled(page, "/about");
    const dial = page.getByRole("slider", { name: "Read the pyrometer" });
    const before = await dial.getAttribute("aria-valuetext");
    expect(before).toMatch(/degrees/);
    await dial.focus();
    await page.keyboard.press("Home");
    await expect(dial).not.toHaveAttribute("aria-valuetext", before ?? "");
  });

  test("the kiln log opens a firing's notes", async ({ page }) => {
    await gotoSettled(page, "/work");
    // The current firing starts open; the one before it starts closed.
    const closed = page.locator("details.ledger-row").nth(1);
    await expect(closed).not.toHaveAttribute("open");
    await closed.locator("summary").click();
    await expect(closed).toHaveAttribute("open", "");
  });
});
