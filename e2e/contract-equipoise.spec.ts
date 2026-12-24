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

/** What the hall shows: the live scene, or the drawing standing in for it. */
type Hall = "live" | "poster";

/**
 * The hall, settled. "live" once, in one look, the scene is up, has hung
 * its layout (`data-eq-hung`) and the mobile rests (no `data-eq-moving`);
 * "poster" where the scene never came up, or stepped down to the drawing
 * (SceneMonitor does so on a slow machine, often during the arrival swing,
 * and the teardown also drops `data-eq-moving`, so the attribute's absence
 * alone proves nothing).
 */
async function hall(page: Page): Promise<Hall> {
  await gotoSettled(page, "/projects");
  const frame = page.locator(".eq-hall .eq-frame");
  await frame.scrollIntoViewIfNeeded();
  const came = await page
    .locator("html[data-scene-live]")
    .waitFor({ state: "attached", timeout: 15_000 })
    .then(() => true)
    .catch(() => false);
  if (!came) return "poster";
  let seen = "moving";
  await expect
    .poll(
      async () => {
        seen = await hallState(page);
        return seen;
      },
      { timeout: 25_000 }
    )
    .not.toBe("moving");
  return seen === "rest" ? "live" : "poster";
}

/** "rest", "moving" (or not yet hung), or "down" when no scene is live. */
const hallState = (page: Page) =>
  page.evaluate(() => {
    if (!document.documentElement.hasAttribute("data-scene-live"))
      return "down";
    const frame = document.querySelector(".eq-hall .eq-frame");
    return frame?.hasAttribute("data-eq-hung") &&
      !frame.hasAttribute("data-eq-moving")
      ? "rest"
      : "moving";
  });

/**
 * Logs, for every press from now on, whether the scene was live at that
 * moment, in sessionStorage so it outlives the navigation a press makes.
 */
const logPresses = (page: Page) =>
  page.evaluate(() => {
    // One character a press: "1" live, "0" not.
    sessionStorage.setItem("eq-presses", "");
    document.addEventListener(
      "pointerdown",
      () => {
        const live = document.documentElement.hasAttribute("data-scene-live");
        sessionStorage.setItem(
          "eq-presses",
          `${sessionStorage.getItem("eq-presses") ?? ""}${live ? "1" : "0"}`
        );
      },
      { capture: true }
    );
  });

const presses = (page: Page) =>
  page.evaluate(() =>
    [...(sessionStorage.getItem("eq-presses") ?? "")].map((c) => c === "1")
  );

/**
 * Waits for the frame to hang layout `want` (`data-eq-hung`); skips the
 * test if the scene steps down on the way, since the drawing hangs every
 * layout in CSS and there is no scene left to check.
 */
async function hangs(page: Page, want: "0" | "1") {
  let seen: string | null = null;
  await expect
    .poll(
      async () => {
        seen = await page.evaluate(() =>
          document.documentElement.hasAttribute("data-scene-live")
            ? (document
                .querySelector(".eq-hall .eq-frame")
                ?.getAttribute("data-eq-hung") ?? null)
            : "down"
        );
        return seen;
      },
      { timeout: 20_000 }
    )
    .toMatch(new RegExp(`^(${want}|down)$`));
  test.skip(seen === "down", "the scene stepped down to the drawing");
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
  }, testInfo) => {
    test.slow();
    const project = /\/projects\/[^/]+$/;
    // Sheets the first tap's swing used to carry out from under the second.
    for (const index of [3, 5, 8]) {
      if (index >= projects.length) continue;
      const shown = await hall(page);
      const at = await sheetPoint(page, index);
      if (!at) throw new Error(`no sheet ${index}`);
      const tap = () =>
        hasTouch
          ? page.touchscreen.tap(at.x, at.y)
          : page.mouse.click(at.x, at.y);
      await logPresses(page);
      await tap();
      await page.waitForTimeout(900);
      // The drawing's sheets are links: one tap opens them.
      if (!project.test(page.url())) await tap();
      await expect(page).toHaveURL(project);
      const log = await presses(page);
      testInfo.annotations.push({
        type: "hall",
        description: `sheet ${index}: ${shown}, live at presses ${JSON.stringify(log)}`,
      });
      // Only the drawing opens on the first tap; the live scene's first
      // tap chooses the sheet and never opens it.
      if (log.length === 1) expect(log[0]).toBe(false);
      else expect(log).toHaveLength(2);
    }
  });

  test("without the scene the drawing still answers: a sheet opens, a row hangs its label", async ({
    page,
    hasTouch,
  }) => {
    // Reduced motion keeps the scene off: the drawing is the whole hall.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/projects");
    await expect(page.locator("html")).not.toHaveAttribute(
      "data-scene-live",
      ""
    );
    // No hint promises a push or a turning sheet.
    await expect(
      page.getByText("Take hold of a sheet, or push it")
    ).toBeHidden();
    await expect(page.getByText("Drag a sheet to carry it")).toBeHidden();
    if (!hasTouch) {
      const row = page.locator("[data-project-list] [data-project]").nth(2);
      // The bridge is a deferred layer: point again until it answers.
      await expect(async () => {
        await page.mouse.move(0, 0);
        await row.hover();
        await expect(
          page.locator(".eq-plaques > .eq-plaque[data-scene-active]")
        ).toHaveCount(1, { timeout: 1_000 });
      }).toPass({ timeout: 20_000 });
      await expect(
        page.locator(".eq-plaques > .eq-plaque[data-scene-active]")
      ).toContainText("Element 03");
    }
    const at = await sheetPoint(page, 1);
    if (!at) throw new Error("no sheet 1");
    if (hasTouch) await page.touchscreen.tap(at.x, at.y);
    else await page.mouse.click(at.x, at.y);
    await expect(page).toHaveURL(/\/projects\/[^/]+$/);
  });

  test("the hall hangs the layout on screen after a resize across lg", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a desktop window resized");
    test.slow();
    await page.setViewportSize({ width: 1440, height: 900 });
    test.skip((await hall(page)) !== "live", "needs the live scene");
    const frame = page.locator(".eq-hall .eq-frame");
    await hangs(page, "1");
    await page.setViewportSize({ width: 700, height: 900 });
    await frame.scrollIntoViewIfNeeded();
    await hangs(page, "0");
    await expect(page.locator(".eq-hall .eq-tag:visible")).toHaveCount(
      projects.length
    );
    // The camera follows the new frame, so the labels stay by their sheets.
    await expect.poll(() => labelDrift(page)).toBeLessThan(1);
    await page.setViewportSize({ width: 1440, height: 900 });
    await frame.scrollIntoViewIfNeeded();
    await hangs(page, "1");
    // And from a narrow load, widened.
    await page.setViewportSize({ width: 700, height: 900 });
    test.skip((await hall(page)) !== "live", "needs the live scene");
    await hangs(page, "0");
    await page.setViewportSize({ width: 1440, height: 900 });
    await frame.scrollIntoViewIfNeeded();
    await hangs(page, "1");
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
