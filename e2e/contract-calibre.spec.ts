import { expect, test, type Page } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The showcase contract on Calibre: the parts list under the register is the
// server-rendered list, and axe also reads the inner pages rebuilt for it.
editionContract("calibre", {
  axePaths: [
    "/",
    "/projects",
    "/projects/infinitunes",
    "/work",
    "/about",
    "/now",
    "/ask",
    "/resume",
    "/lab",
  ],
});

// Calibre's own showcase: the crown turns the register, screws lift bridges,
// the service record winds, the bench tray shows where a tool is used, the
// nav is hour marks on the case, and paper leaves the case off.
test.beforeEach(({}, testInfo) => {
  test.skip(editionFromTestInfo(testInfo) !== "calibre", "Calibre only");
});

const board = (page: Page) => page.locator("[data-scene-slot]").first();

test("the crown turns the register one jewel per detent", async ({ page }) => {
  await gotoSettled(page, "/projects");
  const crown = page.getByRole("slider", {
    name: "Turn the crown to choose a jewel",
  });
  await expect(crown).toHaveAttribute("aria-valuetext", /^Jewel 01 of \d+/);
  await crown.focus();
  await page.keyboard.press("ArrowRight");
  await expect(crown).toHaveAttribute("aria-valuetext", /^Jewel 02 of \d+/);
  // The movement turns with the bezel: the board names dial position 1.
  await expect(board(page)).toHaveAttribute(
    "data-scene-board",
    /^\d+:2:d1(?::|$)/
  );
  await page.getByRole("button", { name: "Turn back" }).click();
  await expect(crown).toHaveAttribute("aria-valuetext", /^Jewel 01 of \d+/);
});

test("a screw lifts its bridge, and every bridge can be lifted and reseated", async ({
  page,
}) => {
  await gotoSettled(page, "/projects/infinitunes");
  const triggers = page.locator("[data-voice='ratchet'][aria-expanded]");
  await expect(triggers.first()).toHaveAttribute("aria-expanded", "true");
  const second = triggers.nth(1);
  await expect(second).toHaveAttribute("aria-expanded", "false");
  await second.click();
  await expect(second).toHaveAttribute("aria-expanded", "true");
  // Both bridges off: bits 0 and 1 of the board's open mask.
  await expect(board(page)).toHaveAttribute("data-scene-board", /:o3(?::|$)/);
  await expect(page.getByRole("button", { name: "Reassemble" })).toBeVisible();
  await page.getByRole("button", { name: "Reassemble" }).click();
  await expect(triggers.first()).toHaveAttribute("aria-expanded", "false");
  await expect(
    page.getByRole("button", { name: "Lift every bridge" })
  ).toBeVisible();
});

test("the service record winds back through the months", async ({ page }) => {
  await gotoSettled(page, "/work");
  const hand = page.getByRole("slider", {
    name: "Wind the service record through the months",
  });
  const panel = page.locator("[data-wind-panel]");
  const before = await panel.innerText();
  const valueBefore = await hand.getAttribute("aria-valuetext");
  await page.getByRole("button", { name: "A year back" }).click();
  await expect(hand).not.toHaveAttribute("aria-valuetext", valueBefore ?? "");
  await expect(panel).not.toHaveText(before);
  await page.getByRole("button", { name: "To this month" }).click();
  await expect(hand).toHaveAttribute("aria-valuetext", valueBefore ?? "");
});

test("a tool on the bench tray shows the jewels it is set in", async ({
  page,
}) => {
  await gotoSettled(page, "/about");
  const tool = page.locator(".bench-tool[data-set]").first();
  await tool.click();
  await expect(tool).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.locator("[aria-live='polite'] a[href^='/projects/']").first()
  ).toBeVisible();
});

test("the nav marks the current page with its lume pip", async ({ page }) => {
  await gotoSettled(page, "/work");
  const current = page
    .getByRole("navigation", { name: "Primary" })
    .locator("a[aria-current='page']");
  await expect(current).toHaveCount(1);
  await expect(current).toHaveAttribute("href", "/work");
  await expect(current.locator(".lume[data-on]")).toHaveCount(1);
});

test("the 404 is the register's empty setting", async ({ page }) => {
  await page.goto("/no-such-page");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "stopped"
  );
  await expect(page.locator(".register-empty")).toHaveCount(1);
});

test("paper leaves the case and its frame off", async ({ page, isMobile }) => {
  test.skip(isMobile, "print does not depend on the device");
  await gotoSettled(page, "/projects/infinitunes");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("[data-bezel]").first()).toBeHidden();
  await expect(page.locator(".case-window")).toBeHidden();
});
