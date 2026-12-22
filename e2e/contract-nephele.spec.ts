import { expect, test, type Locator, type Page } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract, editionPages } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled, html } from "./support/site";

// The showcase contract, with axe over every page Nephele has.
editionContract("nephele", {
  listSelector: "[data-project-list]",
  axePaths: [
    ...editionPages("nephele"),
    `/projects/${projects[0]?.slug ?? ""}`,
    "/owner",
  ],
});

/** The first visible match: some controls render a desktop and a phone copy. */
const visible = (locator: Locator) => locator.filter({ visible: true }).first();

/** Waits for the page's binders, which load after the page is idle. */
const bound = (page: Page, selector: string) =>
  expect(page.locator(selector).first()).toHaveAttribute("data-bound", "", {
    timeout: 15_000,
  });

const firstPlate = `/projects/${projects[0]?.slug ?? ""}`;

test.describe("Nephele", () => {
  test.beforeEach(({ page: _page }, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "nephele", "Nephele only");
  });

  test("the ascent climbs: the altimeter rises and the band in hand is marked", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    await bound(page, "[data-ascent]");
    const reading = page.locator("[data-ascent-reading]");
    const bands = page.locator("li[data-project]");
    await expect(bands.first()).toHaveAttribute("data-current", "");
    const low = (await reading.innerText()).trim();
    expect(low).toMatch(/\d+ m$|km$/);

    const last = bands.last();
    await last.scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 200));
    await expect(last).toHaveAttribute("data-current", "");
    await expect(bands.first()).not.toHaveAttribute("data-current", "");
    await expect(reading).not.toHaveText(low);
    await expect(reading).toHaveText(/km$/);
    // The band's cloud is the one marked in the column, nothing else.
    const marked = page.locator("[data-ascent-column] .nf-mark[data-hover]");
    await expect(marked.first()).toBeAttached();
    const ids = new Set(
      await marked.evaluateAll((els) =>
        els.map((el) => el.getAttribute("data-scene-item"))
      )
    );
    expect(ids.size).toBe(1);
  });

  test("a plate's tissue lifts from its button and the leaves turn", async ({
    page,
  }) => {
    await gotoSettled(page, firstPlate);
    await bound(page, "[data-tissue]");
    const lift = page.getByRole("button", { name: "Lift the tissue" });
    await expect(lift).toHaveAttribute("aria-pressed", "false");
    await lift.click();
    await expect(lift).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-tissue]")).toHaveAttribute(
      "data-lifted",
      ""
    );
    await lift.click();
    await expect(lift).toHaveAttribute("aria-pressed", "false");

    await bound(page, "[data-leaves]");
    const count = page.locator("[data-leaf-count]");
    await expect(count).toHaveText(/^Leaf 1 of \d+$/);
    await page.getByRole("button", { name: /Turn the leaf/ }).click();
    await expect(count).toHaveText(/^Leaf 2 of \d+$/);
    await page.getByRole("button", { name: /Turn back/ }).click();
    await expect(count).toHaveText(/^Leaf 1 of \d+$/);
  });

  test("on a phone the spread is one page at a time and swipes sideways", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "phone layout");
    await gotoSettled(page, firstPlate);
    await bound(page, "[data-leaves]");
    const leaves = page.locator("[data-leaves]");
    const width = await leaves.evaluate((el) => el.clientWidth);
    const leaf = await leaves
      .locator("[data-leaf]")
      .first()
      .evaluate((el) => el.getBoundingClientRect().width);
    expect(Math.abs(leaf - width)).toBeLessThan(2);
    await leaves.evaluate((el) => el.scrollTo({ left: el.clientWidth }));
    await expect(page.locator("[data-leaf-count]")).toHaveText(/^Leaf 2 of/);
  });

  test("the altitude ladder marks the page it stands at", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the ladder is a wide-screen rail");
    await gotoSettled(page, "/about");
    const ladder = page.getByRole("navigation", {
      name: "Pages",
      exact: true,
    });
    await expect(ladder).toBeVisible();
    await expect(
      ladder.getByRole("link", { name: "About", exact: true })
    ).toHaveAttribute("aria-current", "page");
    await ladder.getByRole("link", { name: "Now", exact: true }).click();
    await page.waitForURL(/\/now$/);
    await expect(
      ladder.getByRole("link", { name: "Now", exact: true })
    ).toHaveAttribute("aria-current", "page");
  });

  test("the register finds the plates an entry was observed on", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    await bound(page, "[data-register]");
    const entry = page.locator("button[data-entry]").filter({
      has: page.locator(".nf-entry-seen"),
    });
    const first = entry.first();
    await first.click();
    await expect(first).toHaveAttribute("aria-pressed", "true");
    const remarks = page.locator("#register-remarks");
    await expect(
      remarks.locator("[data-remark]:not([hidden]) a").first()
    ).toBeVisible();
    await first.click();
    await expect(remarks.locator('[data-remark="none"]')).toBeVisible();
  });

  test("the barograph winds to a month and lists what was held", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    await bound(page, "[data-barograph]");
    const range = page.getByRole("slider", { name: /Wind the drum/ });
    await range.focus();
    await page.keyboard.press("Home");
    await expect(range).toHaveAttribute("aria-valuetext", /one role held/);
    const when = page.locator("[data-baro-when]");
    const first = await when.innerText();
    await page.keyboard.press("End");
    await expect(when).not.toHaveText(first);
  });

  test("the field notes keep one kind of entry", async ({ page }) => {
    await gotoSettled(page, "/now");
    await bound(page, "[data-notes]");
    const all = await page.locator("li[data-category]").count();
    const toggle = page.locator("button[data-kind]").first();
    const kind = await toggle.getAttribute("data-kind");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    const shown = page.locator("li[data-category]:visible");
    await expect(shown.first()).toBeVisible();
    const kinds = await shown.evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-category"))
    );
    expect(kinds.every((k) => k === kind)).toBe(true);
    expect(kinds.length).toBeLessThanOrEqual(all);
    await toggle.click();
    await expect(page.locator("li[data-category]:visible")).toHaveCount(all);
  });

  test("a missing page is a clear sky at 404 metres", async ({ page }) => {
    const response = await page.goto("/no-such-sky");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "A clear sky" })
    ).toBeVisible();
    const every = page.getByRole("navigation", { name: "Every page" });
    await expect(every.getByRole("link")).toHaveCount(8);
  });

  test("print drops the column of air and the tissue", async ({ page }) => {
    await gotoSettled(page, "/projects");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("[data-ascent-column]")).toBeHidden();
    await expect(page.locator("li[data-project]").first()).toBeVisible();
    await gotoSettled(page, firstPlate);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("[data-tissue]")).toBeHidden();
    await expect(page.locator("h1")).toBeVisible();
  });

  test("with motion off the drawn sky stands in and no cloud sinks", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/");
    await expect(html(page)).toHaveAttribute("data-motion", "off");
    await expect(page.locator(".nf-live-hint").first()).toBeHidden();
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(
      visible(page.locator("[data-scene-poster] .nf-poster-cloud[data-focus]"))
    ).toBeAttached();
    await gotoSettled(page, "/projects");
    await bound(page, "[data-ascent]");
    await expect(page.locator("canvas")).toHaveCount(0);
    // The climb still reads, but no cloud is carried down the window.
    const last = page.locator("li[data-project]").last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toHaveAttribute("data-current", "");
    const sink = await page
      .locator(".nf-ascent-stage")
      .evaluate((el) => getComputedStyle(el).getPropertyValue("--nf-sink"));
    expect(Number(sink.trim() || "0")).toBe(0);
  });
});
