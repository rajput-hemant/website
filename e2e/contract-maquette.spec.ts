import { expect, test } from "@playwright/test";

import { projects } from "@/content/fallback";
import { orderProjectsForCatalog } from "@/lib/data/project-order";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The shared showcase contract: the schedule of pieces is the shared
// ProjectList, in the server HTML and in the tab order as it stands.
editionContract("maquette", { listSelector: "[data-project-list]" });

const first = orderProjectsForCatalog([...projects])[0];

test.describe("the maquette's own showcase", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "maquette",
      "Maquette-only UI"
    );
  });

  test("stepping through the site opens the piece's vitrine and focuses the model on it", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const vitrine = page.getByRole("complementary", { name: "Vitrine" });
    await expect(vitrine).toContainText("Pick a piece");
    await page.getByRole("button", { name: "Next piece" }).click();
    await expect(vitrine).toContainText(first?.name ?? "");
    const slot = page.locator("[data-scene-slot]");
    await expect(slot).toHaveAttribute(
      "data-scene-board",
      new RegExp(`^${first?.slug ?? ""}\\|`)
    );
    // The arrow keys step on from the step buttons.
    await page.getByRole("button", { name: "Next piece" }).press("ArrowRight");
    await expect(vitrine).toContainText("Piece 02");
    await page.getByRole("button", { name: "Whole site" }).click();
    await expect(slot).toHaveAttribute("data-scene-board", /^\|/);
  });

  test("focusing a row in the schedule picks its piece", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const list = page.locator("[data-project-list]");
    const third = list.locator("[data-project]").nth(2);
    const name = (await third.getAttribute("data-slug")) ?? "";
    await third.locator("a").focus();
    await expect(page.locator("[data-scene-slot]")).toHaveAttribute(
      "data-scene-board",
      new RegExp(`^${name}\\|`)
    );
  });

  test("the material filter fades the rows cut from anything else", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    await page.getByText("Basswood", { exact: true }).click();
    await expect(page.getByRole("radio", { name: "Basswood" })).toBeChecked();
    const other = page
      .locator('[data-project]:not([data-status="wip"])')
      .first();
    await expect
      .poll(() => other.evaluate((el) => Number(getComputedStyle(el).opacity)))
      .toBeLessThan(1);
  });

  test("the project page's section plane is a native slider tied to the story", async ({
    page,
  }) => {
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const plane = page.getByRole("slider", { name: /Section plane/ });
    await expect(plane).toBeVisible();
    await plane.focus();
    // Focusing it may scroll the story on a section, which sets the plane
    // itself; the keys still win once that has landed.
    await expect(async () => {
      await page.keyboard.press("End");
      await expect(plane).toHaveAttribute(
        "aria-valuetext",
        "Whole piece, nothing cut",
        { timeout: 1_000 }
      );
    }).toPass();
    await page.keyboard.press("Home");
    await expect(plane).toHaveAttribute("aria-valuetext", /^Cut at bay 1 of/);
    await expect(page.locator("output")).toContainText("Cut A at bay 01");
    // Each part of the story is a numbered cut.
    await expect(page.getByText(/^Cut 01 of/)).toBeVisible();
  });

  test("the work page's sun dial moves the study's time", async ({ page }) => {
    await gotoSettled(page, "/work");
    const dial = page.getByRole("slider", { name: /Time of day|Swing the lamp/ });
    const before = await dial.getAttribute("aria-valuetext");
    await dial.focus();
    await page.keyboard.press("Home");
    await expect(dial).not.toHaveAttribute("aria-valuetext", before ?? "");
    await expect(dial).toHaveAttribute("aria-valuetext", /^07:00/);
  });

  test("the lift panel stands its car at the current floor", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    await expect(page.locator(".mq-lift")).toHaveAttribute("data-floor", "1");
    await gotoSettled(page, "/resume");
    await expect(page.locator(".mq-lift")).toHaveAttribute(
      "data-floor",
      "-1"
    );
  });

  test("the resume has no model and its sheet starts in the first screen", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    await expect(page.locator("[data-scene-slot]")).toHaveCount(0);
    const sheet = await page.locator(".spec-sheet").boundingBox();
    const height = page.viewportSize()?.height ?? 0;
    expect(sheet?.y ?? Infinity).toBeLessThan(height * 0.6);
  });

  test("the 404 sets foam blocks down, five at most", async ({ page }) => {
    await page.goto("/no-such-page");
    const place = page.getByRole("button", { name: "Set a block down" });
    await place.click();
    await expect(page.getByText("1 of 5 blocks")).toBeVisible();
    await expect(page.locator("[data-scene-slot]")).toHaveAttribute(
      "data-scene-board",
      /drop:1,/
    );
    for (let k = 0; k < 6; k++) await place.click();
    await expect(page.getByText("5 of 5 blocks")).toBeVisible();
    await page.getByRole("button", { name: "Clear the site" }).click();
    await expect(page.getByText("0 of 5 blocks")).toBeVisible();
  });
});
