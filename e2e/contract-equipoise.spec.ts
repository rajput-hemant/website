import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { experience, projects, skills } from "@/content/fallback";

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
      // On touch only the drawing opens on the first tap; the live scene's
      // first tap chooses the sheet and never opens it. A mouse points
      // before it clicks, and once a frame has seen it pointing, a click on
      // the sheet it points at opens it, live or not (a slow machine often
      // draws that frame between the move and the click).
      if (log.length === 1) {
        if (hasTouch) expect(log[0]).toBe(false);
      } else expect(log).toHaveLength(2);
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

/** Counts every frame the page asks for, from the first script on. */
const countFrames = (page: Page) =>
  page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    Object.assign(window, { eqFrames: 0 });
    window.requestAnimationFrame = (callback) => {
      Object.assign(window, {
        eqFrames: Number(Reflect.get(window, "eqFrames")) + 1,
      });
      return raf(callback);
    };
  });

const frameCount = (page: Page) =>
  page.evaluate(() => Number(Reflect.get(window, "eqFrames")));

/** Waits until a whole second passes with no frame asked for (at most 15 s). */
async function atRest(page: Page) {
  await expect
    .poll(
      async () => {
        const before = await frameCount(page);
        await page.waitForTimeout(1000);
        return (await frameCount(page)) - before;
      },
      { timeout: 15_000, intervals: [0] }
    )
    .toBe(0);
}

/** A touch drag by CDP, from (x, y) by (dx, dy) in steps: the browser decides whether it scrolls. */
async function touchDrag(
  page: Page,
  x: number,
  y: number,
  dx: number,
  dy: number
) {
  const cdp = await page.context().newCDPSession(page);
  const at = (t: number) => [{ x: x + dx * t, y: y + dy * t }];
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: at(0),
  });
  for (let i = 1; i <= 10; i += 1) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: at(i / 10),
    });
    await page.waitForTimeout(16);
  }
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await cdp.detach();
}

const transformOf = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => el.getAttribute("transform") ?? el.style.transform);

