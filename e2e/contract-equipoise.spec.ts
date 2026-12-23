import { expect, test, type Page } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The showcase contract, held to ProjectList.
editionContract("equipoise", { listSelector: "[data-project-list]" });

const first = projects.find((project) => project.stack.length > 1);

test.describe("equipoise: the mobile", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "equipoise",
      "Equipoise-only UI"
    );
  });

  test("the index hangs every project, with the checklist in the server HTML", async ({
    page,
    request,
  }) => {
    const html = await (await request.get("/projects")).text();
    for (const project of projects) expect(html).toContain(project.name);
    await gotoSettled(page, "/projects");
    await expect(
      page.locator("[data-project-list] > [data-project]")
    ).toHaveCount(projects.length);
    // The poster stands in for the scene, so the mobile is there either way.
    await expect(
      page.locator(".eq-hall [data-scene-poster]").first()
    ).toBeAttached();
  });

  test("taking a weight off tips the arm and says so; putting it back levels it", async ({
    page,
  }) => {
    test.skip(first === undefined, "needs a project with tools");
    if (!first) return;
    await gotoSettled(page, `/projects/${first.slug}`);
    const tool = first.stack[0] ?? "";
    const weights = page.getByRole("group", { name: /Weights/ });
    const toggle = weights.getByRole("button", { name: tool, exact: true });
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    const status = page.locator("[aria-live='polite']", {
      hasText: "Every weight on",
    });
    await expect(status).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(
      page.getByText(
        new RegExp(
          `Without ${tool.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}, the arm tips \\d+°`
        )
      )
    ).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByText("Every weight on: the arm hangs level.")
    ).toBeVisible();
  });

  test("the header's small mobile marks the current page", async ({ page }) => {
    await gotoSettled(page, "/work");
    await expect(page.locator("header .eq-navmobile")).toBeAttached();
    const primary = page.getByRole("navigation", { name: "Primary" });
    await expect(
      primary.getByRole("link", { name: "Experience" })
    ).toHaveAttribute("aria-current", "page");
  });

  test("the work register lists every role as an article", async ({ page }) => {
    await gotoSettled(page, "/work");
    const register = page.getByRole("list", {
      name: "Every role, newest first",
    });
    const roles = register.getByRole("article");
    expect(await roles.count()).toBeGreaterThan(0);
    await expect(
      roles.first().getByRole("heading", { level: 2 })
    ).toBeVisible();
  });

  test("every sheet on the index is labelled, in the layout on screen", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const visible = page.locator(".eq-hall .eq-tag:visible");
    await expect(visible).toHaveCount(projects.length);
  });

  test("the register hangs as a mobile too, one sheet a role", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const roles = await page
      .getByRole("list", { name: "Every role, newest first" })
      .getByRole("article")
      .count();
    const frame = page.locator('[data-scene-route="work"]');
    await expect(frame.locator("[data-scene-poster]")).toBeAttached();
    // Each role card names the sheet it hangs as.
    await expect(
      page.locator(".eq-register > li[data-scene-item]")
    ).toHaveCount(roles);
  });

  test("print leaves the skip link and the weights off the paper", async ({
    page,
  }) => {
    test.skip(first === undefined, "needs a project with tools");
    if (!first) return;
    await gotoSettled(page, `/projects/${first.slug}`);
    await page.emulateMedia({ media: "print" });
    await expect(
      page.getByRole("link", { name: "Skip to content" })
    ).toBeHidden();
    await expect(page.getByRole("group", { name: /Weights/ })).toBeHidden();
    await expect(
      page.getByRole("heading", { level: 1, name: first.name })
    ).toBeVisible();
  });

  test("a missing page hangs every page from one rod", async ({ page }) => {
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "Nothing hangs here" })
    ).toBeVisible();
    const pagesNav = page.getByRole("navigation", { name: "Pages" });
    await expect(
      pagesNav.getByRole("link", { name: /Projects/ })
    ).toHaveAttribute("href", "/projects");
  });
});

/**
 * A point inside sheet `index` of the hall's layout on screen, from the
 * poster's drawing (the same model the live scene hangs at rest): the
 * point inside the cut outline nearest its middle.
 */
const sheetPoint = (page: Page, index: number) =>
  page.evaluate((n) => {
    const svg = [
      ...document.querySelectorAll<SVGSVGElement>(
        ".eq-hall .eq-frame [data-scene-poster] svg"
      ),
    ].find((el) => el.getBoundingClientRect().width > 0);
    const path = svg?.querySelectorAll<SVGPathElement>('path[class^="paint-"]')[
      n
    ];
    const ctm = path?.getScreenCTM();
    if (!svg || !path || !ctm) return null;
    const box = path.getBBox();
    const probe = svg.createSVGPoint();
    let best: { x: number; y: number; d: number } | null = null;
    for (let i = 0; i <= 12; i++) {
      for (let j = 0; j <= 12; j++) {
        probe.x = box.x + (box.width * i) / 12;
        probe.y = box.y + (box.height * j) / 12;
        if (!path.isPointInFill(probe)) continue;
        const d = Math.hypot(i - 6, j - 6);
        if (!best || d < best.d) {
          const p = probe.matrixTransform(ctm);
          best = { x: p.x, y: p.y, d };
        }
      }
    }
    return best;
  }, index);

/** The hall with its live mobile, settled; false where no WebGL scene runs. */
async function liveHall(page: Page) {
  await gotoSettled(page, "/projects");
  const frame = page.locator(".eq-hall .eq-frame");
  await frame.scrollIntoViewIfNeeded();
  const live = await page
    .locator(".eq-hall [data-scene-live]")
    .waitFor({ state: "attached", timeout: 15_000 })
    .then(() => true)
    .catch(() => false);
  if (!live) return false;
  // The camera comes round on arrival; then the mobile rests.
  await expect(frame).not.toHaveAttribute("data-eq-moving", "", {
    timeout: 20_000,
  });
  return true;
}

