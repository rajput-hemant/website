import { expect, type Locator, type Page, test } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { gotoSettled } from "./support/site";

// The shared showcase contract: the imposed sheet is the shared ProjectList,
// placed page by page, with every page's link in the tab order.
editionContract("press", { listSelector: "[data-project-list]" });

const first = projects[0];

/**
 * Presses a plate key until its radio is checked. The keys bind after
 * hydration, and a settled network does not mean a hydrated page: on a busy
 * machine the key can land before the listener exists and is lost (the
 * radios themselves work before then, being native). Pressing the same
 * plate again is harmless.
 */
async function pressUntilChecked(page: Page, key: string, radio: Locator) {
  await expect(async () => {
    if (!(await radio.isChecked())) await page.locator("body").press(key);
    await expect(radio).toBeChecked({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
}

// The Press's own behaviours, on its two projects only.
test.describe("press edition", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      !testInfo.project.name.endsWith("-press"),
      "Press behaviours run on the Press projects only"
    );
  });

  test("the imposed sheet lists every project in data order and folds", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const items = page.locator("#imposed > li[data-slug]");
    await expect(items).toHaveCount(projects.length);
    await expect(items.first()).toHaveAttribute("data-slug", first?.slug ?? "");

    const fold = page.getByRole("button", { name: "Fold the sheet" });
    await expect(fold).toHaveAttribute("aria-pressed", "false");
    await fold.click();
    await expect(fold).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-imposition]")).toHaveAttribute(
      "data-folded",
      ""
    );
    // Folded, every project is still a link in the tab order.
    await expect(page.locator("#imposed a[data-project-link]")).toHaveCount(
      projects.length
    );
    await fold.click();
    await expect(fold).toHaveAttribute("aria-pressed", "false");
  });

  test("a project's signature matches its place on the sheet", async ({
    page,
  }) => {
    const slug = projects[1]?.slug ?? "";
    await gotoSettled(page, `/projects/${slug}`);
    await expect(page.getByText(/Sig\. 02 of/).first()).toBeVisible();
  });

  test("the plates separate by radio and by key", async ({ page }) => {
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const proof = page.locator("[data-separations]");
    await expect(
      proof.getByRole("radio", { name: /In register/ })
    ).toBeChecked();

    await proof.getByText("P1", { exact: true }).click();
    await expect(proof.getByRole("radio", { name: /Interface/ })).toBeChecked();

    await pressUntilChecked(
      page,
      "2",
      proof.getByRole("radio", { name: /Systems/ })
    );
    await pressUntilChecked(
      page,
      "4",
      proof.getByRole("radio", { name: /OK to print/ })
    );
  });

  test("the loupe moves by keyboard and goes away on Escape", async ({
    page,
  }) => {
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const toggle = page.getByRole("button", { name: "Loupe" });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    const lens = page.locator("[data-lens]");
    await expect(lens).toBeFocused();
    const before = await lens.boundingBox();
    await lens.press("Shift+ArrowRight");
    const after = await lens.boundingBox();
    expect((after?.x ?? 0) - (before?.x ?? 0)).toBeGreaterThan(0);
    await lens.press("Escape");
    await expect(lens).toHaveCount(0);
    await expect(toggle).toBeFocused();
  });

  test("titles name the sheet", async ({ page }) => {
    await gotoSettled(page, "/work");
    await expect(page).toHaveTitle(/^Experience/);
    await gotoSettled(page, "/no-such-sheet");
    await expect(page).toHaveTitle(/^Spoiled sheet/);
  });

  test("the cursor's register mark sits on the pointer over a link", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "The cursor is for a fine pointer");
    await gotoSettled(page, "/projects");
    const link = page.locator("#imposed a[data-project-link]").first();
    await link.scrollIntoViewIfNeeded();
    const box = await link.boundingBox();
    const x = Math.round((box?.x ?? 0) + 20);
    const y = Math.round((box?.y ?? 0) + 20);
    await page.mouse.move(x - 40, y - 40);
    await page.mouse.move(x, y, { steps: 4 });
    const cursor = page.locator("[data-over]").filter({
      has: page.locator("span"),
    });
    await expect(cursor).toHaveCount(1);
    await expect
      .poll(async () => {
        const mark = await cursor.locator("> span").first().boundingBox();
        if (!mark) return Infinity;
        return Math.max(
          Math.abs(mark.x + mark.width / 2 - x),
          Math.abs(mark.y + mark.height / 2 - y)
        );
      })
      .toBeLessThanOrEqual(2);
  });
});