test.describe("equipoise: the small objects (ask, lab, now)", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "equipoise", "equipoise only");
    await countFrames(page);
  });

  test("the desk balance swings from a pan, takes a draft's weight, and rests with no frames", async ({
    page,
  }) => {
    await gotoSettled(page, "/ask");
    const scale = page.locator(".eq-scale");
    await scale.scrollIntoViewIfNeeded();
    await atRest(page);
    const beam = ".eq-scale svg > g:has(.eq-scale-beam)";
    const level = await transformOf(page, beam);
    await scale.getByRole("button", { name: /^Letters/ }).click();
    await expect
      .poll(() => transformOf(page, beam), { timeout: 2_000 })
      .not.toBe(level);
    await atRest(page);
    expect(await transformOf(page, beam)).toBe(level);
    // A letter being written tips it toward the letters, and keeps it there.
    const letter = page.locator("#start textarea").first();
    await letter.click();
    await letter.fill("A question about the mobile");
    await expect(page.locator(".eq-scale-draft")).toHaveCount(1);
    await atRest(page);
    const tipped = await transformOf(page, beam);
    expect(tipped).not.toBe(level);
    expect(Number(/rotate\((-?[\d.]+)/.exec(tipped)?.[1])).toBeLessThan(0);
  });

  test("the balance toy rocks from the keyboard and a sideways drag, then rests with no frames", async ({
    page,
    hasTouch,
  }) => {
    await gotoSettled(page, "/lab");
    const toy = page.getByRole("button", {
      name: /^Rock the balance toy for /,
    });
    await toy.first().scrollIntoViewIfNeeded();
    await atRest(page);
    const g = ".eq-rocker svg > g";
    const still = await transformOf(page, g);
    await toy.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() => transformOf(page, g), { timeout: 2_000 })
      .not.toBe(still);
    await atRest(page);
    expect(await transformOf(page, g)).toBe(still);
    const box = await toy.first().boundingBox();
    if (!box) throw new Error("no toy");
    const x = box.x + box.width / 2;
    const y = box.y + box.height * 0.4;
    if (hasTouch) {
      await touchDrag(page, x, y, 90, 0);
    } else {
      // Held, then released far outside: the press still ends.
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 60, y, { steps: 6 });
      await expect
        .poll(() => transformOf(page, g), { timeout: 2_000 })
        .not.toBe(still);
      await page.mouse.move(x + 600, y + 300, { steps: 4 });
      await page.mouse.up();
      expect(
        await page.evaluate(() => String(getSelection() ?? "").length)
      ).toBe(0);
    }
    await atRest(page);
    expect(await transformOf(page, g)).toBe(still);
  });

  test("the chime rings a tube, swings it, and rests with no frames", async ({
    page,
    hasTouch,
  }) => {
    await gotoSettled(page, "/now");
    const tubes = page.getByRole("button", { name: /^Ring \d\d:/ });
    await expect(tubes).toHaveCount(3);
    await tubes.first().scrollIntoViewIfNeeded();
    await atRest(page);
    await tubes.first().click();
    await expect(tubes.first()).toHaveAttribute("data-rung", "");
    await expect
      .poll(() => tubes.first().evaluate((el) => el.style.transform))
      .not.toBe("");
    await atRest(page);
    // Run across them: each one crossed rings.
    const box = await page.locator(".eq-chime").boundingBox();
    if (!box) throw new Error("no chime");
    const y = box.y + 70;
    if (hasTouch) {
      await touchDrag(page, box.x + 4, y, box.width - 8, 0);
    } else {
      await page.mouse.move(box.x + 2, y);
      await page.mouse.move(box.x + box.width - 2, y, { steps: 12 });
    }
    await expect
      .poll(() => page.locator(".eq-chime-tube[style*='rotate']").count())
      .toBeGreaterThan(0);
    await atRest(page);
    await expect(page.locator(".eq-chime-tube[style*='rotate']")).toHaveCount(
      0
    );
  });

  test("with motion reduced a chime tube rings on every press", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/now");
    const tube = page.getByRole("button", { name: /^Ring 02:/ });
    for (let press = 0; press < 3; press += 1) {
      await tube.click();
      await expect(tube).toHaveAttribute("data-rung", "");
      await expect(tube).not.toHaveAttribute("data-rung");
    }
  });

  test("a mouse passing over the chime after a press is not heard", async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, "a finger drawn across is heard");
    await page.addInitScript(() => {
      const Osc = window.OscillatorNode;
      window.OscillatorNode = class extends Osc {
        constructor(context: BaseAudioContext, options?: OscillatorOptions) {
          super(context, options);
          const root = document.documentElement;
          root.dataset.notes = String(Number(root.dataset.notes ?? 0) + 1);
        }
      };
    });
    await gotoSettled(page, "/now");
    const html = page.locator("html");
    if ((await html.getAttribute("data-sound")) !== "on") {
      await page.getByRole("switch", { name: "Sound" }).click();
    }
    await page.getByRole("button", { name: /^Ring 01:/ }).click();
    await expect(html).toHaveAttribute("data-notes", /[1-9]/);
    const box = await page.locator(".eq-chime").boundingBox();
    if (!box) throw new Error("no chime");
    const run = async () => {
      await page.mouse.move(box.x + 2, box.y + 70, { steps: 12 });
      await page.mouse.move(box.x + box.width - 2, box.y + 70, { steps: 12 });
    };
    await run();
    await page.waitForTimeout(300);
    await html.evaluate((el) => el.removeAttribute("data-notes"));
    await run();
    await page.waitForTimeout(1000);
    await expect(html).not.toHaveAttribute("data-notes");
  });

  test("the chime's sound switch shows and sets the visitor's sound", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    const html = page.locator("html");
    const toggle = page.getByRole("switch", { name: "Sound" });
    const was = await html.getAttribute("data-sound");
    await expect(toggle).toHaveAttribute("aria-checked", String(was === "on"));
    await toggle.click();
    await expect(html).toHaveAttribute(
      "data-sound",
      was === "on" ? "off" : "on"
    );
    await expect(toggle).toHaveAttribute("aria-checked", String(was !== "on"));
    await toggle.click();
    await expect(html).toHaveAttribute("data-sound", was ?? "on");
  });

  test("each study on the rail hangs as a pair with its balance toy", async ({
    page,
  }) => {
    await gotoSettled(page, "/lab");
    const pairs = page.locator(".eq-rail-pair");
    const count = await pairs.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const pair = pairs.nth(i);
      await expect(pair.locator("a[href^='/lab/']")).toHaveCount(1);
      await expect(
        pair.getByRole("button", { name: /^Rock the balance toy for / })
      ).toHaveCount(1);
    }
    const width = page.viewportSize()?.width ?? 0;
    if (width >= 1024) {
      // Side by side: the toy's shelf to the right of the still.
      const [still, shelf, cords] = await Promise.all([
        pairs.first().locator(".eq-rail-picture").boundingBox(),
        pairs.first().locator(".eq-shelf").boundingBox(),
        pairs.first().locator(".eq-rail-bay > .eq-cords").boundingBox(),
      ]);
      expect(shelf?.x ?? 0).toBeGreaterThan(
        (still?.x ?? 0) + (still?.width ?? 0)
      );
      // What the shelf is stands under the toy, in its column.
      const note = await pairs.first().locator(".eq-shelf-note").boundingBox();
      expect(Math.abs((note?.x ?? 0) - (shelf?.x ?? 0))).toBeLessThan(2);
      expect(note?.y ?? 0).toBeGreaterThan(
        (shelf?.y ?? 0) + (shelf?.height ?? 0)
      );
      // The still hangs at the bay's foot, its label level with the note's,
      // on cords that reach from the rail (level with the shelf's) to it.
      const foot = (b: typeof note) => (b?.y ?? 0) + (b?.height ?? 0);
      expect(Math.abs(foot(still) - foot(note))).toBeLessThan(2);
      expect(Math.abs((cords?.y ?? 0) - ((shelf?.y ?? 0) - 44))).toBeLessThan(
        3
      );
      expect(Math.abs(foot(cords) - (still?.y ?? 0))).toBeLessThan(2);
    }
  });

  test("a vertical swipe that starts on an object scrolls the page", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, "touch only");
    const objects: [string, string][] = [
      ["/ask", ".eq-scale svg"],
      ["/lab", ".eq-rocker"],
      ["/now", ".eq-chime"],
    ];
    for (const [path, selector] of objects) {
      await gotoSettled(page, path);
      const el = page.locator(selector).first();
      await el.scrollIntoViewIfNeeded();
      const box = await el.boundingBox();
      if (!box) throw new Error(`no ${selector}`);
      const before = await page.evaluate(() => scrollY);
      await touchDrag(
        page,
        box.x + box.width / 2,
        box.y + Math.min(box.height / 2, 150),
        0,
        -180
      );
      await expect
        .poll(() => page.evaluate(() => scrollY))
        .toBeGreaterThan(before + 40);
    }
  });

  test("with motion reduced every object stands complete and still, and asks for no frame", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const objects: [string, string, RegExp][] = [
      ["/ask", ".eq-scale-beam", /^Letters/],
      ["/lab", ".eq-rocker-sheet", /^Rock the balance toy/],
      ["/now", ".eq-chime-tube", /^Ring 01:/],
    ];
    for (const [path, selector, press] of objects) {
      await gotoSettled(page, path);
      await expect(page.locator(selector).first()).toBeVisible();
      await atRest(page);
      const before = await frameCount(page);
      await page.getByRole("button", { name: press }).first().click();
      await page.waitForTimeout(600);
      expect(await frameCount(page)).toBe(before);
    }
    await expect(page.locator(".eq-chime-tube[style*='rotate']")).toHaveCount(
      0
    );
  });

  test("the objects load without shifting the page, and print without their hints", async ({
    page,
  }) => {
    const objects: [string, string][] = [
      ["/ask", ".eq-scale"],
      ["/lab", ".eq-rocker"],
      ["/now", ".eq-chime"],
    ];
    for (const [path, selector] of objects) {
      await page.goto(path);
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            let shift = 0;
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries()) {
                if (!Reflect.get(entry, "hadRecentInput")) {
                  shift += Number(Reflect.get(entry, "value"));
                }
              }
              Object.assign(window, { eqShift: shift });
            }).observe({ type: "layout-shift", buffered: true });
            setTimeout(resolve, 1500);
          })
      );
      const shift = await page.evaluate(() =>
        Number(Reflect.get(window, "eqShift") ?? 0)
      );
      expect(shift).toBeLessThanOrEqual(0.001);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth
      );
      expect(overflow).toBeLessThanOrEqual(0);
      await page.emulateMedia({ media: "print" });
      await expect(page.locator(selector).first()).toBeVisible();
      await expect(
        page.locator("main [data-print='hide']").filter({ visible: true })
      ).toHaveCount(0);
      // Nothing on an object prints under 8pt (10.66px): the toy's tags, the pans' names.
      const smallest = await page.evaluate(() =>
        Math.min(
          ...[
            ...document.querySelectorAll(".eq-object text, .eq-object .label"),
          ]
            .filter((el) => el.getClientRects().length > 0)
            .map((el) => {
              const svg = el.closest("svg");
              const size = parseFloat(getComputedStyle(el).fontSize);
              if (!(el instanceof SVGElement) || !svg) return size;
              return (
                (size * svg.getBoundingClientRect().width) /
                svg.viewBox.baseVal.width
              );
            })
        )
      );
      expect(smallest).toBeGreaterThanOrEqual(10.6);
      await page.emulateMedia({ media: "screen" });
    }
  });
});

