import { expect, test } from "@playwright/test";

import { profile } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The Drawing Set's projects index is the shared ProjectList (the drawing
// list) beside the plan chest, so the contract holds it to that list.
editionContract("drawing-set", { listSelector: "[data-project-list]" });

test.describe("drawing set sheets", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "drawing-set",
      "runs on the drawing set projects"
    );
  });

  test("the resume's links are tall enough to tap", async ({ page }) => {
    await gotoSettled(page, "/resume");
    const links = page.locator('main a[href^="mailto:"], main a[href^="http"]');
    await expect(links.first()).toBeVisible();
    for (const link of await links.all()) {
      const box = await link.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(24);
    }
  });
});

// Round 7: the title block names who drew the set, and /work prints each
// role across the sheet rather than in the chain's narrow column.
test.describe("drawing set title block and work print", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "drawing-set",
      `runs on the drawing-set projects (mobile: ${isMobile})`
    );
  });

  test("home's title block is drawn by the owner", async ({ page }) => {
    await gotoSettled(page, "/");
    const label = page.locator("dt", { hasText: /^Drawn by$/ });
    await expect(label).toHaveCount(1);
    await expect(label.locator("xpath=following-sibling::dd[1]")).toHaveText(
      profile.name
    );
  });

  test("a role prints across the sheet", async ({ page }) => {
    await page.setViewportSize({ width: 794, height: 1123 });
    await gotoSettled(page, "/work");
    await page.emulateMedia({ media: "print" });
    const role = page.locator("#roles > li").first();
    const width = await role.evaluate(
      (li) => li.lastElementChild?.getBoundingClientRect().width ?? 0
    );
    expect(width).toBeGreaterThan(400);
  });
});

test.describe("drawing set round 8 small fixes", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "drawing-set",
      `runs on the drawing-set projects (mobile: ${isMobile})`
    );
  });

  test("the study's title link is tall enough to tap", async ({ page }) => {
    await gotoSettled(page, "/lab");
    const link = page.locator('tbody th a[href*="/lab/"]').first();
    const box = await link.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(24);
  });

  test("the projects print is the drawing list, without the chest", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".chest")).toBeHidden();
    await expect(page.locator("[data-project-list]")).toBeVisible();
  });
});
