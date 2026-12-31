import { expect, test } from "@playwright/test";

import {
  editionFromTestInfo,
  gotoSettled,
  type EditionId,
} from "./support/site";

/**
 * How far the search row may sit below the popup's top edge: the popup's
 * border, or more where an edition frames the field on purpose (Surface
 * insets it inside the faceplate's bezel).
 */
const flushAllowance: Partial<Record<EditionId, number>> = { surface: 10 };

/**
 * The ⌘K dialog's contracts that every edition shares, run on each edition
 * the suite covers: the `g` jump navigates, the list takes the wheel and the
 * page behind stays put, and the field sits flush at the top of the popup.
 */
test.describe("⌘K dialog", () => {
  test.skip(({ isMobile }) => isMobile, "keyboard and wheel; desktop only");

  test.beforeEach(async ({ page }) => {
    await gotoSettled(page, "/");
    // The shortcut binds after hydration, which a busy machine can delay past
    // the settled load; press again only while the menu is still closed.
    await expect(async () => {
      if (!(await page.getByRole("dialog").isVisible())) {
        await page.keyboard.press("Control+k");
      }
      await expect(page.getByRole("option").first()).toBeVisible({
        timeout: 3_000,
      });
    }).toPass();
  });

  test("opens with the search field focused", async ({ page }) => {
    await expect(page.getByRole("combobox")).toBeFocused();
  });

  test("`g` then the Projects key closes the menu and opens Projects", async ({
    page,
  }) => {
    // `g` and the page key count as one jump only within `GO_SEQUENCE_MS`
    // (lib/command/shortcuts.ts; its unit tests cover the window), which the
    // dialog times with `Date.now()`. Playwright sends the second key only
    // once the page has handled the first, and with the scene drawing long
    // frames on a loaded machine that wait alone can pass a second, so the
    // field reads "g1". Stop the page's wall clock here so the test's own
    // pace cannot end the sequence; timers, frames and event stamps keep
    // real time.
    await page.evaluate(() => {
      const now = Date.now();
      Date.now = () => now;
    });
    // Each edition picks its own key; the menu shows it on the Projects row.
    const projects = page
      .getByRole("option")
      .filter({ hasText: /projects/i })
      .filter({ has: page.locator("kbd") })
      .first();
    const key = (await projects.locator("kbd").last().innerText()).trim();

    // Playwright sends each key only once the page has taken the last one,
    // so a scene compiling on the main thread (software GL here) can hold
    // `g` past the one-second window and the field reads "g1". Clear the
    // field and press again only while the page is still home.
    await expect(async () => {
      if (new URL(page.url()).pathname !== "/projects") {
        await page.getByRole("combobox").fill("", { timeout: 2_000 });
        await page.keyboard.press("g");
        await page.keyboard.press(key.toLowerCase());
      }
      await page.waitForURL("**/projects", { timeout: 3_000 });
    }).toPass({ timeout: 25_000 });
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("the wheel scrolls the list, never the page behind", async ({
    page,
  }) => {
    const list = page.locator("[cmdk-list]");
    const box = await list.boundingBox();
    if (!box) throw new Error("the list is not on screen");
    const before = await page.evaluate(() => window.scrollY);

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 400);

    await expect
      .poll(() => list.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(0);
    await page.mouse.move(box.x + box.width / 2, 4);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
  });

  test("once the menu is closed, the wheel scrolls the page again", async ({
    page,
  }) => {
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const before = await page.evaluate(() => window.scrollY);

    await page.mouse.move(720, 450);
    await page.mouse.wheel(0, 600);

    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(before);
  });

  test("the search field sits flush at the top of the popup", async ({
    page,
  }, testInfo) => {
    const gap = await page.locator("[cmdk-input]").evaluate((input) => {
      const popup = input.closest("[role=dialog]");
      const row = input.parentElement;
      if (!popup || !row) return Number.NaN;
      return (
        row.getBoundingClientRect().top - popup.getBoundingClientRect().top
      );
    });
    // At most the popup's border, or the edition's bezel.
    expect(gap).toBeLessThanOrEqual(
      flushAllowance[editionFromTestInfo(testInfo)] ?? 2
    );
  });
});
