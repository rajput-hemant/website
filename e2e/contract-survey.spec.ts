import { expect, test } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";
import { expectSwipeScrollsRange } from "./support/touch";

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

test.describe("survey atlas", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "survey",
      "runs on the survey projects"
    );
  });

  test("shows every site on arrival", async ({ page, isMobile }) => {
    test.skip(isMobile, "the desktop atlas");
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled(page, "/projects");
    const sites = page.locator(
      '[data-atlas-layer] a[data-scene-item^="site:"]'
    );
    await expect(sites).toHaveCount(projects.length);
    for (const site of await sites.all()) {
      const box = await site.boundingBox();
      expect(box).not.toBeNull();
      expect((box?.y ?? 900) + (box?.height ?? 0)).toBeLessThanOrEqual(900);
    }
  });

  test("starts the map under the title on a phone", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the phone atlas");
    await gotoSettled(page, "/projects");
    const map = page.locator("[data-atlas] [data-scene-slot]");
    const box = await map.boundingBox();
    expect(box?.y ?? 9999).toBeLessThan(400);
  });

  test("the condition key dims the other sites on the map", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the desktop atlas");
    await gotoSettled(page, "/projects");
    const archived = projects.filter((p) => p.status === "archived").length;
    const key = page.getByRole("group", {
      name: "Key: show sites by condition",
    });
    await key.getByRole("button", { name: /Archived/ }).click();
    const dimmed = page.locator(
      "[data-atlas-layer] [data-site-status][data-dim]"
    );
    await expect(dimmed).toHaveCount(projects.length - archived, {
      timeout: 15_000,
    });
    await key.getByRole("button", { name: /All sites/ }).click();
    await expect(dimmed).toHaveCount(0);
  });
});

test.describe("survey: the cutting line under a finger and a mouse", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "survey", "survey only");
  });

  test("a scroll swipe that starts on it leaves its value; a sideways drag or a tap sets it", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "touch on a phone");
    await gotoSettled(page, "/work");
    const range = page.getByRole("slider", { name: "Move the cutting line" });
    await expect(range).toBeAttached({ timeout: 15_000 });
    await expectSwipeScrollsRange(page, range, () =>
      range.getAttribute("aria-valuetext")
    );
  });

  test("a mouse click on it still sets it", async ({ page, isMobile }) => {
    test.skip(isMobile, "a mouse");
    await gotoSettled(page, "/work");
    const range = page.getByRole("slider", { name: "Move the cutting line" });
    await range.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const before = await range.getAttribute("aria-valuetext");
    const box = await range.boundingBox();
    expect(box).not.toBeNull();
    const b = box ?? { x: 0, y: 0, width: 0, height: 0 };
    await page.mouse.click(b.x + b.width * 0.15, b.y + b.height / 2);
    await expect
      .poll(() => range.getAttribute("aria-valuetext"))
      .not.toBe(before);
    const left = await range.getAttribute("aria-valuetext");
    await page.mouse.click(b.x + b.width * 0.85, b.y + b.height / 2);
    await expect
      .poll(() => range.getAttribute("aria-valuetext"))
      .not.toBe(left);
  });
});