test.describe("equipoise: the stabile and the plumb line (about, resume)", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "equipoise", "equipoise only");
    await countFrames(page);
  });

  const lastGroup = skills.at(-1);

  test("the stabile turns a fin square to you by key, drag and press, then rests", async ({
    page,
    hasTouch,
  }) => {
    await gotoSettled(page, "/about");
    const stabile = page.getByRole("slider", {
      name: "Turn the stabile of materials",
    });
    const label = page.locator(".eq-stabile-label li.is-on");
    await stabile.scrollIntoViewIfNeeded();
    await expect(stabile).toHaveAttribute(
      "aria-valuemax",
      String(skills.length)
    );
    await expect(stabile).toHaveAttribute("aria-valuenow", "1");
    await expect(label).toContainText(skills[0]?.title ?? "");
    await expect(page.locator(".eq-fin-plate[data-facing]")).toHaveAttribute(
      "data-fin",
      "0"
    );
    await stabile.focus();
    await page.keyboard.press("End");
    await expect(stabile).toHaveAttribute(
      "aria-valuenow",
      String(skills.length)
    );
    await expect(label).toContainText(lastGroup?.title ?? "");
    await expect(label).toContainText(lastGroup?.items.join(", ") ?? "");
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowRight");
    await expect(stabile).toHaveAttribute("aria-valuenow", "2");
    await atRest(page);
    // A sideways drag turns it with the hand, and it settles square on a fin.
    const turner = page.locator(".eq-stabile-turn");
    const turnOf = async () =>
      parseFloat(
        await turner.evaluate((el) => el.style.getPropertyValue("--turn"))
      );
    const before = await turnOf();
    const box = await stabile.boundingBox();
    if (!box) throw new Error("no stabile");
    const x = box.x + box.width / 2;
    const y = box.y + box.height * 0.6;
    if (hasTouch) {
      await touchDrag(page, x, y, 120, 0);
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 120, y, { steps: 8 });
      await expect(turner).toHaveAttribute("data-dragging", "");
      expect(await turnOf()).not.toBeCloseTo(before);
      // Released well below it: the press still ends.
      await page.mouse.move(x + 120, y + 400, { steps: 3 });
      await page.mouse.up();
      expect(
        await page.evaluate(() => String(getSelection() ?? "").length)
      ).toBe(0);
    }
    await expect(page.locator(".eq-stabile-turn[data-dragging]")).toHaveCount(
      0
    );
    const settled = await turnOf();
    const facing = Number(await stabile.getAttribute("aria-valuenow")) - 1;
    const step = 360 / skills.length;
    const off = (((settled + facing * step) % 360) + 360) % 360;
    expect(Math.min(off, 360 - off)).toBeLessThan(0.01);
    expect(settled).not.toBeCloseTo(before);
  });

  test("every fin of the stabile takes a press at every turn", async ({
    page,
    hasTouch,
  }) => {
    test.slow();
    // Motion off, each turn is at once, so there is nothing to wait out.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/about");
    const stabile = page.getByRole("slider", {
      name: "Turn the stabile of materials",
    });
    await stabile.scrollIntoViewIfNeeded();
    const count = skills.length;
    for (let turn = 0; turn < count; turn++) {
      for (let fin = 0; fin < count; fin++) {
        await stabile.focus();
        await page.keyboard.press("Home");
        for (let k = 0; k < turn; k++) await page.keyboard.press("ArrowRight");
        // A point well inside what shows of this fin (a tap near its edge
        // may be taken by the fin beside it).
        const point = await stabile.evaluate((host, n) => {
          const plate = host.querySelector(`.eq-fin-plate[data-fin="${n}"]`);
          if (!plate) return null;
          const box = plate.getBoundingClientRect();
          const mine = (x: number, y: number) =>
            document.elementFromPoint(x, y)?.closest(".eq-fin-plate") === plate;
          const clear = (x: number, y: number) => {
            let r = 0;
            while (
              r < 12 &&
              mine(x + r + 1, y) &&
              mine(x - r - 1, y) &&
              mine(x, y + r + 1) &&
              mine(x, y - r - 1)
            )
              r++;
            return r;
          };
          let best: { x: number; y: number } | null = null;
          let room = -1;
          for (let j = 1; j < 24; j++) {
            for (let i = 1; i < 24; i++) {
              const x = box.left + (box.width * i) / 24;
              const y = box.top + (box.height * j) / 24;
              if (!mine(x, y)) continue;
              const r = clear(x, y);
              if (r > room) {
                room = r;
                best = { x, y };
              }
            }
          }
          return best;
        }, fin);
        expect(point, `fin ${fin} at turn ${turn}`).not.toBeNull();
        if (!point) continue;
        if (hasTouch) await page.touchscreen.tap(point.x, point.y);
        else await page.mouse.click(point.x, point.y);
        await expect(stabile).toHaveAttribute("aria-valuenow", String(fin + 1));
      }
    }
  });

  test("a fin seen edge on takes a tap beside it, and a group in the list turns its fin round", async ({
    page,
    hasTouch,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/about");
    const stabile = page.getByRole("slider", {
      name: "Turn the stabile of materials",
    });
    await stabile.scrollIntoViewIfNeeded();
    // The hint above never sits under the slider's focus ring.
    const hintBottom = await page
      .locator("#materials-heading")
      .evaluate(
        (h) =>
          h.parentElement?.nextElementSibling?.getBoundingClientRect().bottom ??
          0
      );
    const top = (await stabile.boundingBox())?.y ?? 0;
    expect(top - hintBottom).toBeGreaterThanOrEqual(12);
    // Stand the stabile where some fin is nearly edge on (motion off, so the
    // turn is at once), then tap just off that fin's middle.
    let found = false;
    for (let deg = 0; deg < 360 && !found; deg += 6) {
      const sliver = await stabile.evaluate((host, turn) => {
        const turner = host.querySelector<HTMLElement>(".eq-stabile-turn");
        turner?.style.setProperty("--turn", `${turn}deg`);
        const plates = [
          ...host.querySelectorAll<SVGSVGElement>(".eq-fin-plate[data-fin]"),
        ];
        for (const plate of plates) {
          if (plate.hasAttribute("data-facing")) continue;
          const box = plate.getBoundingClientRect();
          if (box.width >= 12) continue;
          return {
            fin: Number(plate.dataset.fin),
            x: box.left + box.width / 2,
            y: box.top + box.height / 2,
          };
        }
        return null;
      }, deg);
      if (!sliver) continue;
      found = true;
      // A fingertip 14 px off its middle, a mouse 6 px.
      if (hasTouch) await page.touchscreen.tap(sliver.x + 14, sliver.y);
      else await page.mouse.click(sliver.x + 6, sliver.y);
      await expect(stabile).toHaveAttribute(
        "aria-valuenow",
        String(sliver.fin + 1)
      );
    }
    expect(found, "some turn shows a fin edge on").toBe(true);
    // The list beside it: each group turns its fin square and is marked.
    const count = skills.length;
    const rows = page.locator(".eq-stabile-row");
    await expect(rows).toHaveCount(count);
    const last = rows.nth(count - 1);
    if (hasTouch) await last.tap();
    else await last.click();
    await expect(stabile).toHaveAttribute("aria-valuenow", String(count));
    await expect(page.locator(".eq-stabile-label li.is-on")).toContainText(
      lastGroup?.title ?? ""
    );
    await expect(page.locator(".eq-fin-plate[data-facing]")).toHaveAttribute(
      "data-fin",
      String(count - 1)
    );
  });

  test("a press squarely on a broad fin takes it, though a fin edge on stands beside it", async ({
    page,
    hasTouch,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/about");
    const stabile = page.getByRole("slider", {
      name: "Turn the stabile of materials",
    });
    await stabile.scrollIntoViewIfNeeded();
    // Half the band a narrow fin is widened to: 44 px by touch, 16 by mouse.
    const band = hasTouch ? 22 : 8;
    // Find a turn where a press on a broad fin's own paint also falls in the
    // band of a fin seen nearly edge on.
    let tried = 0;
    for (let deg = 0; deg < 360 && tried < 3; deg += 6) {
      const point = await stabile.evaluate(
        (host, { turn, half }) => {
          const turner = host.querySelector<HTMLElement>(".eq-stabile-turn");
          turner?.style.setProperty("--turn", `${turn}deg`);
          const plates = [
            ...host.querySelectorAll<SVGSVGElement>(".eq-fin-plate[data-fin]"),
          ];
          for (const sliver of plates) {
            if (sliver.hasAttribute("data-facing")) continue;
            const thin = sliver.getBoundingClientRect();
            if (thin.width >= half * 2) continue;
            const middle = thin.left + thin.width / 2;
            // Whole px: a tap is delivered rounded to them.
            const top = Math.ceil(thin.top) + 4;
            for (let y = top; y < thin.bottom - 4; y += 4) {
              for (let dx = -half + 1; dx < half; dx += 1) {
                const x = Math.round(middle + dx);
                if (Math.abs(x - middle) >= half) continue;
                const hit = document.elementFromPoint(x, y);
                const broad = hit?.closest<SVGSVGElement>(".eq-fin-plate");
                if (!broad || broad === sliver) continue;
                if (broad.getBoundingClientRect().width < 60) continue;
                // On the paint itself, not the margin round it.
                const paint =
                  broad.querySelector<SVGPathElement>(".eq-fin-hit");
                const matrix = paint?.getScreenCTM();
                if (!paint || !matrix) continue;
                const local = new DOMPoint(x, y).matrixTransform(
                  matrix.inverse()
                );
                if (!paint.isPointInFill(local)) continue;
                return { fin: Number(broad.dataset.fin), x, y };
              }
            }
          }
          return null;
        },
        { turn: deg, half: band }
      );
      if (!point) continue;
      tried++;
      if (hasTouch) await page.touchscreen.tap(point.x, point.y);
      else await page.mouse.click(point.x, point.y);
      await expect(stabile, `broad fin at turn ${deg}`).toHaveAttribute(
        "aria-valuenow",
        String(point.fin + 1)
      );
    }
    expect(tried, "some turn lays an edge-on band over a broad fin").toBe(3);
  });

  test("the plumb line falls through the roles of its month by key and drag, swings, then rests", async ({
    page,
    hasTouch,
  }) => {
    await gotoSettled(page, "/resume");
    const plumb = page.getByRole("slider", { name: "Plumb line" });
    const bars = page.locator(".eq-pencil-chrono ol > li");
    const thread = page.locator(".eq-plumb-thread");
    await plumb.scrollIntoViewIfNeeded();
    await atRest(page);
    const running = experience.filter((role) => !role.endDate);
    await expect(page.locator("li[data-plumb]")).toHaveCount(running.length);
    await expect(plumb).toHaveAttribute(
      "aria-valuetext",
      new RegExp(running.map((r) => r.company).join(", "))
    );
    await plumb.focus();
    await page.keyboard.press("Home");
    const oldest = [...experience].sort((a, b) =>
      a.startDate.localeCompare(b.startDate)
    )[0];
    await expect(page.locator(".eq-plumb-read")).toContainText(
      oldest?.company ?? ""
    );
    await expect(page.locator("li[data-plumb]")).toHaveCount(1);
    // A year on, more ran at once.
    await page.keyboard.press("PageUp");
    expect(await page.locator("li[data-plumb]").count()).toBeGreaterThan(1);
    expect(await bars.count()).toBe(experience.length);
    await atRest(page);
    // Dragged, the bob lags and swings, then hangs plumb and asks for no frames.
    const box = await page.locator(".eq-pencil-chrono").boundingBox();
    if (!box) throw new Error("no chronology");
    const before = await plumb.getAttribute("aria-valuenow");
    const x = box.x + box.width * 0.85;
    const y = box.y + box.height * 0.5;
    if (hasTouch) {
      await touchDrag(page, x, y, -box.width * 0.6, 0);
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x - box.width * 0.6, y, { steps: 12 });
      await page.mouse.move(x - box.width * 0.6, y + 400, { steps: 2 });
      await page.mouse.up();
    }
    await expect(plumb).not.toHaveAttribute("aria-valuenow", before ?? "");
    await expect
      .poll(
        () => thread.evaluate((el) => el.style.getPropertyValue("--swing")),
        {
          timeout: 2_000,
        }
      )
      .not.toMatch(/^(|0\.00deg|-0\.00deg)$/);
    await atRest(page);
    expect(
      await thread.evaluate((el) => el.style.getPropertyValue("--swing"))
    ).toMatch(/^-?0\.00deg$/);
    await expect(page.locator(".eq-pencil-chrono[data-dragging]")).toHaveCount(
      0
    );
  });

  test("a vertical swipe on the stabile or the chronology scrolls the page", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, "touch only");
    const objects: { path: string; selector: string; slider: string }[] = [
      {
        path: "/about",
        selector: ".eq-stabile",
        slider: "Turn the stabile of materials",
      },
      { path: "/resume", selector: ".eq-pencil-chrono", slider: "Plumb line" },
    ];
    for (const { path, selector, slider } of objects) {
      await gotoSettled(page, path);
      const el = page.locator(selector).first();
      await el.scrollIntoViewIfNeeded();
      const control = page.getByRole("slider", { name: slider });
      const value = await control.getAttribute("aria-valuenow");
      const box = await el.boundingBox();
      if (!box) throw new Error(`no ${selector}`);
      const before = await page.evaluate(() => scrollY);
      await touchDrag(
        page,
        box.x + box.width / 2,
        box.y + Math.min(box.height / 2, 150),
        0,
        -180
      );
      await expect
        .poll(() => page.evaluate(() => scrollY))
        .toBeGreaterThan(before + 40);
      await expect(control).toHaveAttribute("aria-valuenow", value ?? "");
    }
  });

  test("with motion reduced both stand complete and still, and ask for no frame", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/about");
    await expect(page.locator(".eq-fin-plate")).toHaveCount(skills.length);
    expect(
      await page
        .locator(".eq-stabile-turn")
        .evaluate((el) => getComputedStyle(el).transitionDuration)
    ).toBe("0s");
    await atRest(page);
    let before = await frameCount(page);
    await page
      .getByRole("slider", { name: "Turn the stabile of materials" })
      .focus();
    await page.keyboard.press("End");
    await expect(page.locator(".eq-fin-plate[data-facing]")).toHaveAttribute(
      "data-fin",
      String(skills.length - 1)
    );
    await gotoSettled(page, "/resume");
    await atRest(page);
    before = await frameCount(page);
    const plumb = page.getByRole("slider", { name: "Plumb line" });
    await plumb.focus();
    await page.keyboard.press("Home");
    await page.keyboard.press("PageUp");
    await page.waitForTimeout(600);
    expect(await frameCount(page)).toBe(before);
    await expect(page.locator(".eq-plumb-read")).not.toContainText("between");
  });

  test("axe finds nothing serious on the stabile and the plumb line, light and dark", async ({
    page,
  }) => {
    test.slow();
    const failures: unknown[] = [];
    const schemes: ("light" | "dark")[] = ["light", "dark"];
    for (const scheme of schemes) {
      await page.emulateMedia({ colorScheme: scheme });
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        for (const path of ["/about", "/resume"]) {
          await gotoSettled(page, path);
          await expect(page.locator("html")).toHaveAttribute(
            "data-theme",
            scheme
          );
          await atRest(page);
          const results = await new AxeBuilder({ page })
            .include(path === "/about" ? ".eq-stabile-figure" : ".eq-plumb")
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
            .analyze();
          for (const v of results.violations) {
            failures.push({ path, width, scheme, id: v.id });
          }
        }
      }
    }
    expect(failures).toEqual([]);
  });

  test("both load without shifting the page and stay off the paper", async ({
    page,
  }) => {
    const objects: { path: string; selector: string }[] = [
      { path: "/about", selector: ".eq-stabile-figure" },
      { path: "/resume", selector: ".eq-plumb" },
    ];
    for (const { path, selector } of objects) {
      await page.emulateMedia({ media: "screen" });
      await page.goto(path);
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            let shift = 0;
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries()) {
                if (!Reflect.get(entry, "hadRecentInput")) {
                  shift += Number(Reflect.get(entry, "value"));
                }
              }
              Object.assign(window, { eqShift: shift });
            }).observe({ type: "layout-shift", buffered: true });
            setTimeout(resolve, 1500);
          })
      );
      const shift = await page.evaluate(() =>
        Number(Reflect.get(window, "eqShift") ?? 0)
      );
      expect(shift, path).toBeLessThanOrEqual(0.001);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
      await page.emulateMedia({ media: "print" });
      await expect(page.locator(selector)).toBeHidden();
    }
  });
});
