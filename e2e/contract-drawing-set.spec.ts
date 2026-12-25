import { expect, test } from "@playwright/test";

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
