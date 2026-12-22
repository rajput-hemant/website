import { expect, test } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The showcase contract, on the shared ProjectList the fan is built from.
editionContract("ebru", { listSelector: "[data-project-list]" });

test.describe("Ebru: the rack, the fan and the recipe", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "ebru", "Ebru only");
  });

  test("the rack has a pot for every page, and the brush stands in the current one", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const rack = page.locator(".eb-rack");
    const pots = rack.locator(".eb-pot-link");
    await expect(pots).toHaveCount(7);
    const current = rack.locator('.eb-pot-link[aria-current="page"]');
    await expect(current).toHaveCount(1);
    await expect(current).toHaveAttribute("href", "/about");
    await expect(current.locator(".eb-brush")).toBeVisible();
  });

  test("the fan is one ordered list, walked with the arrow keys", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const fan = page.locator("[data-eb-fan]");
    await expect(fan).toHaveAttribute("data-fan-live", "");
    const links = fan.locator("[data-project-link]");
    const count = await links.count();
    expect(count).toBeGreaterThan(2);

    await links.first().focus();
    await expect(fan.locator(".eb-blade").first()).toHaveAttribute(
      "data-lift",
      ""
    );
    await page.keyboard.press("ArrowRight");
    await expect(links.nth(1)).toBeFocused();
    await expect(fan.locator(".eb-blade").nth(1)).toHaveAttribute(
      "data-lift",
      ""
    );
    // The reading beside the fan follows the lifted blade.
    await expect(page.locator('[data-reading="1"]')).toHaveAttribute(
      "data-show",
      ""
    );
    await page.keyboard.press("End");
    await expect(links.nth(count - 1)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(links.first()).toBeFocused();
  });

  test("the spread is a native range that fans the blades", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const range = page.getByRole("slider", { name: "Spread the fan" });
    const fan = page.locator("[data-eb-fan]");
    const last = fan.locator(".eb-blade").last();
    const angle = () => last.evaluate((el) => getComputedStyle(el).rotate);
    const open = await angle();
    await range.focus();
    await page.keyboard.press("Home");
    await expect(fan).toHaveAttribute("style", /--spread:\s*0\.12/);
    await expect.poll(angle).not.toBe(open);
  });

  test("a touch pulls a blade free first, and opens it on the second", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "Touch only");
    await gotoSettled(page, "/projects");
    const fan = page.locator("[data-eb-fan]");
    await expect(fan).toHaveAttribute("data-fan-live", "");
    const blade = fan.locator(".eb-blade").last();
    const link = blade.locator("[data-project-link]");
    const href = (await link.getAttribute("href")) ?? "";
    await link.tap();
    await expect(blade).toHaveAttribute("data-pulled", "");
    expect(new URL(page.url()).pathname).toBe("/projects");
    await link.tap();
    await page.waitForURL((url) => url.pathname === href);
  });

  test("the recipe marks the step being read, and the sheet can be pulled", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/calculator");
    const steps = page.locator(".eb-step");
    await expect(steps).toHaveCount(5);
    for (const kind of ["ground", "comb", "pull"]) {
      await page.evaluate((id) => {
        document.getElementById(id)?.scrollIntoView({ block: "center" });
      }, `step-${kind}`);
      await expect(page.locator(`#step-${kind}`)).toHaveAttribute(
        "aria-current",
        "step"
      );
    }
    await expect(page.locator('.eb-step[aria-current="step"]')).toHaveCount(1);
    // The book's own sheet stands at the last step, live bath or not.
    await expect(page.locator("#step-pull .eb-tipped").first()).toBeVisible();
  });

  test("with motion off the recipe still reads in full, and nothing is pulled live", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/projects/calculator");
    await expect(page.locator(".eb-step")).toHaveCount(5);
    await expect(
      page.getByRole("button", { name: "Pull the sheet" })
    ).toBeHidden();
  });

  test("a missing page is the fan's empty state, with every page on a blank card", async ({
    page,
  }) => {
    const response = await page.goto("/no-such-sheet");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "No sheet in the fan" })
    ).toBeVisible();
    const cards = page
      .getByRole("navigation", { name: "Every page of the book" })
      .getByRole("link");
    await expect(cards).toHaveCount(8);
  });
});
