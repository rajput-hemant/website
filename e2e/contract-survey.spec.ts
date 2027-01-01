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

test.describe("survey phone sheet", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      !isMobile || editionFromTestInfo(testInfo) !== "survey",
      "runs on the survey phone project"
    );
  });

  test("the folded home sheet pans by its keys and brings a focused site into view", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const strip = page.locator("[data-sheet-strip]");
    const west = page.getByRole("button", { name: /Pan the sheet west/ });
    const east = page.getByRole("button", { name: /Pan the sheet east/ });
    // Opens on the coast: east is done, west pans.
    await expect(east).toHaveAttribute("aria-disabled", "true");
    const start = await strip.evaluate((el) => el.scrollLeft);
    await west.click();
    await expect
      .poll(() => strip.evaluate((el) => el.scrollLeft))
      .toBeLessThan(start - 40);
    await expect(east).not.toHaveAttribute("aria-disabled", "true");

    // A site out of view comes into the screen when it takes focus.
    await east.click();
    await expect(east).toHaveAttribute("aria-disabled", "true");
    const site = strip.locator('a[href^="/projects/"]').first();
    const width = page.viewportSize()?.width ?? 0;
    expect((await site.boundingBox())?.x ?? 0).toBeLessThan(0);
    await site.focus();
    await expect
      .poll(async () => {
        const box = await site.boundingBox();
        return box ? box.x >= 0 && box.x + box.width <= width : false;
      })
      .toBe(true);
  });
});

test.describe("survey under a finger", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      !isMobile || editionFromTestInfo(testInfo) !== "survey",
      "runs on the survey phone project"
    );
  });

  test("an upright swipe on the revision scrubber scrolls; a drag or a tap dates the sheet", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    const slider = page.getByRole("slider", { name: "Survey as at" });
    await expectSwipeScrollsRange(page, slider, () => slider.inputValue());
  });

  test("the adjoining sheets open on the current one", async ({ page }) => {
    await gotoSettled(page, "/now");
    const current = page
      .getByRole("navigation", { name: "Adjoining sheets" })
      .locator('a[aria-current="page"]');
    await expect(current).toBeInViewport();
  });
});

// Round 7: the folded phone strip, the atlas on paper and the settle.
test.describe("survey sheet, folded and printed", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "survey",
      `runs on the survey projects (mobile: ${isMobile})`
    );
  });

  test("the phone strip's east key is the axis's last month, and no name is cut", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the strip folds only on a phone");
    await gotoSettled(page, "/");
    const east = page.getByRole("button", { name: /Pan the sheet east/ });
    await expect(east).toHaveAccessibleName(/towards [A-Z][a-z]{2} \d{4}$/);
    const cut = await page.evaluate(() => {
      const strip = document.querySelector("[data-sheet-strip]");
      if (!strip) return ["no strip"];
      const box = strip.getBoundingClientRect();
      return [...strip.querySelectorAll("[data-atlas-layer] text")]
        .filter((t) => getComputedStyle(t).visibility !== "hidden")
        .filter((t) => {
          const r = t.getBoundingClientRect();
          return (
            r.width > 0 &&
            ((r.left < box.left - 1 && r.right > box.left + 1) ||
              (r.left < box.right - 1 && r.right > box.right + 1))
          );
        })
        .map((t) => t.textContent ?? "");
    });
    expect(cut).toEqual([]);
  });

  test("the atlas prints without its controls, lettered at 8pt or more", async ({
    page,
  }) => {
    // About an A4 sheet's width, so the sheet is laid out as it prints.
    await page.setViewportSize({ width: 794, height: 1123 });
    await gotoSettled(page, "/projects");
    await page.emulateMedia({ media: "print" });
    await expect(
      page.getByRole("button", { name: "Whole sheet" })
    ).toBeHidden();
    await expect(page.getByText(/Drag to pan/)).toBeHidden();
    const smallest = await page.evaluate(() => {
      const svg = document.querySelector("[data-atlas-layer] svg");
      if (!(svg instanceof SVGSVGElement)) return 0;
      const paper =
        svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
      return Math.min(
        ...[...svg.querySelectorAll("text")]
          .filter((t) => getComputedStyle(t).display !== "none")
          .map((t) => parseFloat(getComputedStyle(t).fontSize) * paper * 0.75)
      );
    });
    expect(smallest).toBeGreaterThanOrEqual(8);
  });
});

test.describe("survey: round 8 small fixes", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "survey",
      `runs on the survey projects (mobile: ${isMobile})`
    );
  });

  test("a phone letters the transect's ends at full size", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "a wide column letters the drawing itself");
    await gotoSettled(page, "/work");
    const transect = page.locator("svg[data-draw]").first();
    await expect(transect.locator("text").first()).toBeHidden();
    await expect(transect.locator("xpath=following-sibling::p")).toBeVisible();
  });

  test("the home link to the gazetteer is tall enough to hit", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const link = page.getByRole("link", { name: /sites in the gazetteer/ });
    const box = await link.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(24);
  });
});

test.describe("survey: the folded atlas", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      !isMobile || editionFromTestInfo(testInfo) !== "survey",
      "runs on the survey phone project"
    );
  });

  test("leaves off any name its frame would cut", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const slot = page.locator("[data-scene-slot]").first();
    await expect
      .poll(
        () =>
          slot.evaluate((frame) => {
            const box = frame.getBoundingClientRect();
            const layer = frame
              .closest("[data-atlas]")
              ?.querySelector("[data-atlas-layer]");
            return [...(layer?.querySelectorAll("text") ?? [])].filter(
              (text) => {
                const r = text.getBoundingClientRect();
                return (
                  getComputedStyle(text).visibility !== "hidden" &&
                  r.left < box.right &&
                  r.right > box.right + 1
                );
              }
            ).length;
          }),
        { timeout: 15_000 }
      )
      .toBe(0);
  });
});
