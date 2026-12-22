import { expect, test } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

editionContract("device", { listSelector: "[data-project-list]" });

test.describe("device: the unit as the interface", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "device", "Device-only UI");
  });

  test("the nav is the unit's function keys, the current one held", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const primary = page.getByRole("navigation", { name: "Primary" });
    const current = primary.getByRole("link", { name: /Experience/ });
    await expect(current).toHaveAttribute("aria-current", "page");
    await expect(current).toHaveAttribute("data-pressed", "");
    await expect(primary.getByRole("link")).toHaveCount(4);
  });

  test("the configurator's dial loads a program into the readout and memory", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const rows = page.locator("[data-project-list] [data-project]");
    const first = (await rows.nth(0).getAttribute("data-slug")) ?? "";
    const second = (await rows.nth(1).getAttribute("data-slug")) ?? "";
    const open = page.getByRole("link", { name: /^Open P\d\d/ });
    await expect(open).toHaveAttribute("href", `/projects/${first}`);

    const dial = page.getByRole("slider", { name: "Program dial" });
    await dial.focus();
    await page.keyboard.press("ArrowRight");
    await expect(dial).toHaveAttribute("aria-valuenow", "2");
    await expect(open).toHaveAttribute("href", `/projects/${second}`);
    await expect(rows.nth(1)).toHaveAttribute("data-current", "");
    await expect(rows.nth(0)).not.toHaveAttribute("data-current", "");

    // Pointing at a row of the memory tunes the unit to it.
    await rows.nth(3).getByRole("link").hover();
    await expect(dial).toHaveAttribute("aria-valuenow", "4");
  });

  test("the product page reads feature by feature, and marks the one being read", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/infinitunes");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Infinitunes"
    );
    const parts = page.locator(".product-part");
    const ids = await parts.evaluateAll((els) => els.map((el) => el.id));
    expect(ids[0]).toBe("overview");
    expect(ids.slice(-4)).toEqual([
      "specifications",
      "parts",
      "connections",
      "rating-plate",
    ]);
    await page.locator("#parts").scrollIntoViewIfNeeded();
    await page.evaluate(() =>
      document.getElementById("parts")?.scrollIntoView({ block: "center" })
    );
    await expect(page.locator("#parts")).toHaveAttribute("data-current", "");
    await expect(page.locator(".product-leader")).toHaveAttribute(
      "data-anchor",
      "board"
    );
  });

  test("the teardown's separation lever opens and closes the unit", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const lever = page.getByRole("slider", { name: "Separation" });
    await expect(lever).toHaveValue("100");
    await lever.focus();
    await page.keyboard.press("Home");
    await expect(lever).toHaveValue("0");
    await page.keyboard.press("End");
    await expect(lever).toHaveValue("100");
    // Every skill group is listed as a layer, with or without the scene.
    await expect(
      page.getByRole("heading", { name: "Layers, top down" })
    ).toBeVisible();
  });

  test("a missing page is the configurator with nothing loaded", async ({
    page,
  }) => {
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "No signal"
    );
    const memory = page.getByRole("navigation", { name: "Memory" });
    await expect(
      memory.getByRole("link", { name: /Projects/ })
    ).toHaveAttribute("href", "/projects");
  });

  test("the spec sheet prints no local address", async ({ page }) => {
    await gotoSettled(page, "/resume");
    await expect(page.locator(".datasheet")).not.toContainText("localhost");
  });
});