/**
 * How far, in cqw, the furthest visible label of the hall has been moved
 * off the place the page set it: at rest, the live mobile hangs where the
 * labels were laid out, so this is near zero.
 */
const labelDrift = (page: Page) =>
  page.evaluate(() =>
    Math.max(
      0,
      ...[...document.querySelectorAll<HTMLElement>(".eq-hall [data-eq-tag]")]
        .filter((el) => el.getClientRects().length > 0)
        .flatMap((el) =>
          el.style.translate
            .split(" ")
            .map((part) => Math.abs(Number.parseFloat(part) || 0))
        )
    )
  );

test.describe("equipoise: choosing and opening a sheet", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "equipoise",
      "Equipoise-only UI"
    );
  });

  test("a second tap 0.9s after the first opens the sheet", async ({
    page,
    hasTouch,
  }) => {
    test.slow();
    test.skip(!(await liveHall(page)), "needs the live scene");
    // Sheets the first tap's swing used to carry out from under the second.
    for (const index of [3, 5, 8]) {
      if (index >= projects.length) continue;
      if (index !== 3)
        test.skip(!(await liveHall(page)), "needs the live scene");
      const at = await sheetPoint(page, index);
      if (!at) throw new Error(`no sheet ${index}`);
      const tap = () =>
        hasTouch
          ? page.touchscreen.tap(at.x, at.y)
          : page.mouse.click(at.x, at.y);
      await tap();
      await page.waitForTimeout(900);
      await tap();
      await expect(page).toHaveURL(/\/projects\/[^/]+$/);
    }
  });

  test("the hall hangs the layout on screen after a resize across lg", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a desktop window resized");
    await page.setViewportSize({ width: 1440, height: 900 });
    test.skip(!(await liveHall(page)), "needs the live scene");
    const frame = page.locator(".eq-hall .eq-frame");
    await expect(frame).toHaveAttribute("data-eq-hung", "1");
    await page.setViewportSize({ width: 700, height: 900 });
    await frame.scrollIntoViewIfNeeded();
    await expect(frame).toHaveAttribute("data-eq-hung", "0");
    await expect(page.locator(".eq-hall .eq-tag:visible")).toHaveCount(
      projects.length
    );
    // The camera follows the new frame, so the labels stay by their sheets.
    await expect.poll(() => labelDrift(page)).toBeLessThan(1);
    await page.setViewportSize({ width: 1440, height: 900 });
    await frame.scrollIntoViewIfNeeded();
    await expect(frame).toHaveAttribute("data-eq-hung", "1");
    // And from a narrow load, widened.
    await page.setViewportSize({ width: 700, height: 900 });
    test.skip(!(await liveHall(page)), "needs the live scene");
    await expect(frame).toHaveAttribute("data-eq-hung", "0");
    await page.setViewportSize({ width: 1440, height: 900 });
    await frame.scrollIntoViewIfNeeded();
    await expect(frame).toHaveAttribute("data-eq-hung", "1");
    await expect.poll(() => labelDrift(page)).toBeLessThan(1);
  });
});

test.describe("equipoise: print, previews and the header on touch", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "equipoise", "equipoise only");
  });

  test("the resume never shows a local host, on screen or on paper", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    await expect(page.locator("body")).not.toContainText("localhost");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("body")).not.toContainText("localhost");
  });

  test("the resume prints on one readable A4 page", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, "/resume");
    await page.emulateMedia({ media: "print" });
    const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages).toHaveLength(1);
    // Nothing under 8pt (10.66px), the body at 9pt (12px) or more.
    const sizes = await page.locator(".eq-sheet").evaluate((sheet) => {
      const all: number[] = [];
      const body: number[] = [];
      const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!el || !node.textContent?.trim()) continue;
        if (el.getClientRects().length === 0) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        all.push(size);
        if (!el.closest("[class*='tracking-']") && el.closest("li, dd, p"))
          body.push(size);
      }
      return { min: Math.min(...all), body: Math.min(...body) };
    });
    expect(sizes.min).toBeGreaterThanOrEqual(10.6);
    expect(sizes.body).toBeGreaterThanOrEqual(12);
  });

  test("printing from the dark theme keeps the paper light", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await page.emulateMedia({ colorScheme: "dark" });
    await gotoSettled(page, "/resume");
    await page.evaluate(() => {
      document.documentElement.dataset.theme = "dark";
    });
    await page.emulateMedia({ media: "print", colorScheme: "dark" });
    const scheme = await page.evaluate(
      () => getComputedStyle(document.documentElement).colorScheme
    );
    expect(scheme).toBe("light");
  });

  test("an internal link opens no preview card", async ({ page, hasTouch }) => {
    test.skip(hasTouch, "fine pointer only");
    await gotoSettled(page, "/lab");
    const link = page.locator("main a[href^='/']").first();
    await link.hover();
    await page.waitForTimeout(900);
    await expect(page.locator("[data-link-preview]")).toHaveCount(0);
  });

  test("a touch screen shows the search key but no key hints", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, "coarse pointer only");
    await gotoSettled(page, "/");
    const header = page.locator("header").first();
    await expect(header.getByRole("button", { name: "Search" })).toBeVisible();
    await expect(
      header.getByText(/(⌘|Ctrl)\s?K/).filter({ visible: true })
    ).toHaveCount(0);
  });

  test("the skip link never prints", async ({ page }) => {
    await gotoSettled(page, "/");
    await page.emulateMedia({ media: "print" });
    await expect(
      page.getByRole("link", { name: "Skip to content" })
    ).toBeHidden();
  });
});
