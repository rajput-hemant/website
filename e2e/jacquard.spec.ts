import { cards } from "@/flavors/jacquard/content";
import { expect, test, type Page } from "@playwright/test";

import { editionFromTestInfo, gotoSettled } from "./support/site";

test.beforeEach(({}, testInfo) => {
  test.skip(editionFromTestInfo(testInfo) !== "jacquard", "Jacquard-only UI");
});

const rowNames = (page: Page) =>
  page
    .locator("table[data-matrix] tbody tr[data-row]")
    .evaluateAll((rows) =>
      rows.map((row) => row.getAttribute("data-name") ?? "")
    );

test.describe("card chain", () => {
  test("every card links to its page and the current card is marked", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const chain = page.getByRole("navigation", { name: "Primary" });
    for (const card of cards) {
      await expect(
        chain.getByRole("link", { name: new RegExp(card.label) })
      ).toHaveAttribute("href", card.href);
    }
    await expect(chain.locator("[aria-current=page]")).toHaveCount(1);
    await expect(chain.locator("[aria-current=page]")).toHaveAttribute(
      "href",
      "/work"
    );
  });
});

test.describe("drawdown matrix", () => {
  test("the order buttons and column headers re-sort the rows", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const table = page.locator("table[data-matrix]");
    await expect(table).toBeVisible();
    const before = await rowNames(page);
    expect(before.length).toBeGreaterThan(1);

    const byName = page.locator("button[data-sort=name]");
    // The controls bind after hydration: click again only while unpressed.
    await expect(async () => {
      if ((await byName.getAttribute("aria-pressed")) !== "true") {
        await byName.click();
      }
      await expect(byName).toHaveAttribute("aria-pressed", "true", {
        timeout: 1_000,
      });
    }).toPass({ timeout: 20_000 });
    const sorted = [...before].sort((a, b) =>
      a.localeCompare(b, "en", { sensitivity: "base" })
    );
    await expect.poll(() => rowNames(page)).toEqual(sorted);

    const column = table.locator("button[data-sort-end]").first();
    await column.click();
    await expect(
      table.locator("th[data-sort-col][aria-sort=descending]")
    ).toHaveCount(1);
    await expect(page.locator("[data-sort-status]")).not.toHaveText("");

    await page.locator("button[data-sort=accession]").click();
    await expect.poll(() => rowNames(page)).toEqual(before);
  });

  test("each row header links to the project's page", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const first = page.locator("tbody tr[data-row]").first();
    const slug = await first.getAttribute("data-row");
    await expect(first.getByRole("link")).toHaveAttribute(
      "href",
      `/projects/${slug}`
    );
  });
});

test.describe("draft figure", () => {
  test("the warp-end slider moves by key and Escape lets go of a kept pick", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name.startsWith("mobile"), "Keyboard only");
    await gotoSettled(page, "/");
    const slider = page.locator("[data-end-slider]");
    // The keys bind after hydration, which a settled network does not
    // promise: press again only while the slider has not moved (as goTo).
    await expect(async () => {
      if ((await slider.getAttribute("aria-valuenow")) === "1") {
        await slider.focus();
        await page.keyboard.press("ArrowRight");
      }
      await expect(slider).toHaveAttribute("aria-valuenow", "2", {
        timeout: 1_000,
      });
    }).toPass({ timeout: 20_000 });
    await page.keyboard.press("End");
    const max = await slider.getAttribute("aria-valuemax");
    await expect(slider).toHaveAttribute("aria-valuenow", max ?? "");
    await page.keyboard.press("Home");
    await expect(slider).toHaveAttribute("aria-valuenow", "1");

    const pick = page.locator("button[data-weave-pick]").first();
    await pick.click();
    await expect(pick).toHaveAttribute("aria-pressed", "true");
    await pick.focus();
    await page.keyboard.press("Escape");
    await expect(pick).not.toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("project page", () => {
  test("sections are numbered bands with a selvedge label", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const href = await page
      .locator("tbody tr[data-row]")
      .first()
      .getByRole("link")
      .getAttribute("href");
    await gotoSettled(page, href ?? "/projects");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const bands = page.locator("ol.bands > li");
    expect(await bands.count()).toBeGreaterThan(0);
    await expect(bands.first()).toContainText("Band 01");
    await expect(
      page.getByRole("navigation", { name: "Neighbouring cards" })
    ).toBeVisible();
  });
});

test.describe("threading draft", () => {
  test("pointing at a role lifts its treadle", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.startsWith("mobile"), "Hover only");
    await gotoSettled(page, "/about");
    const figure = page.locator(".loom-draft");
    await expect(figure).toBeVisible();
    // The lift binds after hydration: move off and back on until it answers.
    await expect(async () => {
      await page.mouse.move(0, 0);
      await figure.locator("[data-lift-row]").first().hover();
      await expect(figure).toHaveAttribute("data-lifting", "", {
        timeout: 1_000,
      });
    }).toPass({ timeout: 20_000 });
    await expect(figure.locator(".lift.hot").first()).toBeAttached();
  });
});

test.describe("print", () => {
  test("prints in light colours with the scene and pager hidden", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await gotoSettled(page, "/projects");
    await page.emulateMedia({ media: "print" });
    const background = await page.evaluate(
      () => getComputedStyle(document.documentElement).backgroundColor
    );
    expect(background).toBe("rgb(255, 255, 255)");
    await expect(page.locator("[data-scene-slot]").first()).toBeHidden();
  });
});
