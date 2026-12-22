import { expect, test } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The shared showcase contract: the bed on /projects is the shared list.
editionContract("herbarium", { listSelector: "[data-project-list]" });

test.describe("herbarium: the key, the sheet and the cabinet", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "herbarium",
      "runs on the herbarium projects"
    );
  });

  test("the key narrows the bed to one specimen and opens its sheet", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const bed = page.locator("[data-project-list]");
    await expect(bed.locator("[data-wilted]")).toHaveCount(0);
    // Always take lead a until a specimen is determined.
    for (let i = 0; i < projects.length; i++) {
      const lead = page.locator(".key-lead").first();
      if ((await lead.count()) === 0) break;
      await lead.click();
    }
    await expect(page.getByText("Determined")).toBeVisible();
    await expect(bed.locator("[data-wilted]")).toHaveCount(projects.length - 1);
    const open = page.getByRole("link", { name: /^Open the full sheet for / });
    await expect(open).toBeVisible();
    // Going back to the start brings the whole bed back.
    await page
      .getByRole("button", { name: "Start again from couplet 1" })
      .click();
    await expect(bed.locator("[data-wilted]")).toHaveCount(0);
    await expect(page.getByText(/^Couplet 1 of /)).toBeVisible();
  });

  test("the printed key ends every lead at a couplet or a sheet", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const ends = page.locator(".printed-key .key-line__end");
    await expect(ends).toHaveCount(projects.length);
    for (const project of projects) {
      await expect(
        page.locator(`.printed-key a[href="/projects/${project.slug}"]`)
      ).toHaveCount(1);
    }
  });

  test("the sheet zooms under the hand lens and its pins go to the slips", async ({
    page,
  }) => {
    const first = projects[0];
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const mount = page.getByRole("group", { name: /under the hand lens/ });
    await expect(mount).toBeVisible();
    await page.getByRole("button", { name: "Zoom in" }).click();
    await expect(page.getByText("×1.5")).toBeVisible();
    await mount.focus();
    await page.keyboard.press("0");
    await expect(page.getByText("×1.0")).toBeVisible();
    const pin = page.locator(".det-pin").first();
    const target = await pin.getAttribute("href");
    await pin.click();
    await expect(page).toHaveURL(new RegExp(`${target ?? ""}$`));
    // The fragment packet opens to the habitat.
    await page.getByText("Fragment packet").click();
    await expect(page.getByText("Habitat · the stack")).toBeVisible();
  });

  test("the cabinet tabs name every page and mark the open one", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const tabs = page.getByRole("navigation", { name: "Cabinet" });
    await expect(tabs.getByRole("link")).toHaveCount(8);
    await expect(
      tabs.getByRole("link", { name: /Experience/ })
    ).toHaveAttribute("aria-current", "page");
  });

  test("the notebook turns its pages", async ({ page }) => {
    await gotoSettled(page, "/about");
    const book = page.getByRole("region", {
      name: "The collector's field notebook",
    });
    await expect(book).toBeVisible();
    const start = await book.evaluate((el) => el.scrollLeft);
    await page.getByRole("button", { name: /Turn over/ }).click();
    await expect
      .poll(() => book.evaluate((el) => el.scrollLeft))
      .toBeGreaterThan(start);
  });
});
