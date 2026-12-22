import { expect, test } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import {
  editionFromTestInfo,
  gotoSettled,
  waitForNetworkIdleBounded,
} from "./support/site";

// The Darkroom's light table is the shared ProjectList itself: every frame
// on the contact sheet is a link in the tab order.
editionContract("darkroom", { listSelector: "[data-project-list]" });

// Darkroom's own pieces: the light table, the enlarger, the test strip, the
// sleeve page and the rebate nav. Each runs on both darkroom projects.
test.describe("darkroom showcase", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "darkroom",
      `runs on the darkroom projects (mobile: ${isMobile})`
    );
  });

  test("the rebate is the primary nav and rings the page you are on", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const nav = page.getByRole("navigation", { name: "Primary" });
    const current = nav.locator("[aria-current=page]");
    await expect(current).toHaveCount(1);
    await expect(current).toContainText("Experience");
    await expect(nav.getByRole("link", { name: /Projects/ })).toHaveAttribute(
      "href",
      "/projects"
    );
  });

  test("x crosses the frame under the loupe, and the cross is kept", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a keyboard path; touch picks up the loupe instead");
    await gotoSettled(page, "/projects");
    const frame = page.locator("[data-project][id]").first();
    const slug = await frame.getAttribute("data-slug");
    expect(slug).toBeTruthy();
    await frame.locator(".frame-link").focus();
    await page.keyboard.press("x");
    await expect(frame).toHaveAttribute("data-crossed", "");
    await expect(page.getByText("1 crossed by you")).toBeVisible();

    await page.reload();
    await waitForNetworkIdleBounded(page);
    const again = page.locator(`#project-${slug ?? ""}`);
    await expect(again).toHaveAttribute("data-crossed", "");

    await page.getByRole("button", { name: "Rub them all out" }).click();
    await expect(again).not.toHaveAttribute("data-crossed", "");
    await expect(page.getByText("No crosses yet")).toBeVisible();
  });

  test("touch picks up the loupe and a tap chooses a frame", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the touch path");
    await gotoSettled(page, "/projects");
    const pick = page.getByRole("button", { name: /Pick up the loupe/ });
    await pick.click();
    await expect(
      page.getByRole("button", { name: /Put the loupe down/ })
    ).toHaveAttribute("aria-pressed", "true");
    await page.locator("[data-project][id] .frame-link").first().tap();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(page.getByRole("link", { name: /Print it up/ })).toBeVisible();
  });

  test("wax circles one status and leaves the rest pale", async ({ page }) => {
    await gotoSettled(page, "/projects");
    await page.locator(".wax-option", { hasText: "Fixed" }).click();
    const other = page
      .locator('[data-project]:not([data-status="maintained"])')
      .first();
    await expect
      .poll(() => other.evaluate((el) => Number(getComputedStyle(el).opacity)))
      .toBeLessThan(0.5);
    const fixed = page.locator('[data-project][data-status="maintained"]');
    await expect(fixed.first()).toHaveCSS("opacity", "1");
  });

  test("the enlarger head is a range input that crops the print", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/calculator");
    const head = page.getByRole("slider", { name: "Enlarger" });
    await expect(head).toHaveAttribute("aria-valuetext", /print 1\.0 times/);
    await head.focus();
    await page.keyboard.press("End");
    await expect(head).toHaveAttribute("aria-valuetext", /print 2\.2 times/);
    await expect(page.locator("output")).toContainText("2.2");
  });

  test("the test strip marks the exposure being read", async ({ page }) => {
    await gotoSettled(page, "/projects/calculator");
    const strip = page.getByRole("navigation", { name: "Exposures" });
    await expect(strip.locator('[aria-current="step"]')).toHaveCount(1);
    const last = strip.getByRole("link").last();
    await last.click();
    await expect(last).toHaveAttribute("aria-current", "step");
  });

  test("about files each period of life in its own pocket", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const sleeve = page.getByRole("region", { name: "The sleeve page" });
    const pockets = sleeve.locator(".sleeve-pocket");
    expect(await pockets.count()).toBeGreaterThan(2);
    await expect(
      pockets.first().getByRole("heading", { level: 3 })
    ).toBeVisible();
  });

  test("a project prints as text and prints, without the controls", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/calculator");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".enlarger")).toBeHidden();
    await expect(
      page.getByRole("navigation", { name: "Exposures" })
    ).toBeHidden();
    const last = page.locator(".develop-on-view").last();
    await expect(last).toHaveCSS("opacity", "1");
  });
});
