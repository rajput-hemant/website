import { expect, test } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

const first = `/projects/${projects[0]?.slug ?? ""}`;

// The atlas's gazetteer is the server-rendered list. Axe covers every
// route in a11y.spec.ts; the contract checks home, the atlas and a report.
editionContract("survey", {
  listSelector: "[data-project-list]",
});

test.describe("survey instruments", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      isMobile || editionFromTestInfo(testInfo) !== "survey",
      "runs on the survey desktop project"
    );
  });

  test("the section line redraws the section as it moves", async ({ page }) => {
    await gotoSettled(page, "/work");
    const slider = page.getByRole("slider", { name: "Move the cutting line" });
    await expect(slider).toBeVisible({ timeout: 15_000 });
    const line = page.locator("[data-cut-line]");
    const at = page.locator("[data-section-at]");
    const before = await line.getAttribute("d");
    const was = await at.textContent();
    const atNorth =
      (await slider.inputValue()) === (await slider.getAttribute("min"));
    await slider.focus();
    await page.keyboard.press(atNorth ? "End" : "Home");
    await expect(line).not.toHaveAttribute("d", before ?? "");
    await expect(at).not.toHaveText(was ?? "");
  });

  test("the revision scrubber sets later revisions back", async ({ page }) => {
    await gotoSettled(page, "/now");
    const slider = page.getByRole("slider", { name: "Survey as at" });
    await expect(slider).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("#revisions li[data-unrevised]")).toHaveCount(0);
    await slider.focus();
    await page.keyboard.press("Home");
    expect(
      await page.locator("#revisions li[data-unrevised]").count()
    ).toBeGreaterThan(0);
  });

  test("the site report marks the station being read", async ({ page }) => {
    await gotoSettled(page, first);
    const strip = page.getByRole("navigation", {
      name: "Stations on the traverse",
    });
    await expect(strip).toBeVisible();
    // Bring the station's top above the reading line (40% down the viewport).
    await page.evaluate(() => {
      const top =
        document.getElementById("instruments")?.getBoundingClientRect().top ??
        0;
      window.scrollTo(0, window.scrollY + top - window.innerHeight * 0.2);
    });
    await expect(strip.locator('a[aria-current="step"]')).toHaveAttribute(
      "href",
      "#instruments",
      { timeout: 15_000 }
    );
  });

  test("the adjoining-sheets diagram shades the current page", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const diagram = page.getByRole("navigation", { name: "Adjoining sheets" });
    await expect(diagram.locator('a[aria-current="page"]')).toHaveAttribute(
      "href",
      "/about"
    );
  });
});
